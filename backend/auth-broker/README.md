# auth-broker

External authorization service for Envoy-compatible proxies in Argo Workflows pods.
Issues a bearer token for the workflow's creator, using Keycloak impersonation, only to pods allowed to receive it.

## Overview

auth-broker implements Envoy's [External Authorization](https://www.envoyproxy.io/docs/envoy/latest/configuration/http/http_filters/ext_authz_filter) protocol. When an Argo Workflows pod makes an outbound request, the sidecar proxy forwards the request headers to auth-broker, which:

1. **Authenticates the pod** via Kubernetes TokenReview of its projected service account token (audience `workflows-auth-broker` by default).
2. **Verifies pod identity** by fetching the pod from the API server and confirming its UID matches the token.
3. **Finds the pod's Workflow** from the pod label `workflows.argoproj.io/workflow`, and requires the pod's controller `ownerReference` to be that `argoproj.io` Workflow, with a matching UID.
4. **Reads the creator's FedID** from the Workflow label `workflows.diamond.ac.uk/creator-fedid`.
5. **Impersonates the creator**: a `client_credentials` grant with `scope=posix-uid` and `impersonate-fedid=<fedid>`, authenticated as the `workflows-tokens-client` Keycloak client. The returned access token must carry a `fedid` claim equal to the requested FedID.
6. **Returns the token** in an `Authorization: Bearer` header.

FedIDs are cached per pod for 5 minutes, and tokens per FedID until 30 seconds before they expire (at most 5 minutes). There is no database.

## Trust model

auth-broker can mint a token for any FedID, so the FedID must come from a source users cannot influence:

- The Kubernetes API server maps the `fedid` claim of the submitter's token to the user extra `workflows.diamond.ac.uk/fedid` (`authenticationConfiguration` in `charts/workflows-cluster`).
- The `posix-uid-label` MutatingAdmissionPolicy (`charts/workflows`) copies that extra onto every new Workflow as `creator-fedid`, overwriting anything the user sent. Requests without the extra, such as service accounts, get an empty value.
- The `protect-workflow-identity` ValidatingAdmissionPolicies stop `creator-fedid` from changing after creation, and stop a workflow pod's `workflows.argoproj.io/workflow` label and `ownerReferences` from being changed or added.
- The owner check in step 3 covers pods created by another controller with a forged workflow label.

## Errors

| Status | Cause |
|---|---|
| 403 | Missing or unauthenticated service account token, pod not found or UID mismatch, workflow not found, `OwnerMismatch` (pod not controlled by its Workflow), `MissingFedid` (empty or absent `creator-fedid`, e.g. triggered workflows) |
| 503 | The TokenReview call failed, Keycloak rejected the impersonation request, or the issued token's `fedid` did not match |

## Configuration

Every option can be set with a command-line flag or an environment variable.

| Flag | Environment variable | Default | Description |
|---|---|---|---|
| `--oidc-provider-url` | `WORKFLOWS_AUTH_BROKER_OIDC_PROVIDER_URL` | | OIDC issuer URL, used for discovery |
| `--port` | `WORKFLOWS_AUTH_BROKER_PORT` | | Listen port |
| `--client-id` | `WORKFLOWS_AUTH_BROKER_CLIENT_ID` | | Impersonation client ID (`workflows-tokens-client`) |
| `--client-secret` | `WORKFLOWS_AUTH_BROKER_CLIENT_SECRET` | | Impersonation client secret |
| `--scope` | `WORKFLOWS_AUTH_BROKER_SCOPE` | `posix-uid` | Scope requested for impersonated tokens |
| `--token-review-audience` | `WORKFLOWS_AUTH_BROKER_TOKEN_REVIEW_AUDIENCE` | `workflows-auth-broker` | Audience required of pod service account tokens |

A `.env` file in the working directory is also read. Set `LOG_LEVEL` to control log verbosity (e.g. `debug`, `info`, `auth_broker=trace`).

In the Helm chart (`charts/auth-broker`), the client ID and secret come from the `workflows-tokens-client` secret (keys `client-id` and `client-secret`).

## Building

```bash
cargo build --release
```

## Running

```bash
cargo run -- serve \
  --oidc-provider-url https://identity-test.diamond.ac.uk/realms/dls \
  --port 8080 \
  --client-id workflows-tokens-client \
  --client-secret <secret>
```

## Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/healthz` | Liveness probe (returns 200) |
| `*` | `/*` | Envoy ext_authz handler |

## Testing

```bash
cargo test
```

The test suite includes:
- **Unit tests** with a mock K8s API and a fake Keycloak token endpoint.
- **Integration test** using a real k3s cluster in Docker (`testcontainers`) to validate
  end-to-end TokenReview, pod lookup and impersonation.
