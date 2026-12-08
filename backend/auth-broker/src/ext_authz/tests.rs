use std::sync::Arc;
use std::time::Duration;

use axum::Router;
use axum::http::StatusCode;
use axum_test::TestServer;
use k8s_openapi::api::core::v1::{Namespace, ServiceAccount};
use k8s_openapi::apiextensions_apiserver::pkg::apis::apiextensions::v1::CustomResourceDefinition;
use kube::api::{Api, DynamicObject, PostParams};
use kube::config::KubeConfigOptions;
use testcontainers::runners::AsyncRunner;

use crate::ext_authz::authorize_request;
use crate::fake_keycloak::{FakeKeycloak, FakeResponse};
use crate::k8s::K8sApi;
use crate::mock_k8s::{CREATOR_FEDID, MockK8sApi, owner, pod_owned_by, workflow_pod};
use crate::state::AuthBrokerState;

async fn server_with(k8s: Arc<dyn K8sApi>) -> (FakeKeycloak, TestServer) {
    let keycloak = FakeKeycloak::start(FakeResponse::Impersonated { expires_in: 300 }).await;
    let state = AuthBrokerState::with_k8s_and_client(k8s, keycloak.impersonation_client().await);
    let server = TestServer::new(Router::new().fallback(authorize_request).with_state(state))
        .expect("start test server");
    (keycloak, server)
}

fn init_test() {
    let _ = env_logger::try_init();
    let _ = auth_core::rustls::crypto::aws_lc_rs::default_provider().install_default();
}

async fn send_auth_request(server: &axum_test::TestServer, token: &str) -> axum_test::TestResponse {
    server
        .post("/")
        .add_header("K8s-Pod-Service-Account-Token", token)
        .await
}

fn assert_forbidden_because(resp: &axum_test::TestResponse, reason: &str) {
    resp.assert_status(StatusCode::FORBIDDEN);
    let body = resp.text();
    assert!(body.contains(reason), "expected {reason:?} in {body:?}");
}

async fn create_namespace(client: &kube::Client, name: &str) -> anyhow::Result<()> {
    let api: Api<Namespace> = Api::all(client.clone());
    let ns = serde_json::from_value(serde_json::json!({
        "apiVersion": "v1",
        "kind": "Namespace",
        "metadata": { "name": name }
    }))?;
    api.create(&PostParams::default(), &ns).await?;
    Ok(())
}

async fn create_service_account(
    client: &kube::Client,
    namespace: &str,
    name: &str,
) -> anyhow::Result<()> {
    let api: Api<ServiceAccount> = Api::namespaced(client.clone(), namespace);
    let service_account = serde_json::from_value(serde_json::json!({
        "apiVersion": "v1",
        "kind": "ServiceAccount",
        "metadata": { "name": name }
    }))?;
    api.create(&PostParams::default(), &service_account).await?;
    Ok(())
}

async fn install_argo_crd(client: &kube::Client) -> anyhow::Result<()> {
    let api: Api<CustomResourceDefinition> = Api::all(client.clone());
    let crd = serde_json::from_value(serde_json::json!({
        "apiVersion": "apiextensions.k8s.io/v1",
        "kind": "CustomResourceDefinition",
        "metadata": {
            "name": "workflows.argoproj.io"
        },
        "spec": {
            "group": "argoproj.io",
            "names": {
                "kind": "Workflow",
                "listKind": "WorkflowList",
                "plural": "workflows",
                "singular": "workflow"
            },
            "scope": "Namespaced",
            "versions": [{
                "name": "v1alpha1",
                "served": true,
                "storage": true,
                "schema": {
                    "openAPIV3Schema": {
                        "type": "object",
                        "x-kubernetes-preserve-unknown-fields": true
                    }
                }
            }]
        }
    }))?;
    api.create(&PostParams::default(), &crd).await?;
    tokio::time::sleep(Duration::from_secs(2)).await;
    Ok(())
}

async fn create_test_workflow(
    client: &kube::Client,
    namespace: &str,
    workflow_name: &str,
    creator_fedid: &str,
) -> anyhow::Result<String> {
    let gvk = kube::core::GroupVersionKind::gvk("argoproj.io", "v1alpha1", "Workflow");
    let resource = kube::api::ApiResource::from_gvk_with_plural(&gvk, "workflows");
    let api: Api<DynamicObject> = Api::namespaced_with(client.clone(), namespace, &resource);
    let mut workflow = DynamicObject::new(workflow_name, &resource).within(namespace);
    workflow.metadata.labels = Some(
        [(
            "workflows.diamond.ac.uk/creator-fedid".to_string(),
            creator_fedid.to_string(),
        )]
        .into_iter()
        .collect(),
    );
    let created = api.create(&PostParams::default(), &workflow).await?;
    created
        .metadata
        .uid
        .ok_or_else(|| anyhow::anyhow!("created workflow has no uid"))
}

async fn create_test_pod(
    client: &kube::Client,
    namespace: &str,
    pod_name: &str,
    workflow_name: &str,
    workflow_uid: &str,
    service_account_name: &str,
    audience: &str,
) -> anyhow::Result<()> {
    use k8s_openapi::api::core::v1::Pod;
    use kube::{Api, api::PostParams};

    let api: Api<Pod> = Api::namespaced(client.clone(), namespace);

    let pod: Pod = serde_json::from_value(serde_json::json!({
        "apiVersion": "v1",
        "kind": "Pod",
        "metadata": {
            "name": pod_name,
            "labels": {
                "workflows.argoproj.io/workflow": workflow_name
            },
            "ownerReferences": [{
                "apiVersion": "argoproj.io/v1alpha1",
                "kind": "Workflow",
                "name": workflow_name,
                "uid": workflow_uid,
                "controller": true
            }]
        },
        "spec": {
            "serviceAccountName": service_account_name,
            "restartPolicy": "Never",
            "containers": [{
                "name": "main",
                "image": "busybox:1.36.1-musl",
                "command": ["sh", "-c", "sleep 3600"],
                "volumeMounts": [{
                    "name": "projected-token",
                    "mountPath": "/var/run/test-token",
                    "readOnly": true
                }]
            }],
            "volumes": [{
                "name": "projected-token",
                "projected": {
                    "sources": [{
                        "serviceAccountToken": {
                            "path": "token",
                            "audience": audience,
                            "expirationSeconds": 3600
                        }
                    }]
                }
            }]
        }
    }))?;

    api.create(&PostParams::default(), &pod).await?;
    Ok(())
}

async fn setup_k3s_cluster() -> auth_core::Result<(
    kube::Client,
    testcontainers::ContainerAsync<testcontainers_modules::k3s::K3s>,
)> {
    use testcontainers_modules::{
        k3s::{K3s, KUBE_SECURE_PORT},
        testcontainers::ImageExt,
    };
    let k3s_instance = K3s::default()
        .with_conf_mount(std::env::temp_dir())
        .with_privileged(true)
        .with_userns_mode("host")
        .start()
        .await?;

    let kube_port = k3s_instance.get_host_port_ipv4(KUBE_SECURE_PORT).await?;
    let kube_conf = k3s_instance
        .image()
        .read_kube_config()
        .expect("Cannot read kube conf");

    let mut kubeconfig: kube::config::Kubeconfig = serde_yaml::from_str(&kube_conf)?;

    let cluster = kubeconfig
        .clusters
        .first_mut()
        .and_then(|it| it.cluster.as_mut())
        .expect("no cluster found in kubeconfig");

    cluster.server = Some(format!("https://localhost:{kube_port}"));

    let config =
        kube::Config::from_custom_kubeconfig(kubeconfig, &KubeConfigOptions::default()).await?;

    let kube_client = kube::Client::try_from(config)?;

    Ok((kube_client, k3s_instance))
}

async fn wait_for_pod_running(
    client: &kube::Client,
    namespace: &str,
    pod_name: &str,
) -> anyhow::Result<()> {
    use k8s_openapi::api::core::v1::Pod;
    use kube::Api;
    use std::time::Duration;
    use tokio::time::{sleep, timeout};

    let pods: Api<Pod> = Api::namespaced(client.clone(), namespace);

    timeout(Duration::from_secs(60), async {
        loop {
            let pod = pods.get(pod_name).await?;

            let phase = pod.status.as_ref().and_then(|s| s.phase.as_deref());

            if phase == Some("Running") {
                return Ok::<_, anyhow::Error>(());
            }

            sleep(Duration::from_millis(500)).await;
        }
    })
    .await??;

    Ok(())
}

async fn read_projected_token_from_pod(
    client: &kube::Client,
    namespace: &str,
    pod_name: &str,
) -> anyhow::Result<String> {
    use k8s_openapi::api::core::v1::Pod;
    use kube::{Api, api::AttachParams};
    use tokio::io::AsyncReadExt;

    let pods: Api<Pod> = Api::namespaced(client.clone(), namespace);

    let mut attached = pods
        .exec(
            pod_name,
            vec!["cat", "/var/run/test-token/token"],
            &AttachParams::default().stdout(true).stderr(true),
        )
        .await?;

    let mut stdout = attached
        .stdout()
        .ok_or_else(|| anyhow::anyhow!("pod exec did not provide stdout"))?;

    let mut token = String::new();
    stdout.read_to_string(&mut token).await?;

    let token = token.trim().to_string();

    if token.is_empty() {
        anyhow::bail!("projected service account token was empty");
    }

    Ok(token)
}

fn assert_auth_response_contains_bearer_token_header(resp: &axum_test::TestResponse) {
    resp.assert_status_ok();
    let auth_header = resp
        .headers()
        .get("authorization")
        .expect("response should contain authorization header");
    let auth_str = auth_header
        .to_str()
        .expect("authorization header should be valid ASCII");
    assert!(
        auth_str.starts_with("Bearer "),
        "expected Bearer token, got: {auth_str}"
    );
    assert!(
        auth_str.len() > "Bearer ".len(),
        "token should not be empty"
    );
}

#[tokio::test]
async fn authorize_request_returns_bearer_for_creator_fedid() {
    let (keycloak, server) = server_with(Arc::new(MockK8sApi::with_creator_fedid())).await;
    let resp = send_auth_request(&server, "pod-token").await;
    assert_auth_response_contains_bearer_token_header(&resp);
    assert_eq!(
        keycloak.requests()[0].form["impersonate-fedid"],
        CREATOR_FEDID
    );
}

#[tokio::test]
async fn authorize_request_returns_403_when_creator_fedid_missing() {
    let k8s = MockK8sApi::with_workflow_labels(&[("workflows.argoproj.io/creator", CREATOR_FEDID)]);
    let (keycloak, server) = server_with(Arc::new(k8s)).await;
    let resp = send_auth_request(&server, "pod-token").await;
    assert_forbidden_because(&resp, "missing creator-fedid label");
    assert!(keycloak.requests().is_empty());
}

#[tokio::test]
async fn authorize_request_returns_403_on_owner_mismatch() {
    let k8s = MockK8sApi {
        pod: pod_owned_by(owner(
            "argoproj.io/v1alpha1",
            "Workflow",
            "other-workflow-uid",
        )),
        ..MockK8sApi::with_creator_fedid()
    };
    let (keycloak, server) = server_with(Arc::new(k8s)).await;
    let resp = send_auth_request(&server, "pod-token").await;
    assert_forbidden_because(&resp, "pod owner mismatch");
    assert!(keycloak.requests().is_empty());
}

#[tokio::test]
async fn authorize_request_rejects_pod_without_uid() {
    let mut pod = workflow_pod();
    pod.metadata.uid = None;
    let k8s = MockK8sApi {
        pod,
        ..MockK8sApi::with_creator_fedid()
    };
    let (keycloak, server) = server_with(Arc::new(k8s)).await;
    let resp = send_auth_request(&server, "pod-token").await;
    assert_forbidden_because(&resp, "pod has no uid");
    assert!(keycloak.requests().is_empty());
}

#[tokio::test]
async fn test_authorize_request_with_valid_token_and_k3s() -> auth_core::Result<()> {
    init_test();

    let (kube_client, k3s) = setup_k3s_cluster().await?;

    let namespace = "test-ns";
    let service_account = "test-sa";
    let pod_name = "test-pod";
    let workflow_name = "test-workflow";
    let audience = "workflows-auth-broker";

    create_namespace(&kube_client, namespace).await?;
    create_service_account(&kube_client, namespace, service_account).await?;

    install_argo_crd(&kube_client).await?;
    let workflow_uid =
        create_test_workflow(&kube_client, namespace, workflow_name, CREATOR_FEDID).await?;

    create_test_pod(
        &kube_client,
        namespace,
        pod_name,
        workflow_name,
        &workflow_uid,
        service_account,
        audience,
    )
    .await?;

    wait_for_pod_running(&kube_client, namespace, pod_name).await?;

    let service_account_token =
        read_projected_token_from_pod(&kube_client, namespace, pod_name).await?;

    let k8s: Arc<dyn K8sApi> = Arc::new(crate::k8s::RealK8sApi::new(kube_client, audience.into()));
    let (keycloak, server) = server_with(k8s).await;

    let resp = send_auth_request(&server, &service_account_token).await;
    assert_auth_response_contains_bearer_token_header(&resp);
    assert_eq!(
        keycloak.requests()[0].form["impersonate-fedid"],
        CREATOR_FEDID
    );

    k3s.stop_with_timeout(Some(60)).await?;

    Ok(())
}
