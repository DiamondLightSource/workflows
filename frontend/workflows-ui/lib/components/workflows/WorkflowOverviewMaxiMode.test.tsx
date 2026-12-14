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

const workflowDataPending: WorkflowOverviewDetails = {
  name: "finished-workflow",
  creator: "wvq67617",
  status: WorkflowStatusKind.Pending,
};

vi.mock("../common/StatusBadge.tsx", { spy: true });
vi.mock(import("react"), async () => {
  const actual = await vi.importActual("react");
  const currentObject = {
    offsetWidth: 800,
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
  expect(
    screen.getByText(workflowDataFinished.creator, { exact: false }),
  ).toBeDefined();
  expect(StatusBadge).toHaveBeenCalledWith(
    { status: workflowDataFinished.status },
    {},
  );
  const datetimeString = workflowDataFinished.startTime?.toLocaleString([], {
    dateStyle: "short",
    timeStyle: "short",
  });
  if (datetimeString === undefined) {
    throw Error("datetimeString should be defined");
  }
  expect(screen.getByText(datetimeString, { exact: false })).toBeDefined();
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

it("shows pending when workflow is pending", () => {
  render(<WorkflowOverview {...workflowDataPending} />);

  expect(screen.getByText("Not started")).toBeDefined();
});
