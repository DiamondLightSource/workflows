import { render, screen } from "@testing-library/react";
import WorkflowList from "./WorkflowList";
import WorkflowOverview from "./WorkflowOverview";
import { WorkflowStatusKind } from "../../types";
import userEvent from "@testing-library/user-event";

vi.mock("./WorkflowOverview", { spy: true });

const workflowData = [
  {
    name: "workflow-1",
    creator: "wvq67617",
    status: WorkflowStatusKind.Pending,
  },
  {
    name: "workflow-2",
    creator: "wvq67617",
    status: WorkflowStatusKind.Running,
    startTime: new Date(2026, 10, 19, 17, 55),
  },
];

beforeEach(() => {
  vi.clearAllMocks();
});

it("shows all info", () => {
  render(<WorkflowList cardPropsList={workflowData} />);

  for (const cardData of workflowData) {
    expect(WorkflowOverview).toHaveBeenCalledWith(
      { ...cardData, selectionOptions: undefined, checkboxOptions: undefined },
      {},
    );
  }
});

it("shows no workflows message", () => {
  render(<WorkflowList cardPropsList={[]} />);

  expect(screen.getByText("No Workflows Found")).toBeDefined();
});

it("Runs functions when clicked", async () => {
  const singleClickMock = vi.fn();
  const doubleClickMock = vi.fn();

  render(
    <WorkflowList
      cardPropsList={workflowData}
      selectedState={{
        selectedName: "workflow-1",
        setSelectedName: singleClickMock,
        onDoubleClick: doubleClickMock,
      }}
    />,
  );

  expect(WorkflowOverview).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "workflow-1",
      selectionOptions: {
        selected: true,
        onClick: expect.anything() as () => void,
        onDoubleClick: expect.anything() as () => void,
      },
    }),
    {},
  );
  expect(WorkflowOverview).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "workflow-2",
      selectionOptions: {
        selected: false,
        onClick: expect.anything() as () => void,
        onDoubleClick: expect.anything() as () => void,
      },
    }),
    {},
  );

  const user = userEvent.setup();
  const workflow2ButtonCard = screen.getByText("workflow-2");
  await user.click(workflow2ButtonCard);

  expect(singleClickMock).toHaveBeenCalledWith("workflow-2");

  vi.clearAllMocks();
  const workflow1ButtonCard = screen.getByText("workflow-1");
  await user.dblClick(workflow1ButtonCard);

  expect(doubleClickMock).toHaveBeenCalledWith("workflow-1");
});

it("Runs function when checked", async () => {
  const mock = vi.fn();

  render(
    <WorkflowList
      cardPropsList={workflowData}
      checkedState={{
        checkedWorkflows: ["workflow-2"],
        setCheckedWorkflows: mock,
      }}
    />,
  );

  expect(WorkflowOverview).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "workflow-1",
      checkboxOptions: {
        checked: false,
        onCheck: expect.anything() as () => void,
      },
    }),
    {},
  );
  expect(WorkflowOverview).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "workflow-2",
      checkboxOptions: {
        checked: true,
        onCheck: expect.anything() as () => void,
      },
    }),
    {},
  );

  const checkbox = screen.getAllByRole("checkbox")[0];

  const user = userEvent.setup();
  await user.click(checkbox);

  expect(mock).toHaveBeenCalledWith(["workflow-2", "workflow-1"]);
});

it("Runs functions when unchecked", async () => {
  const mock = vi.fn();

  render(
    <WorkflowList
      cardPropsList={workflowData}
      checkedState={{
        checkedWorkflows: ["workflow-1", "workflow-2"],
        setCheckedWorkflows: mock,
      }}
    />,
  );

  expect(WorkflowOverview).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "workflow-1",
      checkboxOptions: {
        checked: true,
        onCheck: expect.anything() as () => void,
      },
    }),
    {},
  );
  expect(WorkflowOverview).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "workflow-2",
      checkboxOptions: {
        checked: true,
        onCheck: expect.anything() as () => void,
      },
    }),
    {},
  );

  const checkbox = screen.getAllByRole("checkbox")[1];

  const user = userEvent.setup();
  await user.click(checkbox);

  expect(mock).toHaveBeenCalledWith(["workflow-1"]);
});
