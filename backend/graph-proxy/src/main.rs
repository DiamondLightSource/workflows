#![forbid(unsafe_code)]
#![doc = include_str!("../README.md")]
#![warn(missing_docs)]
#![warn(clippy::missing_docs_in_private_items)]

/// GraphQL resolvers
mod graphql;
/// S3 client
mod s3client;
/// SessionSpace preparation gate for workflow submission
mod sessionspaces;

/// Graph-proxy-specific metrics
mod metrics;

use crate::{
    graphql::subscription_integration::GraphQLSubscription,
    metrics::{Metrics, MetricsState},
};
use async_graphql::{http::GraphiQLSource, SDLExportOptions};
use auth_core::validate_token::TokenValidator;
use axum::{
    http::Uri,
    response::Html,
    routing::{get, get_service},
    Router,
};
use clap::{ArgAction, Parser};
use graphql::{graphql_handler, root_schema_builder, RootSchema};
use regex::Regex;
use reqwest::Method;
use s3client::{Client, S3Bucket, S3ClientArgs};
use std::{
    fs::File,
    io::Write,
    net::{IpAddr, Ipv4Addr, SocketAddr},
    path::PathBuf,
    sync::Arc,
};
use telemetry::{setup_telemetry, TelemetryConfig};
use tokio::net::TcpListener;
use tower_http::cors::{AllowOrigin, CorsLayer};
use tracing::{info, instrument, Level};

use url::Url;

/// A proxy providing Argo Workflows data
#[derive(Debug, Parser)]
#[allow(clippy::large_enum_variant)]
enum Cli {
    /// Starts a webserver serving the GraphQL API
    Serve(ServeArgs),
    /// Produces the GraphQL schema
    Schema(SchemaArgs),
}

/// Arguments for serving the GraphQL API
#[derive(Debug, Parser)]
struct ServeArgs {
    /// The base URL of the Argo Server from which data is to be retrieved
    #[arg(long, env = "ARGO_SERVER_URL")]
    argo_server_url: Url,
    /// The base URL of the SessionSpaces API
    #[arg(long, env = "SESSIONSPACES_API_URL")]
    sessionspaces_api_url: Url,
    /// The URL of the kubernetes API hosting the workflows
    #[arg(long, env = "KUBERNETES_API_URL")]
    kubernetes_api_url: Uri,
    /// The host IP to bind the service to
    #[arg(long, env="HOST", default_value_t=IpAddr::V4(Ipv4Addr::UNSPECIFIED))]
    host: IpAddr,
    /// The port to bind this service to
    #[arg(long, env = "PORT", default_value_t = 80)]
    port: u16,
    /// The endpoint at which the GraphQL API should be served
    #[arg(long, env = "PREFIX_PATH", default_value = "/")]
    prefix_path: String,
    /// Args to setup telemetry
    #[command(flatten)]
    telemetry_config: TelemetryConfig,
    /// Regexes of Cross Origin Resource Sharing (CORS) Origins to allow
    #[arg(long, env="CORS_ALLOW", value_delimiter=' ', num_args=1..)]
    cors_allow: Option<Vec<Regex>>,
    /// The S3 bucket in which artifacts are to be stored in.
    #[arg(long, env)]
    s3_bucket: S3Bucket,
    /// Configuration argument of the S3 client.
    #[command(flatten)]
    s3_client: S3ClientArgs,
    /// The URL of the OIDC issuer (usually Keycloak)
    #[arg(
        long,
        env = "OIDC_ISSUER_URL",
        default_value = "https://identity.diamond.ac.uk/realms/dls"
    )]
    oidc_issuer_url: Uri,
    /// Client ID used to connect to OIDC issuer (only required for token introspection)
    #[arg(long, env = "OIDC_CLIENT_ID", default_value = "")]
    oidc_client_id: String,
    /// Client secret user to connect to OIDC issuer (only required for token introspection)
    #[arg(long, env = "OIDC_CLIENT_SECRET", default_value = "")]
    oidc_client_secret: Option<String>,
    /// Accepted audiences
    #[arg(long, env = "OIDC_AUDIENCES", value_delimiter = ',', default_value = "workflows-cluster,graph", num_args = 1..)]
    oidc_audiences: Vec<String>,
}

/// Arguments for producing the GraphQL schema
#[derive(Debug, Parser)]
struct SchemaArgs {
    /// The file to write the schema to, if not set the schema will be printed to stdout
    #[arg(short, long)]
    path: Option<PathBuf>,
    /// Export the schema as a subgraph, rather than plain SDL
    #[arg(long, action = ArgAction::Set, default_value_t = false)]
    federation: bool,
}

/// The URL of an Argo Server
#[derive(Debug, Clone, derive_more::Deref)]
pub struct ArgoServerUrl(Url);

/// The URL of the SessionSpaces preparation API
#[derive(Debug, Clone, derive_more::Deref)]
pub struct SessionSpacesApiUrl(Url);

/// The URL of the kubernetes API
#[derive(Debug, Clone, derive_more::Deref)]
pub struct KubernetesApiUrl(Uri);

#[tokio::main]
async fn main() {
    dotenvy::dotenv().ok();
    let args = Cli::parse();
    rustls::crypto::ring::default_provider()
        .install_default()
        .expect("Failed to install rust TLS cryptography");

    match args {
        Cli::Serve(args) => {
            let otlp_guard = setup_telemetry(args.telemetry_config.clone()).unwrap();

            // TODO: This unwrap isn't ideal, but the telemetry lib is configured in such a way that
            // it's necessary. probably needs a tweak on the telemetry lib.
            let metrics = otlp_guard.meter_provider.as_ref().unwrap();
            let metrics_state = Arc::new(Metrics::new(metrics));
            info!(?args, "Starting GraphQL Server");
            let s3_client = Client::from(args.s3_client);
            let schema = root_schema_builder()
                .data(ArgoServerUrl(args.argo_server_url))
                .data(SessionSpacesApiUrl(args.sessionspaces_api_url))
                .data(KubernetesApiUrl(args.kubernetes_api_url))
                .data(s3_client)
                .data(args.s3_bucket)
                .data(metrics_state.clone())
                .finish();
            let token_validator = TokenValidator::new(
                &args.oidc_issuer_url,
                args.oidc_client_id,
                args.oidc_client_secret,
                args.oidc_audiences,
            )
            .await
            .expect("Failed to build OIDC token validator, Is Keycloak down?");
            let router = setup_router(
                schema,
                &args.prefix_path,
                args.cors_allow,
                metrics_state,
                token_validator,
            )
            .await
            .unwrap();
            serve(router, args.host, args.port).await.unwrap();
        }
        Cli::Schema(args) => {
            setup_telemetry(TelemetryConfig {
                metrics_endpoint: None,
                tracing_endpoint: None,
                telemetry_level: Level::INFO,
            })
            .unwrap();
            info!(?args, "Generating GraphQL schema");
            let schema = root_schema_builder()
                .enable_subscription_in_federation()
                .finish();
            let export_options = if args.federation {
                SDLExportOptions::new().federation()
            } else {
                SDLExportOptions::new()
            };
            let schema_string = schema.sdl_with_options(export_options);
            if let Some(path) = args.path {
                let mut file = File::create(&path).unwrap();
                file.write_all(schema_string.as_bytes()).unwrap();
                info!("Schema written to {:#?}", path);
            } else {
                println!("{schema_string}");
            }
        }
    }
}

/// Creates an [`axum::Router`] serving GraphiQL and sychronous GraphQL
#[instrument(name = "graph_proxy_router_setup", skip(schema))]
async fn setup_router(
    schema: RootSchema,
    prefix_path: &str,
    cors_allow: Option<Vec<Regex>>,
    metrics_state: MetricsState,
    token_validator: TokenValidator,
) -> anyhow::Result<Router> {
    info!("Setting up the router");
    let cors_origin = if let Some(cors_allow) = cors_allow {
        info!("Allowing CORS Origin(s) matching: {:?}", cors_allow);
        AllowOrigin::predicate(move |origin, _| {
            origin.to_str().is_ok_and(|origin| {
                cors_allow
                    .iter()
                    .any(|cors_allow| cors_allow.is_match(origin))
            })
        })
    } else {
        info!("CORS rules disabled. Allowing default origin.");
        AllowOrigin::default()
    };

    let socket_path = append_to_path(prefix_path, "/ws");
    Ok(Router::new()
        .route(
            prefix_path,
            get(Html(
                GraphiQLSource::build()
                    .endpoint(prefix_path)
                    .subscription_endpoint(&socket_path)
                    .finish(),
            ))
            .post(graphql_handler)
            .with_state(RouterState {
                schema: schema.clone(),
                metrics_state: metrics_state.clone(),
                token_validator: token_validator.clone(),
            }),
        )
        .route_service(
            &socket_path,
            get_service(GraphQLSubscription::new(
                schema.clone(),
                metrics_state.clone(),
                Arc::new(token_validator),
            )),
        )
        .with_state(schema.clone())
        .layer(
            CorsLayer::new()
                .allow_methods([Method::GET, Method::POST])
                .allow_headers([
                    axum::http::header::AUTHORIZATION,
                    axum::http::header::CONTENT_TYPE,
                ])
                .allow_origin(cors_origin),
        ))
}

/// Append the websocket path to the graph prefix
fn append_to_path(base: &str, extension: &str) -> String {
    let clean_base = base.trim_matches('/');
    let clean_extension = extension.trim_matches('/');
    if clean_base.is_empty() {
        return format!("/{clean_extension}");
    }
    format!("/{clean_base}/{clean_extension}")
}

/// Serves the endpoints on the specified host and port forever
async fn serve(router: Router, host: IpAddr, port: u16) -> std::io::Result<()> {
    let socket_addr = SocketAddr::new(host, port);
    let listener = TcpListener::bind(socket_addr).await?;
    info!("Server is running at http://{}", socket_addr);
    axum::serve(listener, router.into_make_service()).await?;
    Ok(())
}

#[derive(Clone)]
/// Wrapper for state passed to router
struct RouterState {
    /// GraphQL service schema
    schema: RootSchema,
    /// Arc of metric counters/histograms
    metrics_state: MetricsState,
    /// Validate bearer tokens
    token_validator: TokenValidator,
}
