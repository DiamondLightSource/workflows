import { gql, TypedDocumentNode } from "@apollo/client";
import { WorkflowListQuery } from "../../types/__generated__/graphql";

export const workflowListQuery: TypedDocumentNode<WorkflowListQuery> = gql`
  query workflowList($visit: VisitInput!) {
    workflows(visit: $visit) {
      nodes {
        name
        creator {
          creatorId
        }
        status {
          __typename
          ... on WorkflowRunningStatus {
            startTime
          }
          ... on WorkflowSucceededStatus {
            startTime
          }
          ... on WorkflowFailedStatus {
            startTime
          }
          ... on WorkflowErroredStatus {
            startTime
          }
        }
      }
    }
  }
`;
