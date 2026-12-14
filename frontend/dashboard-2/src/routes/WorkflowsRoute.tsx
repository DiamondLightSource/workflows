import { Box, Typography, useTheme } from "@mui/material";
import { useState } from "react";
import { WorkflowList } from "workflows-apollo";

export default function WorkflowsRoute() {
  const theme = useTheme();

  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [checkedWorkflows, setCheckedWorkflows] = useState<string[]>([]);

  const onDoubleClick = () => {
    console.log("double clicked");
  };

  return (
    <Box sx={{ display: "flex", minHeight: 0, height: "100%" }}>
      <Box
        paddingTop={theme.spacing(3)}
        flexShrink="0"
        sx={{
          display: "flex",
          flexDirection: "column",
          width: "25vw",
          minHeight: 0,
          bgcolor: theme.vars?.palette.background.paper,
        }}
      >
        <WorkflowList
          visit={{
            proposalCode: "ks",
            proposalNumber: 10000,
            number: 1,
          }}
          selectedState={{
            selectedName,
            setSelectedName,
            onDoubleClick,
          }}
          checkedState={{
            checkedWorkflows,
            setCheckedWorkflows,
          }}
        />
      </Box>
      <Box display="flex" width="100%">
        {selectedName ? (
          <Typography>{selectedName} is currently selected </Typography>
        ) : (
          <Typography>No workflow is selected</Typography>
        )}
      </Box>
    </Box>
  );
}
