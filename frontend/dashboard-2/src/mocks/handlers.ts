import { graphql, HttpResponse } from "msw";

const PAGE_SIZE = 10;
const TOTAL_TEMPLATES = 25;

const templates = Array.from({ length: TOTAL_TEMPLATES }, (_, index) => ({
  __typename: "WorkflowTemplate",
  name: `template-${String(index + 1)}`,
  title: `Workflow Template ${String(index + 1)}`,
  description: `Example template ${String(index + 1)}`,
}));

export const handlers = [
  graphql.query("WorkflowTemplates", ({ variables }) => {
    const cursor =
      typeof variables.cursor === "string" ? variables.cursor : null;

    const limit =
      typeof variables.limit === "number" ? variables.limit : PAGE_SIZE;

    // Synthetic cursors used only by this mock.
    const start = cursor ? Number(cursor) : 0;
    const end = Math.min(start + limit, templates.length);

    return HttpResponse.json({
      data: {
        workflowTemplates: {
          __typename: "WorkflowTemplateConnection",
          nodes: templates.slice(start, end),
          pageInfo: {
            __typename: "PageInfo",
            hasNextPage: end < templates.length,
            endCursor: end < templates.length ? String(end) : null,
          },
        },
      },
    });
  }),
];
