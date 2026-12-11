import { useMutation, useQuery } from "@apollo/client/react";
import { Progress, Visit } from "@diamondlightsource/sci-react-ui";
import { WorkflowTemplateDetails as WorkflowTemplateDetailsBase } from "workflows-ui";
import { Paper, Typography } from "@mui/material";
import { workflowTemplateQuery } from "../../apollo/queries/workflowTemplate";
import { submitWorkflowTemplateMutation } from "../../apollo/mutations/submitWorkflowTemplate";
import { WorkflowSubmissionDetails } from "workflows-ui";
import { Box } from "@mui/system";

interface WorkflowTemplateDetailsApolloProps {
  templateName: string;
}

export function WorkflowTemplateDetails({
  templateName,
}: WorkflowTemplateDetailsApolloProps) {
  const { loading, error, data } = useQuery(workflowTemplateQuery, {
    variables: { name: templateName },
  });
  const [submitWorkflowTemplate] = useMutation(submitWorkflowTemplateMutation);

  async function onSubmit(
    name: string,
    session: Visit,
    parameters: object,
  ): Promise<WorkflowSubmissionDetails> {
    const { data, error } = await submitWorkflowTemplate({
      variables: { name, visit: session, parameters },
    });
    if (error) {
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw error;
    }
    if (!data) {
      throw new Error("Could not find submitted workflow");
    }
    return {
      workflowName: data.submitWorkflowTemplate.name,
      workflowId: data.submitWorkflowTemplate.id,
    };
  }

  return loading ? (
    <Paper sx={{ height: "100%", width: "100%", display: "flex" }}>
      <Box margin="auto" minWidth="0">
        <Progress size="large" />
      </Box>
    </Paper>
  ) : error ? (
    <Typography>Error! {error.message}</Typography>
  ) : !data?.workflowTemplate ? (
    <Typography>No template data found</Typography>
  ) : (
    <WorkflowTemplateDetailsBase
      template={data.workflowTemplate}
      onSubmit={onSubmit}
    />
  );
}
