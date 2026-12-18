import type React from "react";
import type { RefObject } from "react";
import { Info } from "lucide-react";
import TemplateOverviewButton from "./TemplateOverviewButton";
import TemplateOverviewCard from "./TemplateOverviewCard";
import { TemplateOverviewCommonProps } from "./TemplateOverviewCommon";
import { Box, Typography, useTheme } from "@mui/material";
import { Stack } from "@mui/system";

interface TemplateListProps {
  cardPropsList: TemplateOverviewCommonProps[];
  selectedName: string | null;
  setSelectedName: (name: string) => void;
  disableClick?: boolean;
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
  footer?: React.ReactNode;
}

export default function TemplateList({
  cardPropsList,
  selectedName,
  setSelectedName,
  disableClick = false,
  scrollContainerRef,
  footer,
}: TemplateListProps) {
  const theme = useTheme();

  return (
    <Box height="100%" width="100%" overflow="scroll" ref={scrollContainerRef}>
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
              No Templates Found
            </Typography>
          </Stack>
        ) : (
          cardPropsList.map((props, index) =>
            disableClick ? (
              <TemplateOverviewCard key={index} {...props} />
            ) : (
              <TemplateOverviewButton
                key={index}
                cardProps={props}
                selected={props.name === selectedName}
                onSelect={() => {
                  setSelectedName(props.name);
                }}
              />
            ),
          )
        )}
      </Stack>
      {footer}
    </Box>
  );
}
