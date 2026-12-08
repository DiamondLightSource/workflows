import { Typography } from "@mui/material";
import { WorkflowTemplatesList } from "workflows-apollo";

export function WorkflowTemplatesPage() {
  return (
    <>
      <Typography variant="h5">Templates page loaded</Typography>
      <WorkflowTemplatesList />
    </>
  );
}
