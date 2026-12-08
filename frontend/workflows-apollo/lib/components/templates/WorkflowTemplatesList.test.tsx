import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";
import type { ReactNode } from "react";
import { WorkflowTemplatesList } from "./WorkflowTemplatesList";
import { workflowTemplatesQuery } from "../../apollo/queries/workflowTemplates";

// Mock InfiniteScroll so tests can trigger pagination directly.
vi.mock("workflows-ui", () => ({
  InfiniteScroll: ({
    children,
    hasMore,
    loading,
    onLoadMore,
  }: {
    children: ReactNode;
    hasMore: boolean;
    loading: boolean;
    onLoadMore: () => void;
  }) => (
    <div>
      {children}

      {loading && <span>Loading more...</span>}

      {hasMore && (
        <button onClick={onLoadMore} disabled={loading}>
          Load more
        </button>
      )}
    </div>
  ),
}));

const createTemplate = (index: number) => ({
  __typename: "WorkflowTemplate" as const,
  name: `template-${String(index)}`,
  title: `Template ${String(index)}`,
  description: `Description ${String(index)}`,
});

const createPage = (start: number, end: number, hasNextPage: boolean) => ({
  data: {
    workflowTemplates: {
      __typename: "WorkflowTemplateConnection" as const,
      nodes: Array.from({ length: end - start + 1 }, (_, index) =>
        createTemplate(start + index),
      ),
      pageInfo: {
        __typename: "PageInfo" as const,
        hasNextPage,
        endCursor: hasNextPage ? String(end) : null,
      },
    },
  },
});

const firstPageMock = {
  request: {
    query: workflowTemplatesQuery,
    variables: { limit: 10 },
  },
  result: createPage(1, 10, true),
};

const secondPageMock = {
  request: {
    query: workflowTemplatesQuery,
    variables: {
      limit: 10,
      cursor: "10",
    },
  },
  result: createPage(11, 20, true),
};

const thirdPageMock = {
  request: {
    query: workflowTemplatesQuery,
    variables: {
      limit: 10,
      cursor: "20",
    },
  },
  result: createPage(21, 25, false),
};

describe("WorkflowTemplatesList", () => {
  it("displays the first page of templates", async () => {
    render(
      <MockedProvider mocks={[firstPageMock]}>
        <WorkflowTemplatesList />
      </MockedProvider>,
    );

    expect(await screen.findByText("Template 1")).toBeInTheDocument();
    expect(screen.getByText("Template 10")).toBeInTheDocument();

    expect(screen.queryByText("Template 11")).not.toBeInTheDocument();
  });

  it("fetches and appends the next page", async () => {
    const user = userEvent.setup();

    render(
      <MockedProvider mocks={[firstPageMock, secondPageMock]}>
        <WorkflowTemplatesList />
      </MockedProvider>,
    );

    await screen.findByText("Template 10");

    await user.click(screen.getByRole("button", { name: "Load more" }));

    expect(await screen.findByText("Template 20")).toBeInTheDocument();

    expect(screen.getByText("Template 1")).toBeInTheDocument();
    expect(screen.getByText("Template 10")).toBeInTheDocument();
  });

  it("stops loading when all templates are fetched", async () => {
    const user = userEvent.setup();

    render(
      <MockedProvider mocks={[firstPageMock, secondPageMock, thirdPageMock]}>
        <WorkflowTemplatesList />
      </MockedProvider>,
    );

    await screen.findByText("Template 10");

    await user.click(screen.getByRole("button", { name: "Load more" }));

    await screen.findByText("Template 20");

    await user.click(screen.getByRole("button", { name: "Load more" }));

    expect(await screen.findByText("Template 25")).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Load more" }),
      ).not.toBeInTheDocument();
    });
  });

  it("displays an error when the initial request fails", async () => {
    render(
      <MockedProvider
        mocks={[
          {
            request: {
              query: workflowTemplatesQuery,
              variables: { limit: 10 },
            },
            error: new Error("Failed to fetch templates"),
          },
        ]}
      >
        <WorkflowTemplatesList />
      </MockedProvider>,
    );

    expect(
      await screen.findByText("Failed to fetch templates"),
    ).toBeInTheDocument();
  });

  it("does not duplicate templates returned on another page", async () => {
    const user = userEvent.setup();

    const duplicatePageMock = {
      request: {
        query: workflowTemplatesQuery,
        variables: {
          limit: 10,
          cursor: "10",
        },
      },
      result: {
        data: {
          workflowTemplates: {
            __typename: "WorkflowTemplateConnection" as const,
            nodes: [createTemplate(10), createTemplate(11)],
            pageInfo: {
              __typename: "PageInfo" as const,
              hasNextPage: false,
              endCursor: null,
            },
          },
        },
      },
    };

    render(
      <MockedProvider mocks={[firstPageMock, duplicatePageMock]}>
        <WorkflowTemplatesList />
      </MockedProvider>,
    );

    await screen.findByText("Template 10");

    await user.click(screen.getByRole("button", { name: "Load more" }));

    await screen.findByText("Template 11");

    expect(screen.getAllByText("Template 10")).toHaveLength(1);
  });
});
