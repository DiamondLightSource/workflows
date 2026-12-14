import { workflowTemplateQuery } from "../apollo/queries/workflowTemplate";
import { submitWorkflowTemplateMutation } from "../apollo/mutations/submitWorkflowTemplate";
import { workflowListQuery } from "../apollo/queries/WorkflowList";

export const workflowTemplateMock = {
  request: {
    query: workflowTemplateQuery,
    variables: {
      name: "mock-template",
    },
  },
  result: {
    data: {
      workflowTemplate: {
        name: "mock-template",
        title: "Mock Template Title",
        maintainer: "workflows-test",
        description: "Mock workflows test template",
        arguments: {
          properties: {
            jpeg: {
              default: "true",
              type: "boolean",
            },
            jpg: {
              default: "true",
              type: "boolean",
            },
            png: {
              default: "true",
              type: "boolean",
            },
            tif: {
              default: "true",
              type: "boolean",
            },
            tiff: {
              default: "true",
              type: "boolean",
            },
          },
          required: ["jpeg", "jpg", "png", "tif", "tiff"],
          type: "object",
        },
        uiSchema: null,
        repository: "https://github.com/DiamondLightSource/workflows",
        templateSource: {
          repositoryUrl: "www.example.org",
          path: "/test",
          targetRevision: "HEAD",
        },
      },
    },
  },
};

export const submitWorkflowTemplateMock = {
  request: {
    query: submitWorkflowTemplateMutation,
    variables: () => true,
  },
  result: {
    data: {
      submitWorkflowTemplate: {
        name: "mock-template-1a2b3",
        id: "ks10000-1:mock-template-1a2b3:12345-abcde-67890",
      },
    },
  },
};
import { templateListQuery } from "../apollo/queries/TemplateListQuery";
import {
  ScienceGroup,
  TemplateListQueryVariables,
  WorkflowListQuery,
} from "./__generated__/graphql";
interface Template {
  title: string | null;
  name: string;
  maintainer: string;
  description: string | null;
}

export const templates = [
  {
    scienceGroup: "MX",
    templates: [
      {
        name: "MX-1",
        maintainer: "MX Group",
        title: "MX Template 1",
        description: "description",
      },
      {
        name: "MX-2",
        maintainer: "MX Group",
        title: "MX Template 2",
        description: "description",
      },
    ],
  },
  {
    scienceGroup: "IMAGING",
    templates: [
      {
        name: "imaging-1",
        maintainer: "Imaging Group",
        title: "Imaging Template 1",
        description: "description",
      },
      {
        name: "imaging-2",
        maintainer: "Imaging Group",
        title: "Imaging Template 2",
        description: "description",
      },
    ],
  },
  {
    scienceGroup: "CRYSTALLOGRAPHY",
    templates: [
      {
        name: "Crystals-1",
        maintainer: "Crystals Group",
        title: "Crystals Template 1",
        description: "description",
      },
    ],
  },
];

export const getTemplatesMock = {
  request: {
    query: templateListQuery,
    variables: () => true,
  },
  result: (variables: TemplateListQueryVariables) => {
    let scienceGroupList = variables.filter?.scienceGroup;
    if (
      scienceGroupList === null ||
      (scienceGroupList !== undefined && scienceGroupList.length === 0)
    ) {
      scienceGroupList = undefined;
    }

    let filteredTemplateList: Template[] = [];

    for (const group of templates) {
      if (
        scienceGroupList === undefined ||
        scienceGroupList.includes(group.scienceGroup as ScienceGroup)
      ) {
        filteredTemplateList = filteredTemplateList.concat(group.templates);
      }
    }

    return {
      data: {
        workflowTemplates: {
          nodes: filteredTemplateList,
        },
      },
    };
  },
  maxUsageCount: Number.POSITIVE_INFINITY,
};

export const workflowsData: WorkflowListQuery = {
  workflows: {
    __typename: "WorkflowConnection",
    nodes: [
      {
        __typename: "Workflow",
        name: "workflow-1",
        creator: { __typename: "WorkflowCreator", creatorId: "wvq67617" },
        status: { __typename: "WorkflowPendingStatus" },
      },
      {
        __typename: "Workflow",
        name: "workflow-2",
        creator: { __typename: "WorkflowCreator", creatorId: "wvq67617" },
        status: {
          __typename: "WorkflowRunningStatus",
          startTime: new Date(2026, 10, 19, 17, 55).toString(),
        },
      },
      {
        __typename: "Workflow",
        name: "workflow-2",
        creator: { __typename: "WorkflowCreator", creatorId: "wvq67617" },
        status: {
          __typename: "WorkflowFailedStatus",
          startTime: new Date(2026, 10, 13, 13, 55).toString(),
        },
      },
      {
        __typename: "Workflow",
        name: "workflow-2",
        creator: { __typename: "WorkflowCreator", creatorId: "wvq67617" },
        status: {
          __typename: "WorkflowSucceededStatus",
          startTime: new Date(2026, 6, 19, 17, 55).toString(),
        },
      },
      {
        __typename: "Workflow",
        name: "workflow-2",
        creator: { __typename: "WorkflowCreator", creatorId: "wvq67617" },
        status: {
          __typename: "WorkflowSucceededStatus",
          startTime: new Date(2026, 3, 12, 2, 52).toString(),
        },
      },
      {
        __typename: "Workflow",
        name: "workflow-2",
        creator: { __typename: "WorkflowCreator", creatorId: "wvq67617" },
        status: {
          __typename: "WorkflowSucceededStatus",
          startTime: new Date(2026, 3, 12, 2, 52).toString(),
        },
      },
      {
        __typename: "Workflow",
        name: "workflow-2",
        creator: { __typename: "WorkflowCreator", creatorId: "wvq67617" },
        status: {
          __typename: "WorkflowSucceededStatus",
          startTime: new Date(2026, 3, 12, 2, 52).toString(),
        },
      },
    ],
  },
};

export const workflowListMock = {
  request: {
    query: workflowListQuery,
    variables: {
      visit: {
        proposalCode: "ks",
        proposalNumber: 10000,
        number: 1,
      },
    },
  },
  result: {
    data: workflowsData,
  },
};
