import { Chip, ChipProps, Tooltip } from "@mui/material";
import { WorkflowStatus } from "../../types";
import {
  Check,
  CircleQuestionMark,
  ClockFading,
  LoaderCircle,
  TriangleExclamationPoint,
  X,
} from "lucide-react";

interface StatusBadgeProps {
  status: WorkflowStatus;
  text?: boolean;
}

export default function StatusBadge({ status, text }: StatusBadgeProps) {
  let icon;
  let badgeText;
  let colour: "info" | "success" | "warning" | "error";

  switch (status) {
    case "WorkflowPendingStatus":
      badgeText = "Pending";
      colour = "info";
      icon = <ClockFading />;
      break;
    case "WorkflowRunningStatus":
      badgeText = "Running";
      colour = "info";
      icon = <LoaderCircle />;
      break;
    case "WorkflowSucceededStatus":
      badgeText = "Success";
      colour = "success";
      icon = <Check />;
      break;
    case "WorkflowFailedStatus":
      badgeText = "Failed";
      colour = "error";
      icon = <X />;
      break;
    case "WorkflowErroredStatus":
      badgeText = "Error";
      colour = "error";
      icon = <TriangleExclamationPoint />;
      break;
    default:
      badgeText = "Unknown";
      colour = "warning";
      icon = <CircleQuestionMark />;
      break;
  }

  const chipProps: ChipProps = {
    "aria-label": badgeText,
    icon: icon,
    color: colour,
    variant: "outlined",
  };

  return text ? (
    <Chip {...chipProps} label={badgeText} />
  ) : (
    // Fixing chip styling when it only contains an icon:
    // https://github.com/mui/material-ui/issues/43026#issuecomment-2688826230
    // Technically not recommended by MUI
    <Tooltip title={badgeText}>
      <Chip
        {...chipProps}
        sx={{ "& .MuiChip-label:empty": { paddingLeft: 0 } }}
      />
    </Tooltip>
  );
}
