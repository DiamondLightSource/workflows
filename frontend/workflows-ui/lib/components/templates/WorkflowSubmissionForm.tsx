import { JsonForms } from "@jsonforms/react";
import { createAjv, JsonSchema, UISchemaElement } from "@jsonforms/core";
import { useState } from "react";
import { JSONObject } from "../../types";
import { rendererSet } from "../../utils/jsonforms/renderers";
import { materialCells } from "@jsonforms/material-renderers";
import { ErrorObject } from "ajv";
import {
  Visit as Session,
  VisitInput as SessionInput,
} from "@diamondlightsource/sci-react-ui";
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Divider,
  Link,
  Snackbar,
  Stack,
  useTheme,
} from "@mui/material";

export interface WorkflowSubmissionDetails {
  workflowName: string;
  workflowId: string;
}

interface WorkflowSubmissionFormProps {
  //** The name of the workflow template */
  name: string;
  //** A JSON Schema describing the arguments of a workflow template */
  args: JsonSchema;
  /** A JSON Forms UI Schema describing how to render the arguments of the Workflow Template */
  uiSchema?: UISchemaElement;
  /** The session to submit the workflow to. If not provided, a session input is displayed */
  session?: Session;
  /** 
   * Function that is executed when the submit button is pressed 
   * This should submit the correct workflow using the arguments it is given
   * OPTIONAL: can return submission details as a promise
   *    If the function does this the user will recieve feedback on the workflow submission
   *    in the form of a snackbar
   *    If the promise rejects the user will also recieve feedback in the form of a snackbar
  */
  onSubmit: (
    name: string,
    session: Session,
    parameters: object,
  ) => Promise<WorkflowSubmissionDetails | undefined>;
}

export function WorkflowSubmissionForm({
  name,
  args,
  uiSchema,
  session,
  onSubmit,
}: WorkflowSubmissionFormProps) {
  const [parameters, setParameters] = useState<object>({});
  const [formErrors, setFormErrors] = useState<ErrorObject[]>([]);
  const [submitSnackbarOpen, setSubmitSnackbarOpen] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<
    Error | WorkflowSubmissionDetails | undefined
  >(undefined);
  const validator = createAjv({ useDefaults: true, coerceTypes: true });
  const theme = useTheme();

  const onClick = (name: string, session: Session, parameters: object) => {
    if (formErrors.length === 0) {
      onSubmit(name, session, parameters)
        .then((submittedWorkflowData) => {
          if(submittedWorkflowData === undefined) { return; }
          setSubmitSnackbarOpen(true);
          setSubmissionResult(submittedWorkflowData);
        })
        .catch((error: unknown) => {
          setSubmitSnackbarOpen(true);
          setSubmissionResult(error as Error);
        });
    }
  };

  function handleSnackbarClose() {
    setSubmitSnackbarOpen(false);
    setSubmissionResult(undefined);
  }

  return (
    <>
      <Stack spacing={theme.spacing(2)}>
        <JsonForms
          schema={args}
          uischema={uiSchema ?? undefined}
          data={parameters}
          renderers={rendererSet}
          cells={materialCells}
          ajv={validator}
          onChange={({ data, errors }) => {
            setParameters(data as JSONObject);
            setFormErrors(errors ? errors : []);
          }}
        />
        <Divider />
        {session ? (
          <Box alignContent={"end"} alignSelf={"end"}>
            <Button
              onClick={() => {
                onClick(name, session, parameters);
              }}
              variant="contained"
              color="primary"
            >
              Submit
            </Button>
          </Box>
        ) : (
          <SessionInput
            onSubmit={(session) => {
              onClick(name, session, parameters);
            }}
          />
        )}
      </Stack>

      {submissionResult && (
        // Why not only open when snackbar when submission result is not undefined??
        // There is a moment when the snackbar is fading out that it is not "open" but still visible
        // Error / workflow details would disapear in this moment
        <Snackbar
          open={submitSnackbarOpen}
          autoHideDuration={10000}
          onClose={handleSnackbarClose}
          key={"right"}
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
      )}
    </>
  );
}
