import {
  ButtonBase,
  Card,
  Checkbox,
  Skeleton,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import { WorkflowStatusKind } from "../../types";
import StatusBadge from "../common/StatusBadge";
import { Box } from "@mui/system";
import ContractedTypography from "../common/ContractedTypography";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const MINI_MODE_THRESHOLD = 400;

export interface WorkflowOverviewDetails {
  name: string;
  status: WorkflowStatusKind;
  startTime?: Date;
  creator: string;
}

function MiniModeDetails({
  name,
  status,
  startTime: submissionTime,
}: WorkflowOverviewDetails) {
  const theme = useTheme();
  const [now, setNow] = useState<Date | undefined>(undefined);

  useEffect(() => {
    // Need to run this as a callback or the linter gets annoyed
    // Render function would not be "pure" otherwise
    setTimeout(() => {
      setNow(new Date(Date.now()));
    }, 1);
  }, []);
  const submittedToday =
    now !== undefined && submissionTime?.toDateString() === now.toDateString();
  const timeInfo = submissionTime
    ? submittedToday
      ? submissionTime.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : submissionTime.toLocaleDateString()
    : "Not started";

  return (
    <>
      <Stack sx={{ flexBasis: "80%" }}>
        <ContractedTypography> {name} </ContractedTypography>
        <Typography
          marginBottom={theme.spacing(1)}
          variant="mono3"
          color={theme.vars?.palette.text.secondary}
        >
          {timeInfo}
        </Typography>
      </Stack>
      <Box sx={{ flexBasis: "20%" }} paddingLeft={theme.spacing(1)}>
        <StatusBadge status={status} />
      </Box>
    </>
  );
}

function MaxiModeDetails({
  name,
  status,
  startTime: submissionTime,
  creator,
}: WorkflowOverviewDetails) {
  const theme = useTheme();

  const submissionTimeString = submissionTime
    ? submissionTime.toLocaleString([], {
        dateStyle: "short",
        timeStyle: "short",
      })
    : "Not started";

  return (
    <>
      <Box sx={{ flexBasis: "25%" }}>
        <ContractedTypography> {name} </ContractedTypography>
      </Box>
      <Box
        sx={{ flexBasis: "10%" }}
        paddingLeft={theme.spacing(1)}
        paddingRight={theme.spacing(1)}
      >
        <StatusBadge status={status} />
      </Box>
      <Typography sx={{ flexBasis: "25%", minWidth: "150px" }}>
        {" "}
        {submissionTimeString}{" "}
      </Typography>
      <Box sx={{ flexBasis: "40%" }}>
        <ContractedTypography> {creator} </ContractedTypography>
      </Box>
    </>
  );
}

interface CheckboxOptions {
  checked: boolean;
  // checked here is the NEW state after the click
  onCheck: (checked: boolean) => void;
}

interface SelectionOptions {
  selected: boolean;
  // function to run when the component is clicked once
  // NOTE: onClick will be run on the first click of a double click
  onClick?: (name: string) => void;
  // function to run when the component is clicked twice in quick succession
  onDoubleClick?: (name: string) => void;
}

export interface WorkflowOverviewProps extends WorkflowOverviewDetails {
  // If defined a checkbox will be present
  // onCheck runs if the checkbox is toggled
  checkboxOptions?: CheckboxOptions;
  // Options for clicking anywhere on the details component apart from the checkbox
  // If defined the component is given hover and click effects
  selectionOptions?: SelectionOptions;
}

export default function WorkflowOverview({
  name,
  status,
  startTime,
  creator,
  checkboxOptions,
  selectionOptions,
}: WorkflowOverviewProps) {
  const theme = useTheme();
  const ref = useRef<HTMLDivElement>(null);
  const [miniMode, setMiniMode] = useState<boolean | undefined>(undefined);

  useLayoutEffect(() => {
    if (!ref.current) {
      return;
    }

    function decideMiniMode() {
      if (ref.current && ref.current.offsetWidth <= MINI_MODE_THRESHOLD) {
        setMiniMode(true);
      } else {
        setMiniMode(false);
      }
    }
    decideMiniMode();

    const componentResizeObserver = new ResizeObserver(() => {
      decideMiniMode();
    });

    componentResizeObserver.observe(ref.current);

    return () => {
      componentResizeObserver.disconnect();
    };
  }, [ref, setMiniMode]);

  if (miniMode === undefined) {
    return (
      <>
        <Skeleton ref={ref} />
        <Skeleton />
      </>
    );
  }

  const mainData = (
    <Stack
      color={theme.vars?.palette.text.primary}
      direction="row"
      justifyContent="space-between"
      width="100%"
      alignItems="center"
      padding={theme.spacing(1)}
    >
      {miniMode ? (
        <MiniModeDetails
          name={name}
          status={status}
          startTime={startTime}
          creator={creator}
        />
      ) : (
        <MaxiModeDetails
          name={name}
          status={status}
          startTime={startTime}
          creator={creator}
        />
      )}
    </Stack>
  );

  let component = mainData;

  if (selectionOptions) {
    const buttonClickHandler = (event: React.MouseEvent<HTMLElement>) => {
      const numberOfClicks = event.detail;
      if (numberOfClicks === 1 && selectionOptions.onClick) {
        selectionOptions.onClick(name);
      }
      if (numberOfClicks === 2 && selectionOptions.onDoubleClick) {
        selectionOptions.onDoubleClick(name);
      }
    };

    component = (
      <ButtonBase
        sx={{ flexGrow: 1, width: "100%", padding: "0", textAlign: "left" }}
        onClick={buttonClickHandler}
      >
        {component}
      </ButtonBase>
    );
  }

  if (checkboxOptions) {
    component = (
      <Stack direction="row" justifyContent="space-between">
        <Box
          alignContent="center"
          marginLeft={theme.spacing(1)}
          marginRight={theme.spacing(1)}
        >
          <Checkbox
            checked={checkboxOptions.checked}
            onChange={(_, checked) => {
              checkboxOptions.onCheck(checked);
            }}
          />
        </Box>
        {component}
      </Stack>
    );
  }

  return (
    <Card
      ref={ref}
      elevation={2}
      sx={{
        ...(selectionOptions
          ? {
              transition: "all 0.3s ease",
              bgcolor: selectionOptions.selected
                ? theme.vars?.palette.info.container
                : undefined,
              outline: "2px solid",
              outlineColor: "transparent",
              "&:hover": { outlineColor: theme.vars?.palette.primary.light },
            }
          : {}),
        margin: theme.spacing(1),
      }}
    >
      {component}
    </Card>
  );
}
