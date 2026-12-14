import WorkflowList from "./WorkflowList";
import { Meta, StoryObj } from "@storybook/react";
import { workflowListMock } from "../../types/mocks";

const meta: Meta<typeof WorkflowList> = {
  title: "WorkflowList",
  component: WorkflowList,
  tags: ["autodocs"],
  decorators: [(story) => <div style={{ width: "800px" }}>{story()}</div>],
  parameters: {
    docs: {
      description: {
        component:
          "An wrapper for the workflow list display component that handles graph interactions using apollo",
      },
    },
  },
};

type Story = StoryObj<typeof WorkflowList>;

export default meta;

export const Basic: Story = {
  args: { visit: { proposalCode: "ks", proposalNumber: 10000, number: 1 } },
  parameters: {
    apolloClient: {
      mocks: [workflowListMock],
    },
  },
};

export const Loading: Story = {
  args: { visit: { proposalCode: "ks", proposalNumber: 10000, number: 1 } },
  parameters: {
    apolloClient: {
      mocks: [{ ...workflowListMock, delay: Infinity }],
    },
  },
};

export const Error: Story = {
  args: { visit: { proposalCode: "ks", proposalNumber: 10000, number: 1 } },
  parameters: {
    apolloClient: {
      mocks: [
        {
          ...workflowListMock,
          result: {
            errors: [{ name: "Error", message: "GraphQl query failed" }],
          },
        },
      ],
    },
  },
};

export const NoDataReturned: Story = {
  args: { visit: { proposalCode: "ks", proposalNumber: 10000, number: 1 } },
  parameters: {
    apolloClient: {
      mocks: [{ ...workflowListMock, result: { data: undefined } }],
    },
  },
};
