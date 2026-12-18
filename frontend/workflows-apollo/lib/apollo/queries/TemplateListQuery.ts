import { gql, TypedDocumentNode } from "@apollo/client";
import {
  TemplateListQuery,
  TemplateListQueryVariables,
} from "../../types/__generated__/graphql";

export const templateListQuery: TypedDocumentNode<
  TemplateListQuery,
  TemplateListQueryVariables
> = gql`
  query templateList(
    $filter: WorkflowTemplatesFilter
    $cursor: String
    $limit: Int
  ) {
    workflowTemplates(filter: $filter, cursor: $cursor, limit: $limit) {
      nodes {
        name
        maintainer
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
