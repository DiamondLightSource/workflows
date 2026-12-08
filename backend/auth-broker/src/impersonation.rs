use std::time::Duration;

use anyhow::anyhow;
use chrono::{DateTime, Utc};

use auth_core::oauth2::{ClientSecret, Scope, TokenResponse};
use auth_core::oidc::{
    HttpClient, OidcClient, claims_from_access_token, create_oidc_client_from_credentials,
};

type Result<T> = auth_core::Result<T>;

const DEFAULT_TOKEN_EXPIRY_SECS: u64 = 60;

#[derive(Clone, Debug)]
pub struct ImpersonatedToken {
    pub access_token: String,
    pub expires_at: DateTime<Utc>,
}

pub struct ImpersonationClient {
    oidc_client: OidcClient,
    http_client: HttpClient,
    scope: String,
}

impl ImpersonationClient {
    pub async fn new(
        oidc_provider_url: &str,
        client_id: &str,
        client_secret: ClientSecret,
        scope: &str,
    ) -> Result<Self> {
        let (oidc_client, http_client) =
            create_oidc_client_from_credentials(oidc_provider_url, client_id, client_secret)
                .await?;
        Ok(Self {
            oidc_client,
            http_client,
            scope: scope.to_string(),
        })
    }

    pub async fn issue(&self, fedid: &str) -> Result<ImpersonatedToken> {
        if fedid.is_empty() {
            return Err(anyhow!("cannot impersonate an empty FedID").into());
        }

        let response = self
            .oidc_client
            .exchange_client_credentials()?
            .add_scope(Scope::new(self.scope.clone()))
            .add_extra_param("impersonate-fedid", fedid)
            .request_async(&self.http_client)
            .await?;

        let access_token = response.access_token().secret().to_string();
        let issued_fedid = claims_from_access_token(&access_token)?.fedid;
        if issued_fedid.as_deref() != Some(fedid) {
            return Err(anyhow!(
                "impersonated token is for FedID {issued_fedid:?}, requested {fedid}"
            )
            .into());
        }

        let expires_in = response
            .expires_in()
            .unwrap_or_else(|| Duration::from_secs(DEFAULT_TOKEN_EXPIRY_SECS));
        let expires_at = Utc::now()
            + chrono::Duration::from_std(expires_in)
                .map_err(|err| anyhow!("token expiry duration out of range: {err}"))?;

        Ok(ImpersonatedToken {
            access_token,
            expires_at,
        })
    }
}

#[cfg(test)]
mod tests {
    use chrono::Duration;

    use super::*;
    use crate::fake_keycloak::{FakeKeycloak, FakeResponse};

    const FEDID: &str = "abc12345";

    async fn fake_returning(fedid_claim: Option<&str>, expires_in: Option<u64>) -> FakeKeycloak {
        FakeKeycloak::start(FakeResponse::Token {
            fedid_claim: fedid_claim.map(str::to_owned),
            expires_in,
        })
        .await
    }

    fn assert_close(actual: DateTime<Utc>, expected: DateTime<Utc>) {
        assert!(
            (actual - expected).abs() < Duration::seconds(5),
            "{actual} is not close to {expected}"
        );
    }

    #[tokio::test]
    async fn issue_uses_client_credentials_grant_with_posix_uid_scope() {
        let fake = fake_returning(Some(FEDID), Some(300)).await;
        fake.impersonation_client()
            .await
            .issue(FEDID)
            .await
            .unwrap();
        let form = &fake.requests()[0].form;
        assert_eq!(form["grant_type"], "client_credentials");
        assert_eq!(form["scope"], "posix-uid");
    }

    #[tokio::test]
    async fn issue_sends_impersonate_fedid() {
        let fake = fake_returning(Some(FEDID), Some(300)).await;
        fake.impersonation_client()
            .await
            .issue(FEDID)
            .await
            .unwrap();
        assert_eq!(fake.requests()[0].form["impersonate-fedid"], FEDID);
    }

    #[tokio::test]
    async fn issue_authenticates_with_basic_auth() {
        let fake = fake_returning(Some(FEDID), Some(300)).await;
        fake.impersonation_client()
            .await
            .issue(FEDID)
            .await
            .unwrap();
        assert_eq!(
            fake.requests()[0].authorization.as_deref(),
            Some("Basic d29ya2Zsb3dzLXRva2Vucy1jbGllbnQ6dG9rZW5zLXNlY3JldA==")
        );
    }

    #[tokio::test]
    async fn issue_returns_access_token_and_expiry() {
        let fake = fake_returning(Some(FEDID), Some(300)).await;
        let token = fake
            .impersonation_client()
            .await
            .issue(FEDID)
            .await
            .unwrap();
        assert_eq!(token.access_token.split('.').count(), 3);
        assert_close(token.expires_at, Utc::now() + Duration::seconds(300));
    }

    #[tokio::test]
    async fn issue_defaults_expiry_when_keycloak_omits_expires_in() {
        let fake = fake_returning(Some(FEDID), None).await;
        let token = fake
            .impersonation_client()
            .await
            .issue(FEDID)
            .await
            .unwrap();
        assert_close(token.expires_at, Utc::now() + Duration::seconds(60));
    }

    #[tokio::test]
    async fn issue_rejects_token_with_mismatched_fedid() {
        let fake = fake_returning(Some("xyz99999"), Some(300)).await;
        assert!(
            fake.impersonation_client()
                .await
                .issue(FEDID)
                .await
                .is_err()
        );
    }

    #[tokio::test]
    async fn issue_rejects_token_without_fedid_claim() {
        let fake = fake_returning(None, Some(300)).await;
        assert!(
            fake.impersonation_client()
                .await
                .issue(FEDID)
                .await
                .is_err()
        );
    }

    #[tokio::test]
    async fn issue_rejects_empty_fedid_without_http_call() {
        let fake = fake_returning(Some(""), Some(300)).await;
        assert!(fake.impersonation_client().await.issue("").await.is_err());
        assert!(fake.requests().is_empty());
    }

    #[tokio::test]
    async fn issue_propagates_keycloak_error_response() {
        let fake = FakeKeycloak::start(FakeResponse::Error).await;
        assert!(
            fake.impersonation_client()
                .await
                .issue(FEDID)
                .await
                .is_err()
        );
    }
}
