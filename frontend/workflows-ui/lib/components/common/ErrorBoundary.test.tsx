import ErrorBoundary from "./ErrorBoundary";
import { fireEvent, render, screen } from "@testing-library/react";
import { Button, Stack } from "@mui/material";
import { useState } from "react";

const errorMessage = "error message";
function ErrorComponent(): React.JSX.Element {
  throw new Error(errorMessage);
}

function ButtonThatErrors() {
  const [triggerError, setTriggerError] = useState(false);

  if (triggerError) {
    throw new Error("Button Error");
  }

  return (
    <Button
      onClick={() => {
        setTriggerError(true);
      }}
    >
      Click to error
    </Button>
  );
}

function BoundaryWithRetryExample() {
  const [retryState, setRetryState] = useState(false);

  return (
    <Stack>
      <ErrorBoundary retryState={retryState} setRetryState={setRetryState}>
        <ButtonThatErrors />
      </ErrorBoundary>
      <Button
        onClick={() => {
          setRetryState(true);
        }}
      >
        Refresh
      </Button>
    </Stack>
  );
}

it("Shows children when they dont error", () => {
  const childrenText = "Children text";

  render(<ErrorBoundary>{childrenText}</ErrorBoundary>);

  expect(screen.getByText(childrenText)).toBeDefined();
});

it("Shows fallback on error", () => {
  render(
    <ErrorBoundary>
      <ErrorComponent />
    </ErrorBoundary>,
  );

  expect(screen.getByRole("alert")).toBeDefined();
  expect(screen.getByText(errorMessage, { exact: false })).toBeDefined();
});

it("Shows custom fallback on error", () => {
  const mock = vi.fn();
  render(
    <ErrorBoundary fallback={mock}>
      <ErrorComponent />
    </ErrorBoundary>,
  );

  expect(mock).toHaveBeenCalledWith(Error(errorMessage));
});

it("Removes fallback when retry state is set", async () => {
  render(<BoundaryWithRetryExample />);

  const errorButton = screen.getByText("Click to error");
  fireEvent.click(errorButton);
  await screen.findByRole("alert");

  const refreshButton = screen.getByText("Refresh");
  fireEvent.click(refreshButton);
  expect(await screen.findByText("Click to error")).toBeDefined();
});
