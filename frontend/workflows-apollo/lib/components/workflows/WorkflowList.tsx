import { useQuery } from "@apollo/client/react";
import {
  WorkflowList as BaseWorkflowList,
  WorkflowStatusKind,
} from "workflows-ui";
import { workflowListQuery } from "../../apollo/queries/WorkflowList";
import { Progress, Visit } from "@diamondlightsource/sci-react-ui";
import { Box, useTheme } from "@mui/system";
import { Alert, AlertTitle } from "@mui/material";
import { SelectedState, CheckedState } from "workflows-ui";

function statusFromGraphValue(
  graphValue: string | undefined,
): WorkflowStatusKind {
  switch (graphValue) {
    case "WorkflowErroredStatus": {
      return WorkflowStatusKind.Error;
    }
    case "WorkflowFailedStatus": {
      return WorkflowStatusKind.Failed;
    }
    case "WorkflowPendingStatus": {
      return WorkflowStatusKind.Pending;
    }
    case "WorkflowRunningStatus": {
      return WorkflowStatusKind.Running;
    }
    case "WorkflowSucceededStatus": {
      return WorkflowStatusKind.Succeeded;
    }
  }
  return WorkflowStatusKind.Unknown;
}

interface WorkflowListProps {
  selectedState?: SelectedState;
  checkedState?: CheckedState;
  visit: Visit;
}

export default function WorkflowList({
  selectedState: selectedState,
  checkedState: checkedState,
  visit,
}: WorkflowListProps) {
  const theme = useTheme();

  const { loading, error, data } = useQuery(workflowListQuery, {
    variables: { visit: visit },
  });

  if (loading) {
    return (
      <Box margin="auto" marginTop={theme.spacing(3)}>
        <Progress size="large" />
      </Box>
    );
  }

  if (error || data === undefined) {
    return (
      <Box margin={theme.spacing(1)}>
        <Alert severity="error">
          <AlertTitle>
            Error: {error ? error.name : "No data recieved"}
          </AlertTitle>
          {error ? error.message : "Template query didnt return any data"}
        </Alert>
      </Box>
    );
  }

  const cardProps = data.workflows.nodes.map((graphWorkflow) => {
    const startTime =
      graphWorkflow.status &&
      graphWorkflow.status.__typename !== "WorkflowPendingStatus"
        ? new Date(graphWorkflow.status.startTime as string)
        : undefined;

    return {
      name: graphWorkflow.name,
      creator: graphWorkflow.creator.creatorId,
      status: statusFromGraphValue(graphWorkflow.status?.__typename),
      startTime: startTime,
    };
  });

  return (
    <BaseWorkflowList
      cardPropsList={cardProps}
      selectedState={selectedState}
      checkedState={checkedState}
    />
  );
}
