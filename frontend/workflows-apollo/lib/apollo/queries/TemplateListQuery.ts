import { gql, TypedDocumentNode } from "@apollo/client";
import { TemplateListQuery } from "../../types/__generated__/graphql";

export const templateListQuery: TypedDocumentNode<TemplateListQuery> = gql`
  query templateList($filter: WorkflowTemplatesFilter) {
    workflowTemplates(filter: $filter) {
      nodes {
        name
        maintainer
        title
        description
      }
    }
  }
`;
