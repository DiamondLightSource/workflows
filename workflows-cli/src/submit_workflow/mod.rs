use serde_yaml::{self, Value};
use std::fs;
use std::path::Path;

use crate::SubmitArgs;
use crate::command_runner::get_command_factory;
use crate::helm_integration::{ManifestType, helm_to_manifest};

fn workflow_url(session: &str, workflow_name: &str, uid: &str) -> String {
    format!(
        "https://workflows.diamond.ac.uk/workflows/{}/{}:{}:{}",
        session, session, workflow_name, uid
    )
}

pub fn submit(args: SubmitArgs) {
    let result = match args.manifest_type {
        ManifestType::Manifest => submit_manifest(&args.file_path, &args.session, &args.parameters),
        ManifestType::Helm => submit_helm(&args.file_path, &args.session, &args.parameters),
    };

    if let Ok((workflow_name, workflow_uid)) = result {
        match workflow_uid {
            Some(uid) => println!(
                "Submitted Workflow {} to {}",
                workflow_name,
                workflow_url(&args.session, &workflow_name, &uid)
            ),
            None => eprintln!(
                "Workflow {} was submitted successfully, but we couldn't generate a link \
                 to it. You can find it in the dashboard at https://workflows.diamond.ac.uk",
                workflow_name
            ),
        }
        std::process::exit(0);
    } else if let Err(e) = result {
        if e.contains("authentication error") {
            let msg = format!(
                "Authentication error, please run 'kubectl get workflows -n {}' to prompt a login, and try again.",
                args.session
            );
            eprintln!("{msg}");
        } else {
            let msg = format!("There was an error when trying to submit the workflow:\n{e}");
            eprintln!("{msg}");
        }
        std::process::exit(1);
    }
}

fn submit_helm(
    target: &Path,
    session: &str,
    parameters: &[String],
) -> Result<(String, Option<String>), String> {
    let manifest = helm_to_manifest(target, false)?;

    if manifest.len() > 1 {
        let msg = format!(
            "Found more than one template in {}. Templates can only be tested one at a time.",
            target.display()
        );
        return Err(msg);
    }

    let raw_manifest = manifest.first().ok_or("No manifests returned")?;
    submit_from_str(raw_manifest, session, parameters)
}

fn submit_manifest(
    target: &Path,
    session: &str,
    parameters: &[String],
) -> Result<(String, Option<String>), String> {
    let raw_manifest = read_manifest(target)?;
    submit_from_str(&raw_manifest, session, parameters)
}

fn submit_from_str(
    raw_manifest: &str,
    session: &str,
    parameters: &[String],
) -> Result<(String, Option<String>), String> {
    let mut parsed: Value = serde_yaml::from_str(raw_manifest)
        .map_err(|e| format!("Could not parse the manifest {e}"))?;

    parsed
        .as_mapping_mut()
        .ok_or("Malformed manifest. Expected a dictionary.")?
        .insert("kind".into(), "Workflow".into());

    let metadata = parsed
        .get_mut("metadata")
        .ok_or("Could not find metadata tag in template")?;

    if let Value::Mapping(metadata) = metadata {
        let name = metadata
            .get("name")
            .ok_or("Could not find name of template")?;
        let mut formatted_name = name.as_str().unwrap().to_string();
        formatted_name.push('-');

        metadata.remove("name");
        metadata.insert("generateName".into(), formatted_name.into());
    };

    let yaml = serde_json::to_string(&parsed).unwrap();
    let mut command = get_command_factory().new_command("argo");

    command
        .arg("submit")
        .arg("-")
        .arg("-n")
        .arg(session)
        .arg("-o")
        .arg("json");

    for parameter in parameters {
        command.arg("-p").arg(parameter);
    }

    let response = command
        .output_with_stdin(yaml.as_bytes())
        .map_err(|e| format!("Failed to run argo command: {e}"))?;

    if !response.status.success() {
        let error = String::from_utf8_lossy(&response.stderr);
        return Err(error.to_string());
    }

    let stdout = String::from_utf8(response.stdout)
        .map_err(|e| format!("Could not parse argo submit response: {e}"))?;
    let json: serde_json::Value =
        serde_json::from_str(&stdout).map_err(|e| format!("Could not parse workflow JSON: {e}"))?;

    let name = json
        .get("metadata")
        .and_then(|metadata| metadata.get("name"))
        .and_then(|name| name.as_str())
        .ok_or("Could not extract submitted workflow name")?;

    let uid = json
        .get("metadata")
        .and_then(|metadata| metadata.get("uid"))
        .and_then(|uid| uid.as_str())
        .map(|uid| uid.trim().to_string());

    Ok((name.to_string(), uid))
}

fn read_manifest(target: &Path) -> Result<String, String> {
    if !(target.exists() && target.is_file()) {
        return Err(format!("Template at {} does not exist", target.display()));
    }
    fs::read_to_string(target).map_err(|e| format!("Failed to read file {e}"))
}

#[cfg(test)]
mod tests {
    // Theses tests use the MockCommand runner, rather than the real Command library.
    // This lets us mock the output of argo/helm/etc in tests so the actual binaries
    // and sample workflows aren't needed for unit testing.

    // By default, the real Command library will be used, but for testing you should
    // switch to the Mock version by setting WORKFLOWS_CLI_TEST_ENABLE_MOCK_COMMAND=1.
    // The mock command runner will lookup the intended command in the mock_commands
    // list (found in tests/mock_commands.yaml), and then return a configured response,
    // bypassing the need to have the underlying CLI installed, and making tests
    // repeatable.

    // Each test will set an active_mapping, which dictates which corresponds to a key
    // in mock_commands.yaml that the command outputs will be taken from.

    // Usage: WORKFLOWS_CLI_TEST_ENABLE_MOCK_COMMAND=1 cargo test

    use std::env;
    use std::path::Path;

    use serial_test::serial;

    use crate::submit_workflow::{submit_helm, submit_manifest};

    #[test]
    #[serial]
    fn test_submit_manifest() {
        unsafe {
            env::set_var("WORKFLOW_CLI_TEST_ACTIVE_MAPPING", "submit_workflow");
        }
        let path = Path::new("./tests/manifests/workflow1.yaml");
        let result = submit_manifest(path, "SESSION", &[]).unwrap();
        assert_eq!(
            result,
            (
                "conditional-steps-40".to_string(),
                Some("test-uid-12345".to_string())
            )
        );
    }

    #[test]
    #[serial]
    fn test_submit_helm() {
        unsafe {
            env::set_var("WORKFLOW_CLI_TEST_ACTIVE_MAPPING", "submit_workflow");
        }
        let path = Path::new("./tests/charts/templates/workflow1.yaml");
        let result = submit_helm(path, "SESSION", &[]).unwrap();
        assert_eq!(
            result,
            (
                "conditional-steps-40".to_string(),
                Some("test-uid-12345".to_string())
            )
        );
    }

    #[test]
    #[serial]
    fn test_submit_manifest_with_parameter() {
        unsafe {
            env::set_var("WORKFLOW_CLI_TEST_ACTIVE_MAPPING", "submit_workflow");
        }

        let path = Path::new("./tests/manifests/workflow1.yaml");

        let result = submit_manifest(path, "SESSION", &["message=hello".to_string()]).unwrap();

        assert_eq!(
            result,
            (
                "conditional-steps-40".to_string(),
                Some("test-uid-12345".to_string())
            )
        );
    }

    #[test]
    #[serial]
    fn test_submit_manifest_no_uid() {
        unsafe {
            env::set_var("WORKFLOW_CLI_TEST_ACTIVE_MAPPING", "submit_workflow_no_uid");
        }
        let path = Path::new("./tests/manifests/workflow1.yaml");
        let result = submit_manifest(path, "SESSION", &[]).unwrap();
        assert_eq!(result, ("conditional-steps-40".to_string(), None::<String>));
    }

    #[test]
    #[serial]
    fn multiple_templates() {
        unsafe {
            env::set_var(
                "WORKFLOW_CLI_TEST_ACTIVE_MAPPING",
                "submit_workflow_failing",
            );
        }
        let path = Path::new("./tests/charts/templates/workflow1.yaml");
        let result = submit_helm(path, "SESSION", &[]).err();

        let expected_err = Some("Found more than one template in ./tests/charts/templates/workflow1.yaml. Templates can only be tested one at a time.".to_string());
        assert_eq!(expected_err, result);
    }

    #[test]
    fn test_workflow_url() {
        let url = super::workflow_url("md73575-22", "conditional-steps-gkwnc", "19563-test");

        assert_eq!(
            url,
            "https://workflows.diamond.ac.uk/workflows/md73575-22/md73575-22:conditional-steps-gkwnc:19563-test"
        );
    }
}
