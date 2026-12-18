import { render, screen } from "@testing-library/react";
import WorkflowOverview, {
  WorkflowOverviewDetails,
} from "./WorkflowOverview.tsx";
import { WorkflowStatusKind } from "../../types.ts";
import StatusBadge from "../common/StatusBadge.tsx";
import userEvent from "@testing-library/user-event";

const workflowDataFinished: WorkflowOverviewDetails = {
  name: "finished-workflow",
  creator: "wvq67617",
  status: WorkflowStatusKind.Succeeded,
  startTime: new Date(2026, 10, 19, 17, 55),
};

const workflowDataRunnning: WorkflowOverviewDetails = {
  name: "running-workflow",
  creator: "wvq67617",
  status: WorkflowStatusKind.Running,
  startTime: new Date(2026, 11, 11, 10, 32),
};

const workflowDataPending: WorkflowOverviewDetails = {
  name: "pending-workflow",
  creator: "wvq67617",
  status: WorkflowStatusKind.Pending,
};

vi.mock("../common/StatusBadge.tsx", { spy: true });
vi.mock(import("react"), async () => {
  const actual = await vi.importActual("react");
  const currentObject = {
    offsetWidth: 300,
  };
  const obj = {
    current: currentObject,
  };
  Object.defineProperty(obj, "current", {
    set: vi.fn(),
    get: vi.fn().mockReturnValue(currentObject),
  });
  const mock = () => obj;

  return {
    ...actual,
    useRef: mock,
  };
});

it("shows all content", () => {
  render(<WorkflowOverview {...workflowDataFinished} />);

  expect(
    screen.getByText(workflowDataFinished.name, { exact: false }),
  ).toBeDefined();
  expect(StatusBadge).toHaveBeenCalledWith(
    { status: workflowDataFinished.status },
    {},
  );
  expect(screen.queryByTestId("CheckBoxOutlineBlankIcon")).toBeNull();
});

it("has a clickable checkbox", async () => {
  const mock = vi.fn();
  render(
    <WorkflowOverview
      {...workflowDataFinished}
      checkboxOptions={{ checked: false, onCheck: mock }}
    />,
  );

  const checkbox = screen.getByRole("checkbox");

  const user = userEvent.setup();
  await user.click(checkbox);

  expect(mock).toHaveBeenCalledWith(true);
});

it("has a checked checkbox", () => {
  const mock = vi.fn();
  render(
    <WorkflowOverview
      {...workflowDataFinished}
      checkboxOptions={{ checked: true, onCheck: mock }}
    />,
  );

  expect(screen.getByTestId("CheckBoxIcon")).toBeDefined();
});

it("is clickable", async () => {
  const clickMock = vi.fn();
  const doubleClickMock = vi.fn();
  render(
    <WorkflowOverview
      {...workflowDataFinished}
      selectionOptions={{
        selected: false,
        onClick: clickMock,
        onDoubleClick: doubleClickMock,
      }}
    />,
  );

  const buttonCard = screen.getByRole("button");

  const user = userEvent.setup();
  await user.click(buttonCard);

  expect(clickMock).toHaveBeenCalledWith(workflowDataFinished.name);
  expect(doubleClickMock).not.toHaveBeenCalled();

  await user.dblClick(buttonCard);
  expect(doubleClickMock).toHaveBeenCalledWith(workflowDataFinished.name);
});

it("shows date when not today", () => {
  vi.setSystemTime(new Date(2026, 12, 11, 12, 2));
  render(<WorkflowOverview {...workflowDataFinished} />);

  const startTimeString = workflowDataFinished.startTime
    ?.toLocaleTimeString()
    .slice(0, -3);
  const startDateString = workflowDataFinished.startTime?.toLocaleDateString();
  if (startTimeString === undefined) {
    throw Error("startTimeString should be defined");
  }
  expect(screen.queryByText(startTimeString, { exact: false })).toBeNull();
  if (startDateString === undefined) {
    throw Error("startDateString should be defined");
  }
  expect(screen.getByText(startDateString, { exact: false })).toBeDefined();
});

it("shows time when today", () => {
  vi.setSystemTime(new Date(2026, 11, 11, 12, 2));
  render(<WorkflowOverview {...workflowDataRunnning} />);

  const startTimeString = workflowDataRunnning.startTime?.toLocaleTimeString(
    [],
    { hour: "2-digit", minute: "2-digit" },
  );
  const startDateString = workflowDataRunnning.startTime?.toLocaleDateString();
  if (startTimeString === undefined) {
    throw Error("startTimeString should be defined");
  }
  expect(screen.getByText(startTimeString, { exact: false })).toBeDefined();
  if (startDateString === undefined) {
    throw Error("startDateString should be defined");
  }
  expect(screen.queryByText(startDateString, { exact: false })).toBeNull();
});

it("shows pending when workflow is pending", () => {
  render(<WorkflowOverview {...workflowDataPending} />);

  expect(screen.getByText("Not started")).toBeDefined();
});
