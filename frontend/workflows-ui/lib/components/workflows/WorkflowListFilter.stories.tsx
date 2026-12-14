import { useState } from "react";
import WorkflowListFilter from "./WorkflowListFilter";
import { Meta, StoryObj } from "@storybook/react";
import { WorkflowFilter } from "../../types";

const meta: Meta<typeof WorkflowListFilter> = {
  title: "WorkflowListFilter",
  component: WorkflowListFilter,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: "A button that activates a modal to set the filter of a workflow list",
      },
    },
  },
};

type Story = StoryObj<typeof WorkflowListFilter>;

function StatefulWorkflowListFilter() {
    const [filter, setFilter] = useState<WorkflowFilter>({
        template: "",
        creator: "",
        workflowStatusFilter: [],
        labelSelectors: [],
        parameters: []
    });

    return (
        <WorkflowListFilter filter={filter} setFilter={setFilter}/>
    )
}

export default meta;

export const Basic: Story = {
  render: () => {

    return (
        <StatefulWorkflowListFilter />
    )
  }
};