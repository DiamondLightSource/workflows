import { gql, TypedDocumentNode } from "@apollo/client";
import { TemplateListQuery } from "../../types/__generated__/graphql";

export const templateListQuery: TypedDocumentNode<TemplateListQuery> = gql`
  query templateList {
    workflowTemplates {
      nodes {
        name
        maintainer
        title
        description
      }
    }
  }
`;
