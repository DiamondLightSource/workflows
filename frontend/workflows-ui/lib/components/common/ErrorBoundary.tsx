import { Alert, AlertTitle } from "@mui/material";
import React, { Component, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error) => ReactNode;
  retryState?: boolean;
  setRetryState?: (retryState: boolean) => void;
}

interface ErrorBoundaryState {
  error: Error | undefined;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { error: undefined };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("Caught an error: ", error, info);
  }

  componentDidUpdate() {
    if (this.props.retryState && this.props.setRetryState) {
      this.props.setRetryState(false);
      this.setState({ error: undefined });
    }
  }

  render(): ReactNode {
    const { fallback, children } = this.props;
    const { error } = this.state;

    return error ? (
      fallback ? (
        fallback(error)
      ) : (
        <Alert severity="error">
          <AlertTitle>An error occurred:</AlertTitle>
          {error.message}
        </Alert>
      )
    ) : (
      children
    );
  }
}

export default ErrorBoundary;
