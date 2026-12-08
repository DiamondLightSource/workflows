import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Box, Paper, Typography } from "@mui/material";
import InfiniteScroll from "./InfiniteScroll";

const meta: Meta<typeof InfiniteScroll> = {
  title: "Components/InfiniteScroll",
  component: InfiniteScroll,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component: `
A reusable React component that automatically requests more items when the user scrolls to the bottom of a list.

## Features

- Automatically detects when the bottom of a list becomes visible.
- Uses the browser's IntersectionObserver API.
- Displays a loading indicator.
- Stops requesting pages when all items are loaded.
- Helps prevent duplicate pagination requests.
- Does not require pagination arrow buttons.
- Independent of Apollo, Relay, and GraphQL.
- Supports Diamond light and dark themes.

## Props

| Prop | Type | Description |
| --- | --- | --- |
| children | ReactNode | Content displayed inside the component. |
| hasMore | boolean | Whether additional pages are available. |
| loading | boolean | Whether another page is currently loading. |
| onLoadMore | () => void | Callback invoked when more items should be fetched. |

## Usage

Import InfiniteScroll from workflows-ui:

\`\`\`tsx
import { InfiniteScroll } from "workflows-ui";

function PaginatedList() {
  return (
    <InfiniteScroll
      hasMore={hasMore}
      loading={loading}
      onLoadMore={loadNextPage}
    >
      <MyList items={items} />
    </InfiniteScroll>
  );
}
\`\`\`

The parent component manages:

- The currently loaded items.
- The loading state.
- Whether more pages are available.
- The callback responsible for fetching additional data.

InfiniteScroll does not fetch data itself.

## How It Works

1. The parent fetches and displays the first page.
2. InfiniteScroll observes an element at the bottom of the list.
3. When the element becomes visible, it calls onLoadMore.
4. The parent fetches the next page.
5. The parent appends the new items.
6. The process repeats until hasMore becomes false.

## Scroll Container

Place InfiniteScroll inside a container with a defined height and vertical scrolling enabled.

\`\`\`tsx
import { Box } from "@mui/material";
import { InfiniteScroll } from "workflows-ui";

<Box sx={{ height: 500, overflowY: "auto" }}>
  <InfiniteScroll
    hasMore={hasMore}
    loading={loading}
    onLoadMore={loadNextPage}
  >
    <MyList items={items} />
  </InfiniteScroll>
</Box>
\`\`\`

The container height can be adjusted to fit the application layout.

If the content does not fill the container, additional pages may load automatically because the bottom of the list is already visible.

The component uses a rootMargin of 100px, allowing the next page to start loading shortly before the user reaches the bottom.

## Loading State

The parent must set loading to true when a request starts and reset it when the request finishes.

\`\`\`tsx
const loadNextPage = async () => {
  if (loading || !hasMore) {
    return;
  }

  setLoading(true);

  try {
    await fetchNextPage();
  } finally {
    setLoading(false);
  }
};
\`\`\`

While loading is true:

- A loading indicator is displayed.
- The observer is temporarily disabled.
- Additional page requests are prevented.

## End of List

When there are no more pages, the parent sets:

\`\`\`tsx
hasMore={false}
\`\`\`

InfiniteScroll stops observing the bottom of the list and no longer requests additional pages.

## Error Handling

InfiniteScroll does not manage API errors.

The parent component should:

- Handle failed requests.
- Reset loading when a request finishes.
- Display an appropriate error message.
- Provide a retry mechanism when necessary.
- Prevent repeated automatic retries after failures.

## Apollo Integration

InfiniteScroll can be used with Apollo Client's fetchMore functionality.

The Apollo parent component is responsible for:

1. Fetching the first page.
2. Reading pageInfo.hasNextPage.
3. Reading pageInfo.endCursor.
4. Calling fetchMore with the next cursor.
5. Appending newly fetched results.
6. Updating loading and pagination states.

Example:

\`\`\`tsx
<InfiniteScroll
  hasMore={pageInfo?.hasNextPage ?? false}
  loading={loadingMore}
  onLoadMore={loadNextPage}
>
  <TemplateList templates={templates} />
</InfiniteScroll>
\`\`\`

The reusable component remains independent of Apollo and GraphQL.

## Reusability

InfiniteScroll can be used with:

- Workflow templates.
- Workflow history.
- Trigger lists.
- Search results.
- Other paginated data.

The component can be reused wherever additional items should load automatically as the user scrolls.

## Storybook Examples

The following stories demonstrate:

- Default: Interactive infinite scrolling.
- Loading: Loading indicator.
- AllLoaded: No additional pages available.
- Empty: No items available.

The Default story uses simulated template data.

No GraphQL backend is required.
        `,
      },
    },
  },
};

export default meta;

type Story = StoryObj<typeof InfiniteScroll>;

// Demonstration data only, not fetched from GraphQL.
const templateOptions = Array.from(
  { length: 50 },
  (_, index) => `Workflow Template ${String(index + 1)}`,
);

const PAGE_SIZE = 10;

const TemplateItems = ({ items }: { items: string[] }) => (
  <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
    {items.map((item) => (
      <Paper key={item} sx={{ padding: 2 }}>
        <Typography>{item}</Typography>
      </Paper>
    ))}
  </Box>
);

const InfiniteScrollDemo = () => {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(false);

  const hasMore = visibleCount < templateOptions.length;

  const loadMore = () => {
    if (loading || !hasMore) {
      return;
    }

    setLoading(true);
  };

  useEffect(() => {
    if (!loading) {
      return;
    }

    // Simulate a network request.
    const timeout = setTimeout(() => {
      setVisibleCount((previous) =>
        Math.min(previous + PAGE_SIZE, templateOptions.length),
      );

      setLoading(false);
    }, 600);

    return () => {
      clearTimeout(timeout);
    };
  }, [loading]);

  return (
    <Box
      sx={{
        height: 400,
        overflowY: "auto",
        padding: 2,
      }}
    >
      <InfiniteScroll hasMore={hasMore} loading={loading} onLoadMore={loadMore}>
        <TemplateItems items={templateOptions.slice(0, visibleCount)} />
      </InfiniteScroll>
    </Box>
  );
};

export const Default: Story = {
  args: {
    hasMore: true,
    loading: false,
    onLoadMore: () => {},
  },
  render: () => <InfiniteScrollDemo />,
};

export const Loading: Story = {
  args: {
    hasMore: true,
    loading: true,
    onLoadMore: () => {},
  },
  render: (args) => (
    <InfiniteScroll {...args}>
      <TemplateItems items={templateOptions.slice(0, PAGE_SIZE)} />
    </InfiniteScroll>
  ),
};

export const AllLoaded: Story = {
  args: {
    hasMore: false,
    loading: false,
    onLoadMore: () => {},
  },
  render: (args) => (
    <InfiniteScroll {...args}>
      <TemplateItems items={templateOptions.slice(0, PAGE_SIZE)} />
    </InfiniteScroll>
  ),
};

export const Empty: Story = {
  args: {
    hasMore: false,
    loading: false,
    onLoadMore: () => {},
  },
  render: (args) => (
    <InfiniteScroll {...args}>
      <Typography>No templates available.</Typography>
    </InfiniteScroll>
  ),
};
