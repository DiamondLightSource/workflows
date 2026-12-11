import { gql, TypedDocumentNode } from "@apollo/client";
import {
  SubmitWorkflowTemplateMutation as SubmitWorkflowTemplateMutationType,
  SubmitWorkflowTemplateMutationVariables,
} from "../../types/__generated__/graphql";

export const submitWorkflowTemplateMutation: TypedDocumentNode<
  SubmitWorkflowTemplateMutationType,
  SubmitWorkflowTemplateMutationVariables
> = gql`
  mutation submitWorkflowTemplate(
    $name: String!
    $visit: VisitInput!
    $parameters: JSON!
  ) {
    submitWorkflowTemplate(
      name: $name
      visit: $visit
      parameters: $parameters
    ) {
      name
      id
    }
  }
`;
