import { gql, type TypedDocumentNode } from "@apollo/client";
import type {
  WorkflowTemplatesQuery,
  WorkflowTemplatesQueryVariables,
} from "../../types/__generated__/graphql";

export const workflowTemplatesQuery: TypedDocumentNode<
  WorkflowTemplatesQuery,
  WorkflowTemplatesQueryVariables
> = gql`
  query WorkflowTemplates($cursor: String, $limit: Int) {
    workflowTemplates(cursor: $cursor, limit: $limit) {
      nodes {
        name
        title
        description
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;
