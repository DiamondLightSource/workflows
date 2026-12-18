import { WorkflowStatusKind } from "../../types";
import WorkflowList from "./WorkflowList";
import { Meta, StoryObj } from "@storybook/react";
import { Box } from "@mui/system";

const meta: Meta<typeof WorkflowList> = {
  title: "WorkflowList",
  component: WorkflowList,
  tags: ["autodocs"],
  decorators: [(story) => <div style={{ width: "800px" }}>{story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          "A component for displaying a list of brief workflow details",
      },
    },
  },
};

type Story = StoryObj<typeof WorkflowList>;

export default meta;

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
  {
    name: "special-kind-of-workflow-1",
    creator: "wvq67617",
    status: WorkflowStatusKind.Failed,
    startTime: new Date(2026, 10, 13, 13, 55),
  },
  {
    name: "workflow-3",
    creator: "wvq67617",
    status: WorkflowStatusKind.Succeeded,
    startTime: new Date(2026, 6, 19, 17, 55),
  },
  {
    name: "workflow-4",
    creator: "wvq67617",
    status: WorkflowStatusKind.Succeeded,
    startTime: new Date(2026, 3, 12, 2, 52),
  },
  {
    name: "workflow-5",
    creator: "wvq67617",
    status: WorkflowStatusKind.Succeeded,
    startTime: new Date(2026, 3, 12, 2, 52),
  },
  {
    name: "workflow-6",
    creator: "wvq67617",
    status: WorkflowStatusKind.Succeeded,
    startTime: new Date(2026, 3, 12, 2, 52),
  },
];

export const Basic: Story = {
  args: { cardPropsList: workflowData },
};

export const ButtonList: Story = {
  args: {
    cardPropsList: workflowData,
    selectedState: {
      selectedName: "workflow-5",
      setSelectedName: () => {},
      onDoubleClick: () => {},
    },
  },
};

export const ButtonAndCheckList: Story = {
  args: {
    cardPropsList: workflowData,
    selectedState: {
      selectedName: "workflow-5",
      setSelectedName: () => {},
      onDoubleClick: () => {},
    },
    checkedState: {
      checkedWorkflows: ["workflow-1", "workflow-2", "workflow-4"],
      setCheckedWorkflows: () => {},
    },
  },
};

export const ButtonAndCheckMiniList: Story = {
  render: () => {
    return (
      <Box width="400px">
        <WorkflowList
          cardPropsList={workflowData}
          selectedState={{
            selectedName: "workflow-5",
            setSelectedName: () => {},
            onDoubleClick: () => {},
          }}
          checkedState={{
            checkedWorkflows: ["workflow-1", "workflow-2", "workflow-4"],
            setCheckedWorkflows: () => {},
          }}
        />
      </Box>
    );
  },
};
