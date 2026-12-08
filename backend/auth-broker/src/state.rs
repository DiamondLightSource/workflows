use std::sync::Arc;
use std::time::Duration;

use chrono::Utc;
use dashmap::DashMap;
use moka::future::Cache;
use tokio::sync::Mutex;

use crate::config::AuthBrokerConfig;
use crate::impersonation::{ImpersonatedToken, ImpersonationClient};
use crate::k8s::{K8sApi, RealK8sApi};

type Result<T> = auth_core::Result<T>;

const TOKEN_GRACE_PERIOD_SECS: i64 = 30;
const FEDID_CACHE_TTL_SECS: u64 = 300;
const TOKEN_CACHE_TTL_SECS: u64 = 300;
const TOKEN_CACHE_MAX_CAPACITY: u64 = 1000000;
const FEDID_CACHE_MAX_CAPACITY: u64 = 1000000;

pub struct AuthBrokerState {
    pub k8s: Arc<dyn K8sApi>,
    impersonation_client: ImpersonationClient,
    fedid_cache: Cache<String, String>,
    token_cache: Cache<String, ImpersonatedToken>,
    issue_locks: Arc<DashMap<String, Arc<Mutex<()>>>>,
}

impl AuthBrokerState {
    pub async fn new(config: AuthBrokerConfig) -> Result<Arc<Self>> {
        let impersonation_client = ImpersonationClient::new(
            &config.oidc_provider_url,
            &config.client_id,
            config.client_secret,
            &config.scope,
        )
        .await?;
        let kube_client = kube::Client::try_default()
            .await
            .map_err(|err| anyhow::anyhow!("failed to create Kubernetes client: {err}"))?;
        let k8s = Arc::new(RealK8sApi::new(
            kube_client,
            config.token_review_audience.clone(),
        ));
        Ok(Self::with_k8s_and_client(k8s, impersonation_client))
    }

    pub fn with_k8s_and_client(
        k8s: Arc<dyn K8sApi>,
        impersonation_client: ImpersonationClient,
    ) -> Arc<Self> {
        let token_cache = Cache::builder()
            .time_to_live(Duration::from_secs(TOKEN_CACHE_TTL_SECS))
            .max_capacity(TOKEN_CACHE_MAX_CAPACITY)
            .build();

        let issue_locks: Arc<DashMap<String, Arc<Mutex<()>>>> = Arc::new(DashMap::new());

        let cleanup_locks = issue_locks.clone();
        let cleanup_cache = token_cache.clone();
        tokio::spawn(async move {
            loop {
                tokio::time::sleep(Duration::from_secs(60)).await;
                let mut stale = Vec::new();
                for entry in cleanup_locks.iter() {
                    if cleanup_cache.get(entry.key()).await.is_none() {
                        stale.push(entry.key().clone());
                    }
                }
                for key in stale {
                    cleanup_locks.remove(&key);
                }
            }
        });

        Arc::new(Self {
            k8s,
            impersonation_client,
            fedid_cache: Cache::builder()
                .time_to_live(Duration::from_secs(FEDID_CACHE_TTL_SECS))
                .max_capacity(FEDID_CACHE_MAX_CAPACITY)
                .build(),
            token_cache,
            issue_locks,
        })
    }

    pub async fn get_or_issue_token(&self, fedid: &str) -> Result<String> {
        if let Some(token) = self.token_cache.get(fedid).await {
            let grace = Utc::now() + chrono::Duration::seconds(TOKEN_GRACE_PERIOD_SECS);
            if token.expires_at > grace {
                return Ok(token.access_token.clone());
            }
        }

        let lock = self
            .issue_locks
            .entry(fedid.to_owned())
            .or_insert_with(|| Arc::new(Mutex::new(())))
            .clone();
        let _guard = lock.lock().await;

        if let Some(token) = self.token_cache.get(fedid).await {
            let grace = Utc::now() + chrono::Duration::seconds(TOKEN_GRACE_PERIOD_SECS);
            if token.expires_at > grace {
                return Ok(token.access_token.clone());
            }
        }

        let token = self.impersonation_client.issue(fedid).await?;
        self.token_cache
            .insert(fedid.to_string(), token.clone())
            .await;

        Ok(token.access_token)
    }

    pub async fn get_cached_fedid(&self, pod_key: &str) -> Option<String> {
        self.fedid_cache.get(pod_key).await
    }

    pub async fn set_cached_fedid(&self, pod_key: String, fedid: String) {
        self.fedid_cache.insert(pod_key, fedid).await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fake_keycloak::{FakeKeycloak, FakeResponse};
    use crate::mock_k8s::MockK8sApi;

    async fn state_issuing_tokens_valid_for(
        expires_in: u64,
    ) -> (FakeKeycloak, Arc<AuthBrokerState>) {
        let keycloak = FakeKeycloak::start(FakeResponse::Impersonated { expires_in }).await;
        let state = AuthBrokerState::with_k8s_and_client(
            Arc::new(MockK8sApi::with_creator_fedid()),
            keycloak.impersonation_client().await,
        );
        (keycloak, state)
    }

    #[tokio::test]
    async fn token_is_reused_until_near_expiry() {
        let (keycloak, state) = state_issuing_tokens_valid_for(300).await;
        let first = state.get_or_issue_token("abc12345").await.unwrap();
        let second = state.get_or_issue_token("abc12345").await.unwrap();
        assert_eq!(first, second);
        assert_eq!(keycloak.requests().len(), 1);
    }

    #[tokio::test]
    async fn token_is_reissued_within_grace_period() {
        let (keycloak, state) = state_issuing_tokens_valid_for(10).await;
        state.get_or_issue_token("abc12345").await.unwrap();
        state.get_or_issue_token("abc12345").await.unwrap();
        assert_eq!(keycloak.requests().len(), 2);
    }

    #[tokio::test]
    async fn tokens_are_cached_per_fedid() {
        let (keycloak, state) = state_issuing_tokens_valid_for(300).await;
        for fedid in ["abc12345", "xyz99999", "abc12345", "xyz99999"] {
            state.get_or_issue_token(fedid).await.unwrap();
        }
        let requested: Vec<String> = keycloak
            .requests()
            .iter()
            .map(|request| request.form["impersonate-fedid"].clone())
            .collect();
        assert_eq!(requested, ["abc12345", "xyz99999"]);
    }
}
