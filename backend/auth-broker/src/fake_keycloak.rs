use std::collections::HashMap;
use std::sync::{Arc, Mutex};

use auth_core::base64::{Engine, engine::general_purpose::URL_SAFE_NO_PAD};
use auth_core::oauth2::ClientSecret;
use axum::{
    Form, Json, Router,
    extract::State,
    http::{HeaderMap, StatusCode, header},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use serde_json::{Value, json};

use crate::impersonation::ImpersonationClient;

#[derive(Clone)]
pub enum FakeResponse {
    Token {
        fedid_claim: Option<String>,
        expires_in: Option<u64>,
    },
    Impersonated {
        expires_in: u64,
    },
    Error,
}

#[derive(Clone, Debug)]
pub struct TokenRequest {
    pub form: HashMap<String, String>,
    pub authorization: Option<String>,
}

#[derive(Clone)]
struct FakeState {
    issuer: String,
    response: FakeResponse,
    requests: Arc<Mutex<Vec<TokenRequest>>>,
}

pub struct FakeKeycloak {
    pub issuer: String,
    requests: Arc<Mutex<Vec<TokenRequest>>>,
}

impl FakeKeycloak {
    pub async fn start(response: FakeResponse) -> Self {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let issuer = format!("http://{}/realms/dls", listener.local_addr().unwrap());
        let requests = Arc::new(Mutex::new(Vec::new()));
        let state = FakeState {
            issuer: issuer.clone(),
            response,
            requests: requests.clone(),
        };
        let router = Router::new()
            .route(
                "/realms/dls/.well-known/openid-configuration",
                get(discovery),
            )
            .route("/realms/dls/protocol/openid-connect/certs", get(jwks))
            .route("/realms/dls/protocol/openid-connect/token", post(token))
            .with_state(state);
        tokio::spawn(async move { axum::serve(listener, router).await.unwrap() });
        Self { issuer, requests }
    }

    pub fn requests(&self) -> Vec<TokenRequest> {
        self.requests.lock().unwrap().clone()
    }

    pub async fn impersonation_client(&self) -> ImpersonationClient {
        ImpersonationClient::new(
            &self.issuer,
            "workflows-tokens-client",
            ClientSecret::new("tokens-secret".to_owned()),
            "posix-uid",
        )
        .await
        .unwrap()
    }
}

pub fn unsigned_jwt(claims: &Value) -> String {
    let encode = |value: &Value| URL_SAFE_NO_PAD.encode(value.to_string());
    format!(
        "{}.{}.signature",
        encode(&json!({"alg": "RS256", "typ": "JWT"})),
        encode(claims)
    )
}

async fn discovery(State(state): State<FakeState>) -> Json<Value> {
    Json(json!({
        "issuer": state.issuer,
        "authorization_endpoint": format!("{}/protocol/openid-connect/auth", state.issuer),
        "token_endpoint": format!("{}/protocol/openid-connect/token", state.issuer),
        "jwks_uri": format!("{}/protocol/openid-connect/certs", state.issuer),
        "response_types_supported": ["code"],
        "subject_types_supported": ["public"],
        "id_token_signing_alg_values_supported": ["RS256"],
    }))
}

async fn jwks() -> Json<Value> {
    Json(json!({"keys": []}))
}

async fn token(
    State(state): State<FakeState>,
    headers: HeaderMap,
    Form(form): Form<HashMap<String, String>>,
) -> Response {
    let requested_fedid = form.get("impersonate-fedid").cloned();
    state.requests.lock().unwrap().push(TokenRequest {
        form,
        authorization: headers
            .get(header::AUTHORIZATION)
            .and_then(|value| value.to_str().ok())
            .map(str::to_owned),
    });
    match state.response {
        FakeResponse::Token {
            fedid_claim,
            expires_in,
        } => token_response(fedid_claim, expires_in),
        FakeResponse::Impersonated { expires_in } => {
            token_response(requested_fedid, Some(expires_in))
        }
        FakeResponse::Error => (
            StatusCode::BAD_REQUEST,
            Json(json!({"error": "invalid_request"})),
        )
            .into_response(),
    }
}

fn token_response(fedid_claim: Option<String>, expires_in: Option<u64>) -> Response {
    let mut claims = json!({"sub": "service-account-workflows-tokens-client"});
    if let Some(fedid) = fedid_claim {
        claims["fedid"] = json!(fedid);
    }
    let mut body = json!({
        "access_token": unsigned_jwt(&claims),
        "token_type": "Bearer",
    });
    if let Some(expires_in) = expires_in {
        body["expires_in"] = json!(expires_in);
    }
    Json(body).into_response()
}
