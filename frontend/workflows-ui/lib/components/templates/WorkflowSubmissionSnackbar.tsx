import { Alert, AlertTitle, Link, Snackbar } from "@mui/material";
import { WorkflowSubmissionDetails } from "./WorkflowSubmissionForm";

/* NOTE:
    It is important to have open and submissionResult as 2 separate variables
    It might seem like we could allow submissionResult to be undefined
    and use that to check whether the snackbar is open
    However, there is a period where the snackbar is closing where open is false but
    submissionResult must still be defined. Otherwise the snackbar data would be removed
*/
interface WorkflowSubmissionSnackbarProps {
  open: boolean;
  submissionResult: WorkflowSubmissionDetails | Error;
  setSnackbarOpen: (open: boolean) => void;
}

export default function WorkflowSubmissionSnackbar({
  open,
  submissionResult,
  setSnackbarOpen,
}: WorkflowSubmissionSnackbarProps) {
  function handleSnackbarClose() {
    setSnackbarOpen(false);
  }

  return (
    <Snackbar
      open={open}
      autoHideDuration={10000}
      onClose={handleSnackbarClose}
      key={"right"}
      slotProps={{ clickAwayListener: () => ({ mouseEvent: false }) }}
    >
      <Alert
        onClose={handleSnackbarClose}
        sx={{ width: "100%" }}
        severity={submissionResult instanceof Error ? "error" : "success"}
      >
        {submissionResult instanceof Error ? (
          <AlertTitle>
            Error on workflow submission: {submissionResult.name}
          </AlertTitle>
        ) : (
          <AlertTitle>
            Workflow submitted successfully: {submissionResult.workflowName}
          </AlertTitle>
        )}
        {submissionResult instanceof Error ? (
          submissionResult.message
        ) : (
          <Link href={`/workflows/${submissionResult.workflowId}`}>
            Go to workflow
          </Link>
        )}
      </Alert>
    </Snackbar>
  );
}
