import { Box } from "@mui/material";
import { WorkflowStatusKind } from "../../types";
import WorkflowOverview from "./WorkflowOverview";
import { Meta, StoryObj } from "@storybook/react";

const meta: Meta<typeof WorkflowOverview> = {
  title: "WorkflowOverview",
  component: WorkflowOverview,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "A component for displaying brief details of a workflow in a long or short row",
      },
    },
  },
};

type Story = StoryObj<typeof WorkflowOverview>;

export default meta;

export const Basic: Story = {
  args: {
    name: "name",
    status: WorkflowStatusKind.Succeeded,
    startTime: new Date(Date.now()),
    creator: "wvq67617",
  },
};

export const ContentIsAligned: Story = {
  render: () => {
    return (
      <>
        <WorkflowOverview
          name={"name"}
          status={WorkflowStatusKind.Succeeded}
          startTime={new Date(Date.now())}
          creator={"wvq67617"}
        />
        <WorkflowOverview
          name={"extra long name"}
          status={WorkflowStatusKind.Succeeded}
          startTime={new Date(Date.now())}
          creator={"wvq"}
        />
        <WorkflowOverview
          name={"even longer name that overflows its container"}
          status={WorkflowStatusKind.Succeeded}
          startTime={new Date(Date.now())}
          creator={
            "the creator can also overflow its container and get contracted"
          }
        />
      </>
    );
  },
};

export const Clickable: Story = {
  args: {
    name: "name",
    status: WorkflowStatusKind.Succeeded,
    startTime: new Date(Date.now()),
    creator: "wvq67617",
    selectionOptions: {
      selected: false,
    },
  },
};

export const WithCheckbox: Story = {
  render: () => {
    return (
      <WorkflowOverview
        name="name"
        status={WorkflowStatusKind.Succeeded}
        startTime={new Date(Date.now())}
        creator="wvq67617"
        checkboxOptions={{ checked: true, onCheck: () => {} }}
      />
    );
  },
};

export const WithBoth: Story = {
  render: () => {
    return (
      <WorkflowOverview
        name="name"
        status={WorkflowStatusKind.Succeeded}
        startTime={new Date(Date.now())}
        creator="wvq67617"
        checkboxOptions={{ checked: true, onCheck: () => {} }}
        selectionOptions={{
          selected: true,
        }}
      />
    );
  },
};

export const MiniMode: Story = {
  render: () => {
    return (
      <Box width="400px">
        <WorkflowOverview
          name="name"
          status={WorkflowStatusKind.Succeeded}
          startTime={new Date(Date.now())}
          creator="wvq67617"
          checkboxOptions={{ checked: true, onCheck: () => {} }}
          selectionOptions={{
            selected: true,
          }}
        />
      </Box>
    );
  },
};
