import { WorkflowStatus } from "../../types";
import { render, screen } from "@testing-library/react";
import StatusBadge from "./StatusBadge";

const statusMapping: {
  status: WorkflowStatus;
  iconClass: string;
  text: string;
}[] = [
  {
    status: "Unknown",
    iconClass: "lucide-circle-question-mark",
    text: "Unknown",
  },
  {
    status: "WorkflowPendingStatus",
    iconClass: "lucide-clock-fading",
    text: "Pending",
  },
  {
    status: "WorkflowRunningStatus",
    iconClass: "lucide-loader-circle",
    text: "Running",
  },
  {
    status: "WorkflowSucceededStatus",
    iconClass: "lucide-check",
    text: "Success",
  },
  { status: "WorkflowFailedStatus", iconClass: "lucide-x", text: "Failed" },
  {
    status: "WorkflowErroredStatus",
    iconClass: "lucide-triangle-exclamation-point",
    text: "Error",
  },
];

it("Shows only icons", () => {
  for (const status of statusMapping) {
    render(<StatusBadge status={status.status} />);

    const icon = screen.getByLabelText(status.text, { exact: false });
    expect(icon).toBeDefined();
    expect(icon.getElementsByClassName(status.iconClass).length).toBe(1);
    expect(screen.queryByText(status.text)).toBeNull();
  }
});

it("Shows both icon and text", () => {
  for (const status of statusMapping) {
    render(<StatusBadge status={status.status} text />);

    const span = screen.getByText(status.text);
    expect(span).toBeDefined();
    expect(
      span.parentElement?.getElementsByClassName(status.iconClass).length,
    ).toBe(1);
  }
});
