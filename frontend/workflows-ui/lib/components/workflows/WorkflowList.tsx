import { Info } from "lucide-react";
import WorkflowOverview from "./WorkflowOverview";
import { WorkflowOverviewDetails } from "./WorkflowOverview";
import { Box, Typography, useTheme } from "@mui/material";
import { Stack } from "@mui/system";

export interface SelectedState {
  selectedName: string | null;
  setSelectedName: (name: string) => void;
  onDoubleClick: (name: string) => void;
}

export interface CheckedState {
  checkedWorkflows: string[];
  setCheckedWorkflows: (names: string[]) => void;
}

interface WorkflowListProps {
  cardPropsList: WorkflowOverviewDetails[];
  selectedState?: SelectedState;
  checkedState?: CheckedState;
}

export default function TemplateList({
  cardPropsList,
  selectedState,
  checkedState,
}: WorkflowListProps) {
  const theme = useTheme();

  return (
    <Box height="100%" width="100%" overflow="scroll">
      <Stack sx={{ width: "100%" }}>
        {cardPropsList.length === 0 ? (
          <Stack
            color={theme.vars?.palette.info.main}
            margin={theme.spacing(2)}
            direction="row"
            justifyContent="center"
          >
            <Info size="24px" />
            <Typography
              marginLeft={theme.spacing(1)}
              variant="h5"
              textAlign="center"
            >
              {" "}
              No Workflows Found
            </Typography>
          </Stack>
        ) : (
          cardPropsList.map((props, index) => (
            <WorkflowOverview
              key={index}
              {...props}
              selectionOptions={
                selectedState
                  ? {
                      selected: props.name === selectedState.selectedName,
                      onClick: selectedState.setSelectedName,
                      onDoubleClick: selectedState.onDoubleClick,
                    }
                  : undefined
              }
              checkboxOptions={
                checkedState
                  ? {
                      checked: checkedState.checkedWorkflows.includes(
                        props.name,
                      ),
                      onCheck: (checked) => {
                        if (checked) {
                          checkedState.setCheckedWorkflows(
                            checkedState.checkedWorkflows.concat([props.name]),
                          );
                        } else {
                          checkedState.setCheckedWorkflows(
                            checkedState.checkedWorkflows.filter(
                              (itemName) => itemName !== props.name,
                            ),
                          );
                        }
                      },
                    }
                  : undefined
              }
            />
          ))
        )}
      </Stack>
    </Box>
  );
}
