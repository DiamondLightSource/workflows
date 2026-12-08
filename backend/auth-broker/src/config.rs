use std::convert::Infallible;

use auth_core::oauth2::ClientSecret;
use clap::Args;

#[derive(Debug, Clone, Args)]
pub struct AuthBrokerConfig {
    #[arg(long, env = "WORKFLOWS_AUTH_BROKER_OIDC_PROVIDER_URL")]
    pub oidc_provider_url: String,
    #[arg(long, env = "WORKFLOWS_AUTH_BROKER_PORT")]
    pub port: u16,
    #[arg(long, env = "WORKFLOWS_AUTH_BROKER_CLIENT_ID")]
    pub client_id: String,
    #[arg(
        long,
        env = "WORKFLOWS_AUTH_BROKER_CLIENT_SECRET",
        hide_env_values = true,
        value_parser = parse_secret
    )]
    pub client_secret: ClientSecret,
    #[arg(long, env = "WORKFLOWS_AUTH_BROKER_SCOPE", default_value = "posix-uid")]
    pub scope: String,
    #[arg(
        long,
        env = "WORKFLOWS_AUTH_BROKER_TOKEN_REVIEW_AUDIENCE",
        default_value = "workflows-auth-broker"
    )]
    pub token_review_audience: String,
}

fn parse_secret(value: &str) -> Result<ClientSecret, Infallible> {
    Ok(ClientSecret::new(value.to_owned()))
}

#[cfg(test)]
mod tests {
    use clap::Parser;

    use super::*;

    #[derive(Parser)]
    struct TestCli {
        #[command(flatten)]
        config: AuthBrokerConfig,
    }

    fn parse_required_args_only() -> AuthBrokerConfig {
        TestCli::try_parse_from([
            "auth-broker",
            "--oidc-provider-url",
            "https://identity-test.example.com/realms/dls",
            "--port",
            "8080",
            "--client-id",
            "workflows-tokens-client",
            "--client-secret",
            "tokens-secret",
        ])
        .unwrap()
        .config
    }

    #[test]
    fn config_debug_output_redacts_client_secret() {
        let debug = format!("{:?}", parse_required_args_only());
        assert!(!debug.contains("tokens-secret"), "{debug}");
    }

    #[test]
    fn config_scope_defaults_to_posix_uid() {
        assert_eq!(parse_required_args_only().scope, "posix-uid");
    }

    #[test]
    fn config_token_review_audience_defaults_to_workflows_auth_broker() {
        assert_eq!(
            parse_required_args_only().token_review_audience,
            "workflows-auth-broker"
        );
    }
}
