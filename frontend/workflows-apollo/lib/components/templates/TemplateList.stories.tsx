import { getTemplatesMock } from "../../types/mocks";
import ApolloTemplateList from "./TemplateList";
import { Meta, StoryObj } from "@storybook/react";

const meta: Meta<typeof ApolloTemplateList> = {
  title: "ApolloTemplateList",
  component: ApolloTemplateList,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: "Displays multiple workflows template overviews",
      },
    },
  },
};

type Story = StoryObj<typeof ApolloTemplateList>;

export default meta;

export const Basic: Story = {
  args: {
    selectedName: null,
    setSelectedName: () => {},
  },
  parameters: {
    apolloClient: {
      mocks: [getTemplatesMock],
    },
  },
};

export const WithSearch: Story = {
  args: {
    selectedName: null,
    setSelectedName: () => {},
    showSearch: true,
  },
  parameters: {
    apolloClient: {
      mocks: [getTemplatesMock],
    },
  },
};

export const WithFilter: Story = {
  args: {
    selectedName: null,
    setSelectedName: () => {},
    showFilter: true,
  },
  parameters: {
    apolloClient: {
      mocks: [getTemplatesMock],
    },
  },
};

export const WithBoth: Story = {
  args: {
    selectedName: null,
    setSelectedName: () => {},
    showSearch: true,
    showFilter: true,
  },
  parameters: {
    apolloClient: {
      mocks: [getTemplatesMock],
    },
  },
};

export const Loading: Story = {
  args: {
    selectedName: "name-2",
    setSelectedName: () => {},
  },
  parameters: {
    apolloClient: {
      mocks: [{ ...getTemplatesMock, delay: Infinity }],
    },
  },
};

export const Error: Story = {
  args: {
    selectedName: "name-2",
    setSelectedName: () => {},
  },
  parameters: {
    apolloClient: {
      mocks: [
        {
          ...getTemplatesMock,
          result: {
            errors: [{ name: "Error", message: "GraphQl query failed" }],
          },
        },
      ],
    },
  },
};

export const NoDataReturned: Story = {
  args: {
    selectedName: "name-2",
    setSelectedName: () => {},
  },
  parameters: {
    apolloClient: {
      mocks: [{ ...getTemplatesMock, result: { data: undefined } }],
    },
  },
};
