import { Typography } from "@mui/material";
import { Workflow, WorkflowStatusBool } from "../../types";
import { kebabToTitle } from "../../utils";
import { Box, Stack } from "@mui/system";
import { Info } from "lucide-react";

interface WorkflowDetailsProps {
  workflow: Workflow;
}

const WorkflowDetails = ({ workflow }: WorkflowDetailsProps) => {
  return (
    <Stack>
      <Stack direction="row">
        <Typography variant="h4">{workflow.name}</Typography>
      </Stack>
      <Stack direction="row">
        <Info />
        <Typography variant="mono2">{workflow.id}</Typography>
      </Stack>
    </Stack>
  );
};
