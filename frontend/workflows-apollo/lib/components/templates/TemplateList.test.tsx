import ApolloTemplateList from "./TemplateList";
import { render, screen } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing/react";
import {
  ThemeProvider,
  DiamondDSTheme,
} from "@diamondlightsource/sci-react-ui";
import { getTemplatesMock, templates } from "../../types/mocks";
import userEvent from "@testing-library/user-event";

it("Shows card on query", async () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[getTemplatesMock]}>
        <ApolloTemplateList selectedName={null} setSelectedName={vi.fn()} />
      </MockedProvider>
    </ThemeProvider>,
  );

  for (const scienceGroup of templates) {
    for (const templateData of scienceGroup.templates) {
      expect(
        await screen.findByText(templateData.name, { exact: false }),
      ).toBeDefined();
      expect(
        await screen.findAllByText(templateData.maintainer, { exact: false }),
      ).not.toHaveLength(0);
      expect(await screen.findByText(templateData.title)).toBeDefined();
      expect(
        await screen.findAllByText(templateData.description),
      ).not.toHaveLength(0);
    }
  }
});

it("Shows loading when fetching data", () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[getTemplatesMock]}>
        <ApolloTemplateList selectedName={null} setSelectedName={vi.fn()} />
      </MockedProvider>
    </ThemeProvider>,
  );

  expect(screen.getByRole("progressbar")).toBeDefined();
});

it("Errors on undefined data when not loading", async () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider
        mocks={[{ ...getTemplatesMock, result: { data: undefined } }]}
      >
        <ApolloTemplateList selectedName={null} setSelectedName={vi.fn()} />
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
          { ...getTemplatesMock, result: { errors: [{ message: message }] } },
        ]}
      >
        <ApolloTemplateList selectedName={null} setSelectedName={vi.fn()} />
      </MockedProvider>
    </ThemeProvider>,
  );

  expect(await screen.findByRole("alert")).toBeDefined();
  expect(
    await screen.findByText("CombinedGraphQLErrors", { exact: false }),
  ).toBeDefined();
  expect(await screen.findByText(message)).toBeDefined();
});

it("Doesnt filter or search when none are selected", async () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[getTemplatesMock]}>
        <ApolloTemplateList
          selectedName={null}
          setSelectedName={vi.fn()}
          showFilter={true}
          showSearch={true}
        />
      </MockedProvider>
    </ThemeProvider>,
  );

  for (const scienceGroup of templates) {
    for (const templateData of scienceGroup.templates) {
      expect(
        await screen.findByText(templateData.name, { exact: false }),
      ).toBeDefined();
      expect(
        await screen.findAllByText(templateData.maintainer, { exact: false }),
      ).not.toHaveLength(0);
      expect(await screen.findByText(templateData.title)).toBeDefined();
      expect(
        await screen.findAllByText(templateData.description),
      ).not.toHaveLength(0);
    }
  }
});

it("Shows all filtered", async () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[getTemplatesMock]}>
        <ApolloTemplateList
          selectedName={null}
          setSelectedName={vi.fn()}
          showFilter={true}
        />
      </MockedProvider>
    </ThemeProvider>,
  );

  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox"));
  await user.click(screen.getByRole("option", { name: "MX" }));

  const MXTemplates = templates.filter(
    (scienceGroup) => scienceGroup.scienceGroup === "MX",
  )[0];
  const imagingTemplates = templates.filter(
    (scienceGroup) => scienceGroup.scienceGroup === "IMAGING",
  )[0];

  for (const templateData of MXTemplates.templates) {
    expect(
      await screen.findByText(templateData.name, { exact: false }),
    ).toBeDefined();
  }

  for (const templateData of imagingTemplates.templates) {
    expect(screen.queryByText(templateData.name, { exact: false })).toBeNull();
  }
});

it("Allows multiple filters", async () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[getTemplatesMock]}>
        <ApolloTemplateList
          selectedName={null}
          setSelectedName={vi.fn()}
          showFilter={true}
        />
      </MockedProvider>
    </ThemeProvider>,
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("combobox"));
  await user.click(screen.getByRole("option", { name: "MX" }));
  await user.click(screen.getByRole("option", { name: "Crystallography" }));

  const MXTemplates = templates.filter(
    (scienceGroup) => scienceGroup.scienceGroup === "MX",
  )[0];
  const imagingTemplates = templates.filter(
    (scienceGroup) => scienceGroup.scienceGroup === "IMAGING",
  )[0];
  const crystallographyTemplates = templates.filter(
    (scienceGroup) => scienceGroup.scienceGroup === "MX",
  )[0];

  for (const templateData of MXTemplates.templates) {
    expect(
      await screen.findByText(templateData.name, { exact: false }),
    ).toBeDefined();
  }
  for (const templateData of crystallographyTemplates.templates) {
    expect(
      await screen.findByText(templateData.name, { exact: false }),
    ).toBeDefined();
  }

  for (const templateData of imagingTemplates.templates) {
    expect(screen.queryByText(templateData.name, { exact: false })).toBeNull();
  }
});

it("Searches", async () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[getTemplatesMock]}>
        <ApolloTemplateList
          selectedName={null}
          setSelectedName={vi.fn()}
          showSearch={true}
        />
      </MockedProvider>
    </ThemeProvider>,
  );

  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox"), "2");

  expect(await screen.findByText("MX-2", { exact: false })).toBeDefined();
  expect(await screen.findByText("imaging-2", { exact: false })).toBeDefined();
  expect(screen.queryByText("MX-1", { exact: false })).toBeNull();
});

it("Combines filter and search", async () => {
  render(
    <ThemeProvider theme={DiamondDSTheme} defaultMode="light">
      <MockedProvider mocks={[getTemplatesMock]}>
        <ApolloTemplateList
          selectedName={null}
          setSelectedName={vi.fn()}
          showFilter={true}
          showSearch={true}
        />
      </MockedProvider>
    </ThemeProvider>,
  );

  const user = userEvent.setup();
  await user.type(screen.getByRole("textbox"), "2");
  await user.click(screen.getByRole("combobox"));
  await user.click(screen.getByRole("option", { name: "MX" }));

  expect(await screen.findByText("MX-2", { exact: false })).toBeDefined();
  expect(screen.queryByText("imaging-2", { exact: false })).toBeNull();
  expect(screen.queryByText("MX-1", { exact: false })).toBeNull();
});
