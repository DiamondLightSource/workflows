import { render, screen } from "@testing-library/react";
import {
  ThemeProvider,
  DiamondDSTheme,
} from "@diamondlightsource/sci-react-ui";
import WorkflowList from "./WorkflowList";
import { MockedProvider } from "@apollo/client/testing/react";
import { workflowListMock, workflowsData } from "../../types/mocks";
import { WorkflowList as WorkflowListBase } from "workflows-ui";
vi.mock("../../../../workflows-ui/lib/components/workflows/WorkflowList.tsx", {
  spy: true,
});

it("shows all information", async () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[workflowListMock]}>
        <WorkflowList
          visit={{ proposalCode: "ks", proposalNumber: 10000, number: 1 }}
        />
      </MockedProvider>
    </ThemeProvider>,
  );

  for (const workflow of workflowsData.workflows.nodes) {
    expect(await screen.findAllByText(workflow.name)).not.toHaveLength(0);
  }
});

it("Shows loading when fetching data", () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[workflowListMock]}>
        <WorkflowList
          visit={{ proposalCode: "ks", proposalNumber: 10000, number: 1 }}
        />
      </MockedProvider>
    </ThemeProvider>,
  );

  expect(screen.getByRole("progressbar")).toBeDefined();
});

it("Errors on undefined data when not loading", async () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider
        mocks={[{ ...workflowListMock, result: { data: undefined } }]}
      >
        <WorkflowList
          visit={{ proposalCode: "ks", proposalNumber: 10000, number: 1 }}
        />
      </MockedProvider>
    </ThemeProvider>,
  );

  expect(await screen.findByRole("alert")).toBeDefined();
});

it("Escalates error", async () => {
  const message = "GraphQl query failed";
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider
        mocks={[
          { ...workflowListMock, result: { errors: [{ message: message }] } },
        ]}
      >
        <WorkflowList
          visit={{ proposalCode: "ks", proposalNumber: 10000, number: 1 }}
        />
      </MockedProvider>
    </ThemeProvider>,
  );

  expect(await screen.findByRole("alert")).toBeDefined();
  expect(
    await screen.findByText("CombinedGraphQLErrors", { exact: false }),
  ).toBeDefined();
  expect(await screen.findByText(message)).toBeDefined();
});

it("Passes state to children", async () => {
  const selectedName = "selected name";
  const setSelectedMock = vi.fn();
  const doubleClickSelectedMock = vi.fn();
  const selectedState = {
    selectedName,
    setSelectedName: setSelectedMock,
    onDoubleClick: doubleClickSelectedMock,
  };

  const checkedList: string[] = [];
  const setCheckedList = vi.fn();
  const checkedState = {
    checkedWorkflows: checkedList,
    setCheckedWorkflows: setCheckedList,
  };

  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[workflowListMock]}>
        <WorkflowList
          visit={{ proposalCode: "ks", proposalNumber: 10000, number: 1 }}
          selectedState={selectedState}
          checkedState={checkedState}
        />
      </MockedProvider>
    </ThemeProvider>,
  );

  await screen.findByText(workflowsData.workflows.nodes[0].name);

  expect(WorkflowListBase).toHaveBeenCalledWith(
    {
      cardPropsList: expect.anything() as string[],
      selectedState: selectedState,
      checkedState: checkedState,
    },
    {},
  );
});
