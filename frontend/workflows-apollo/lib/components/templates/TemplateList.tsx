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
import { useEffect, useMemo, useRef, useState } from "react";
import { readableScienceGroupList, readableToScienceGroup } from "../../utils";

interface TemplateListProps {
  selectedName: string | null;
  setSelectedName: (name: string) => void;
  showSearch?: boolean;
  showFilter?: boolean;
}

const PAGE_SIZE = 10;

export default function TemplateList({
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
  const [isFetchingMore, setIsFetchingMore] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const fetchingMoreRef = useRef(false);
  const readableScienceGroups = readableScienceGroupList();

  const searchFilter = useMemo(
    () =>
      filterSelectedGroups
        .map(readableToScienceGroup)
        .filter((scienceGroup) => scienceGroup !== undefined),
    [filterSelectedGroups],
  );

  const { loading, error, data, fetchMore } = useQuery(templateListQuery, {
    variables: {
      filter: { scienceGroup: searchFilter },
      cursor: null,
      limit: PAGE_SIZE,
    },
  });

  const pageInfo = data?.workflowTemplates.pageInfo;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const scrollContainer = scrollContainerRef.current;

    if (
      !sentinel ||
      !scrollContainer ||
      !pageInfo?.hasNextPage ||
      isFetchingMore ||
      loading
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          !entries[0]?.isIntersecting ||
          fetchingMoreRef.current ||
          !pageInfo.endCursor
        ) {
          return;
        }

        fetchingMoreRef.current = true;
        setIsFetchingMore(true);

        void fetchMore({
          variables: {
            cursor: pageInfo.endCursor,
            limit: PAGE_SIZE,
            filter: { scienceGroup: searchFilter },
          },
          updateQuery: (previousResult, { fetchMoreResult }) => {
            if (!fetchMoreResult) {
              return previousResult;
            }

            return {
              ...fetchMoreResult,
              workflowTemplates: {
                ...fetchMoreResult.workflowTemplates,
                nodes: [
                  ...previousResult.workflowTemplates.nodes,
                  ...fetchMoreResult.workflowTemplates.nodes,
                ],
              },
            };
          },
        })
          .catch((fetchError) => {
            console.error("Failed to fetch more templates:", fetchError);
          })
          .finally(() => {
            fetchingMoreRef.current = false;
            setIsFetchingMore(false);
          });
      },
      {
        root: scrollContainer,
        rootMargin: "200px",
        threshold: 0,
      },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    pageInfo?.hasNextPage,
    pageInfo?.endCursor,
    isFetchingMore,
    loading,
    fetchMore,
    searchFilter,
  ]);

  const finalTemplateList = useMemo(() => {
    if (data === undefined || error) {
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
  }, [data, error, searchValue, showSearch]);

  let listDisplay = (
    <Box margin="auto" marginTop={theme.spacing(3)}>
      <Progress size="large" />
    </Box>
  );

  if (finalTemplateList !== undefined) {
    listDisplay = (
      <BaseTemplateList
        cardPropsList={finalTemplateList}
        selectedName={selectedName}
        setSelectedName={setSelectedName}
        scrollContainerRef={scrollContainerRef}
        footer={
          pageInfo?.hasNextPage ? (
            <Box
              ref={sentinelRef}
              display="flex"
              justifyContent="center"
              padding={2}
              minHeight="40px"
            >
              {isFetchingMore && <Progress size="small" />}
            </Box>
          ) : null
        }
      />
    );
  } else if (!loading) {
    listDisplay = (
      <Box margin={theme.spacing(1)}>
        <Alert severity="error">
          <AlertTitle>
            Error: {error ? error.name : "No data received"}
          </AlertTitle>
          {error ? error.message : "Template query did not return any data"}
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
