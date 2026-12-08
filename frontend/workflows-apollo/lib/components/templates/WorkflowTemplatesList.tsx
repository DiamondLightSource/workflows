import { useRef, useState } from "react";
import { useQuery } from "@apollo/client/react";
import { Alert, Box, Typography, Button } from "@mui/material";
import { InfiniteScroll } from "workflows-ui";
import { workflowTemplatesQuery } from "../../apollo/queries/workflowTemplates";

const PAGE_SIZE = 10;

export function WorkflowTemplatesList() {
  const { data, loading, error, fetchMore } = useQuery(workflowTemplatesQuery, {
    variables: {
      limit: PAGE_SIZE,
    },
    notifyOnNetworkStatusChange: true,
  });

  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const requestPendingRef = useRef(false);

  const templates = data?.workflowTemplates.nodes ?? [];
  const pageInfo = data?.workflowTemplates.pageInfo;

  const loadNextPage = async () => {
    if (
      requestPendingRef.current ||
      loading ||
      loadingMore ||
      !pageInfo?.hasNextPage ||
      !pageInfo.endCursor
    ) {
      return;
    }

    requestPendingRef.current = true;
    setLoadingMore(true);

    setLoadMoreError(null);

    try {
      await fetchMore({
        variables: {
          cursor: pageInfo.endCursor,
          limit: PAGE_SIZE,
        },
        updateQuery: (previous, { fetchMoreResult }) => {
          const previousNodes = previous.workflowTemplates.nodes;
          const nextNodes = fetchMoreResult.workflowTemplates.nodes;

          const existingNames = new Set(
            previousNodes.map((template) => template.name),
          );

          return {
            ...previous,
            workflowTemplates: {
              ...fetchMoreResult.workflowTemplates,
              nodes: [
                ...previousNodes,
                ...nextNodes.filter(
                  (template) => !existingNames.has(template.name),
                ),
              ],
            },
          };
        },
      });
    } catch (error) {
      setLoadMoreError(
        error instanceof Error
          ? error.message
          : "Failed to load more templates",
      );
    } finally {
      requestPendingRef.current = false;
      setLoadingMore(false);
    }
  };

  if (loading && !data) {
    return <Typography>Loading templates...</Typography>;
  }

  if (error) {
    return <Alert severity="error">{error.message}</Alert>;
  }

  return (
    <>
      <Box
        sx={{
          height: "500px",
          overflowY: "auto",
          padding: 2,
        }}
      >
        <InfiniteScroll
          hasMore={pageInfo?.hasNextPage ?? false}
          loading={loadingMore}
          onLoadMore={() => {
            if (!loadMoreError) {
              void loadNextPage();
            }
          }}
        >
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {templates.map((template) => (
              <Box key={template.name}>
                <Typography variant="h6">
                  {template.title ?? template.name}
                </Typography>

                {template.description && (
                  <Typography variant="body2">
                    {template.description}
                  </Typography>
                )}
              </Box>
            ))}
          </Box>
        </InfiniteScroll>
      </Box>

      {loadMoreError && (
        <Alert severity="error">
          {loadMoreError}
          <Button
            onClick={() => {
              void loadNextPage();
            }}
          >
            Retry
          </Button>
        </Alert>
      )}
    </>
  );
}
