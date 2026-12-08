use k8s_openapi::api::authentication::v1::{TokenReview, TokenReviewStatus, UserInfo};
use k8s_openapi::api::core::v1::Pod;
use k8s_openapi::apimachinery::pkg::apis::meta::v1::{ObjectMeta, OwnerReference};
use kube::api::{ApiResource, DynamicObject};
use kube::core::GroupVersionKind;

use auth_core::async_trait::async_trait;

use crate::k8s::K8sApi;

pub const POD_NAMESPACE: &str = "test-ns";
pub const POD_NAME: &str = "test-pod";
pub const POD_UID: &str = "test-pod-uid";
pub const WORKFLOW_NAME: &str = "test-workflow";
pub const WORKFLOW_UID: &str = "test-workflow-uid";
pub const CREATOR_FEDID: &str = "abc12345";

pub struct MockK8sApi {
    pub pod: Pod,
    pub workflow_labels: Vec<(&'static str, &'static str)>,
}

impl MockK8sApi {
    pub fn with_workflow_labels(labels: &[(&'static str, &'static str)]) -> Self {
        Self {
            pod: workflow_pod(),
            workflow_labels: labels.to_vec(),
        }
    }

    pub fn with_creator_fedid() -> Self {
        Self::with_workflow_labels(&[("workflows.diamond.ac.uk/creator-fedid", CREATOR_FEDID)])
    }
}

pub fn owner(api_version: &str, kind: &str, uid: &str) -> OwnerReference {
    OwnerReference {
        api_version: api_version.to_string(),
        kind: kind.to_string(),
        name: WORKFLOW_NAME.to_string(),
        uid: uid.to_string(),
        controller: Some(true),
        ..OwnerReference::default()
    }
}

pub fn pod_owned_by(owner: OwnerReference) -> Pod {
    Pod {
        metadata: ObjectMeta {
            name: Some(POD_NAME.to_string()),
            namespace: Some(POD_NAMESPACE.to_string()),
            uid: Some(POD_UID.to_string()),
            labels: Some(
                [(
                    "workflows.argoproj.io/workflow".to_string(),
                    WORKFLOW_NAME.to_string(),
                )]
                .into_iter()
                .collect(),
            ),
            owner_references: Some(vec![owner]),
            ..ObjectMeta::default()
        },
        ..Pod::default()
    }
}

pub fn workflow_pod() -> Pod {
    pod_owned_by(owner("argoproj.io/v1alpha1", "Workflow", WORKFLOW_UID))
}

#[async_trait]
impl K8sApi for MockK8sApi {
    async fn create_token_review(&self, _token: &str) -> anyhow::Result<TokenReview> {
        Ok(TokenReview {
            metadata: ObjectMeta::default(),
            spec: Default::default(),
            status: Some(TokenReviewStatus {
                authenticated: Some(true),
                error: None,
                user: Some(UserInfo {
                    extra: Some(
                        [
                            (
                                "authentication.kubernetes.io/pod-name".to_string(),
                                vec![POD_NAME.to_string()],
                            ),
                            (
                                "authentication.kubernetes.io/pod-uid".to_string(),
                                vec![POD_UID.to_string()],
                            ),
                        ]
                        .into_iter()
                        .collect(),
                    ),
                    groups: None,
                    uid: None,
                    username: Some(format!("system:serviceaccount:{POD_NAMESPACE}:test-sa")),
                }),
                audiences: None,
            }),
        })
    }

    async fn get_pod(&self, _namespace: &str, _name: &str) -> anyhow::Result<Pod> {
        Ok(self.pod.clone())
    }

    async fn get_workflow(&self, namespace: &str, name: &str) -> anyhow::Result<DynamicObject> {
        let gvk = GroupVersionKind::gvk("argoproj.io", "v1alpha1", "Workflow");
        let resource = ApiResource::from_gvk_with_plural(&gvk, "workflows");
        let mut workflow = DynamicObject::new(name, &resource).within(namespace);
        workflow.metadata.uid = Some(WORKFLOW_UID.to_string());
        workflow.metadata.labels = Some(
            self.workflow_labels
                .iter()
                .map(|(key, value)| (key.to_string(), value.to_string()))
                .collect(),
        );
        Ok(workflow)
    }
}
