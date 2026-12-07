import { Box, Typography, useTheme } from "@mui/material";
import { useState } from "react";
import { TemplateList, WorkflowTemplateDetails } from "workflows-apollo";

export default function TemplateRoute() {
  const theme = useTheme();

  const [selectedTemplateName, setSelectedTemplateName] = useState<
    string | null
  >(null);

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
        <TemplateList
          selectedName={selectedTemplateName}
          setSelectedName={setSelectedTemplateName}
          showFilter
          showSearch
        />
      </Box>
      <Box display="flex" width="100%">
        {selectedTemplateName ? (
          <WorkflowTemplateDetails templateName={selectedTemplateName} />
        ) : (
          <Typography
            color={theme.vars?.palette.text.placeholder}
            width="100%"
            textAlign="center"
            marginTop={theme.spacing(15)}
            variant="h1"
          >
            No Template Selected
          </Typography>
        )}
      </Box>
    </Box>
  );
}
