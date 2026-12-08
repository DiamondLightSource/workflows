use k8s_openapi::api::core::v1::Pod;
use k8s_openapi::apimachinery::pkg::apis::meta::v1::{ObjectMeta, OwnerReference};
use kube::api::DynamicObject;

use crate::k8s::K8sApi;

use super::authz_error::AuthzError;

const CREATOR_FEDID_LABEL: &str = "workflows.diamond.ac.uk/creator-fedid";

pub async fn resolve_fedid(k8s: &dyn K8sApi, pod: &Pod) -> Result<String, AuthzError> {
    let workflow = get_pod_workflow(k8s, pod).await?;
    ensure_workflow_owns_pod(&workflow, pod)?;
    creator_fedid(&workflow)
}

async fn get_pod_workflow(k8s: &dyn K8sApi, pod: &Pod) -> Result<DynamicObject, AuthzError> {
    let pod_name = pod.metadata.name.as_deref().unwrap_or("<missing name>");
    let pod_namespace = pod.metadata.namespace.as_deref().ok_or_else(|| {
        AuthzError::WorkflowResolution(format!("pod {pod_name} has no namespace"))
    })?;

    let workflow_name = pod
        .metadata
        .labels
        .as_ref()
        .and_then(|l| l.get("workflows.argoproj.io/workflow"))
        .ok_or_else(|| {
            AuthzError::WorkflowResolution(format!(
                "label workflows.argoproj.io/workflow missing on pod \
                 {pod_namespace}/{pod_name}"
            ))
        })?;

    k8s.get_workflow(pod_namespace, workflow_name)
        .await
        .map_err(|e| {
            AuthzError::WorkflowResolution(format!(
                "failed to get workflow {pod_namespace}/{workflow_name}: {e}"
            ))
        })
}

fn ensure_workflow_owns_pod(workflow: &DynamicObject, pod: &Pod) -> Result<(), AuthzError> {
    let workflow_uid = workflow
        .metadata
        .uid
        .as_deref()
        .filter(|uid| !uid.is_empty());
    let controller = pod
        .metadata
        .owner_references
        .iter()
        .flatten()
        .find(|owner| owner.controller == Some(true));

    match controller {
        Some(owner) if is_workflow(owner) && workflow_uid == Some(owner.uid.as_str()) => Ok(()),
        _ => Err(AuthzError::OwnerMismatch(format!(
            "pod {} is controlled by {}, expected Workflow/{} (uid {})",
            qualified_name(&pod.metadata),
            controller.map_or_else(
                || "nothing".to_string(),
                |owner| format!("{}/{} (uid {})", owner.kind, owner.name, owner.uid)
            ),
            workflow
                .metadata
                .name
                .as_deref()
                .unwrap_or("<missing name>"),
            workflow_uid.unwrap_or("<missing uid>"),
        ))),
    }
}

fn is_workflow(owner: &OwnerReference) -> bool {
    owner.kind == "Workflow" && owner.api_version.starts_with("argoproj.io/")
}

fn creator_fedid(workflow: &DynamicObject) -> Result<String, AuthzError> {
    workflow
        .metadata
        .labels
        .as_ref()
        .and_then(|labels| labels.get(CREATOR_FEDID_LABEL))
        .filter(|fedid| !fedid.is_empty())
        .cloned()
        .ok_or_else(|| AuthzError::MissingFedid(qualified_name(&workflow.metadata)))
}

pub(super) fn qualified_name(metadata: &ObjectMeta) -> String {
    format!(
        "{}/{}",
        metadata
            .namespace
            .as_deref()
            .unwrap_or("<missing namespace>"),
        metadata.name.as_deref().unwrap_or("<missing name>")
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::mock_k8s::{MockK8sApi, WORKFLOW_UID, owner, pod_owned_by, workflow_pod};

    #[tokio::test]
    async fn resolve_fedid_reads_creator_fedid_label() {
        let k8s = MockK8sApi::with_workflow_labels(&[(
            "workflows.diamond.ac.uk/creator-fedid",
            "abc12345",
        )]);
        let fedid = resolve_fedid(&k8s, &workflow_pod()).await.unwrap();
        assert_eq!(fedid, "abc12345");
    }

    #[tokio::test]
    async fn resolve_fedid_ignores_creator_labels() {
        let k8s = MockK8sApi::with_workflow_labels(&[
            ("workflows.argoproj.io/creator", "abc12345"),
            ("workflows.diamond.ac.uk/creator", "abc12345"),
        ]);
        let error = resolve_fedid(&k8s, &workflow_pod()).await.unwrap_err();
        assert!(matches!(error, AuthzError::MissingFedid(_)), "{error}");
    }

    #[tokio::test]
    async fn resolve_fedid_treats_empty_label_as_missing() {
        let k8s =
            MockK8sApi::with_workflow_labels(&[("workflows.diamond.ac.uk/creator-fedid", "")]);
        let error = resolve_fedid(&k8s, &workflow_pod()).await.unwrap_err();
        assert!(matches!(error, AuthzError::MissingFedid(_)), "{error}");
    }

    #[tokio::test]
    async fn resolve_fedid_requires_pod_workflow_label() {
        let k8s = MockK8sApi::with_workflow_labels(&[(
            "workflows.diamond.ac.uk/creator-fedid",
            "abc12345",
        )]);
        let mut pod = workflow_pod();
        pod.metadata.labels = None;
        let error = resolve_fedid(&k8s, &pod).await.unwrap_err();
        assert!(
            matches!(error, AuthzError::WorkflowResolution(_)),
            "{error}"
        );
    }

    #[tokio::test]
    async fn resolve_fedid_requires_pod_namespace() {
        let k8s = MockK8sApi::with_workflow_labels(&[(
            "workflows.diamond.ac.uk/creator-fedid",
            "abc12345",
        )]);
        let mut pod = workflow_pod();
        pod.metadata.namespace = None;
        let error = resolve_fedid(&k8s, &pod).await.unwrap_err();
        assert!(
            matches!(error, AuthzError::WorkflowResolution(_)),
            "{error}"
        );
    }

    #[tokio::test]
    async fn resolve_fedid_rejects_pod_without_workflow_controller_owner() {
        let k8s = MockK8sApi::with_workflow_labels(&[(
            "workflows.diamond.ac.uk/creator-fedid",
            "abc12345",
        )]);
        let pod = pod_owned_by(owner("kubeflow.org/v2beta1", "MPIJob", WORKFLOW_UID));
        let error = resolve_fedid(&k8s, &pod).await.unwrap_err();
        assert!(matches!(error, AuthzError::OwnerMismatch(_)), "{error}");
    }

    #[tokio::test]
    async fn resolve_fedid_rejects_owner_uid_mismatch() {
        let k8s = MockK8sApi::with_workflow_labels(&[(
            "workflows.diamond.ac.uk/creator-fedid",
            "abc12345",
        )]);
        let pod = pod_owned_by(owner(
            "argoproj.io/v1alpha1",
            "Workflow",
            "other-workflow-uid",
        ));
        let error = resolve_fedid(&k8s, &pod).await.unwrap_err();
        assert!(matches!(error, AuthzError::OwnerMismatch(_)), "{error}");
    }
}
