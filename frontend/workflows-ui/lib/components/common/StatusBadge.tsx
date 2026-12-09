import { Chip, ChipProps, Tooltip } from "@mui/material";
import { WorkflowStatusKind } from "../../types";
import {
  Check,
  CircleQuestionMark,
  ClockFading,
  LoaderCircle,
  TriangleExclamationPoint,
  X,
} from "lucide-react";
import { ReactElement } from "react";

interface StatusBadgeProps {
  status: WorkflowStatusKind;
  text?: boolean;
}

const statusConfigMap: {
  [id in WorkflowStatusKind]: {
    label: string;
    icon: ReactElement;
    colour: "info" | "success" | "warning" | "error";
  };
} = {
  [WorkflowStatusKind.Pending]: {
    label: "Pending",
    icon: <ClockFading />,
    colour: "info",
  },
  [WorkflowStatusKind.Running]: {
    label: "Running",
    icon: <LoaderCircle />,
    colour: "success",
  },
  [WorkflowStatusKind.Succeeded]: {
    label: "Success",
    icon: <Check />,
    colour: "success",
  },
  [WorkflowStatusKind.Failed]: {
    label: "Failed",
    icon: <X />,
    colour: "error",
  },
  [WorkflowStatusKind.Error]: {
    label: "Error",
    icon: <TriangleExclamationPoint />,
    colour: "error",
  },
  [WorkflowStatusKind.Unknown]: {
    label: "Unknown",
    icon: <CircleQuestionMark />,
    colour: "warning",
  },
};

export default function StatusBadge({ status, text }: StatusBadgeProps) {
  const statusConfig = statusConfigMap[status];

  const chipProps: ChipProps = {
    "aria-label": statusConfig.label,
    icon: statusConfig.icon,
    color: statusConfig.colour,
    variant: "outlined",
  };

  return text ? (
    <Chip {...chipProps} label={statusConfig.label} />
  ) : (
    // Fixing chip styling when it only contains an icon:
    // https://github.com/mui/material-ui/issues/43026#issuecomment-2688826230
    // Technically not recommended by MUI
    <Tooltip title={statusConfig.label}>
      <Chip
        {...chipProps}
        sx={{ "& .MuiChip-label:empty": { paddingLeft: 0 } }}
      />
    </Tooltip>
  );
}
