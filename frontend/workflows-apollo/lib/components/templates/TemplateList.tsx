import {
  TemplateFilter,
  TemplateList as BaseTemplateList,
  TemplateSearch,
} from "workflows-ui";
import { useQuery } from "@apollo/client/react";
import { Progress } from "@diamondlightsource/sci-react-ui";
import { Alert, AlertTitle, Box, useTheme } from "@mui/material";
import { templateListQuery } from "../../apollo/queries/TemplateListQuery";
import { Stack } from "@mui/system";
import { useMemo, useState } from "react";
import { readableScienceGroupList, readableToScienceGroup } from "../../utils";

interface TemplateListProps {
  selectedName: string | null;
  setSelectedName: (name: string) => void;
  showSearch?: boolean;
  showFilter?: boolean;
}

export default function ApolloTemplateList({
  selectedName,
  setSelectedName,
  showSearch,
  showFilter,
}: TemplateListProps) {
  const theme = useTheme();
  const [searchValue, setSearchValue] = useState("");
  const [filterSelectedGroups, setFilterSelectedGroups] = useState<string[]>(
    [],
  );
  const readableScienceGroups = readableScienceGroupList();
  const searchFilter = filterSelectedGroups
    .map(readableToScienceGroup)
    .filter((scienceGroup) => scienceGroup !== undefined);

  const { loading, error, data } = useQuery(templateListQuery, {
    variables: { filter: { scienceGroup: searchFilter } },
  });

  let listDisplay = (
    <Box margin="auto" marginTop={theme.spacing(3)}>
      <Progress size="large" />
    </Box>
  );

  const finalTemplateList = useMemo(() => {
    if (data === undefined || error || loading) {
      return undefined;
    }
    const upperSearch = searchValue.toUpperCase();
    return showSearch
      ? data.workflowTemplates.nodes.filter((template) => {
          return [
            template.name,
            template.maintainer,
            template.title,
            template.description,
          ].some(
            (fieldValue) =>
              fieldValue !== null &&
              fieldValue.toUpperCase().includes(upperSearch),
          );
        })
      : data.workflowTemplates.nodes;
  }, [data, error, loading, searchValue, showSearch]);

  if (finalTemplateList !== undefined) {
    listDisplay = (
      <BaseTemplateList
        cardPropsList={finalTemplateList}
        selectedName={selectedName}
        setSelectedName={setSelectedName}
      />
    );
  } else if (!loading) {
    listDisplay = (
      <Box margin={theme.spacing(1)}>
        <Alert severity="error">
          <AlertTitle>
            Error: {error ? error.name : "No data recieved"}
          </AlertTitle>
          {error ? error.message : "Template query didnt return any data"}
        </Alert>
      </Box>
    );
  }

  return (
    <Stack minHeight={0}>
      {showSearch && (
        <Box margin={theme.spacing(1)}>
          <TemplateSearch value={searchValue} onChange={setSearchValue} />
        </Box>
      )}
      {showFilter && (
        <Box margin={theme.spacing(1)}>
          <TemplateFilter
            filterValues={readableScienceGroups}
            selectedValues={filterSelectedGroups}
            onChange={setFilterSelectedGroups}
          />
        </Box>
      )}
      {listDisplay}
    </Stack>
  );
}
