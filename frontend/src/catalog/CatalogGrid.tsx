import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import {
  fetchCatalogPage,
  type CatalogFilterOption,
  type CatalogItem,
} from './catalogApi';
import CatalogTile from './CatalogTile';

interface CatalogGridProps {
  mediaType: string;
  search?: string;
  sort?: string;
  direction?: string;
  filters?: Record<string, string | null>;
  onClearSearch?: () => void;
  onAvailableFiltersChange?: (
    availableFilters: Record<string, CatalogFilterOption[]>,
  ) => void;
  onSearchCapabilitiesChange?: (
    capabilities: CatalogSearchCapabilities,
  ) => void;
}

export interface CatalogSearchCapabilities {
  disabledFilters: string[];
  sortDisabled: boolean;
}

type LoadState = 'idle' | 'loading' | 'error';

function CatalogGrid({
  mediaType,
  search,
  sort,
  direction,
  filters,
  onClearSearch,
  onAvailableFiltersChange,
  onSearchCapabilitiesChange,
}: CatalogGridProps): ReactNode {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [status, setStatus] = useState<LoadState>('loading');
  const nextPageRef = useRef(1);
  const hasMoreRef = useRef(true);
  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isIntersectingRef = useRef(false);
  const loadNextPageRef = useRef<() => Promise<void>>(() => Promise.resolve());

  const fetchPage = useCallback(
    (page: number) =>
      fetchCatalogPage(mediaType, page, search, sort, direction, filters),
    [mediaType, search, sort, direction, filters],
  );

  const loadNextPage = useCallback(async (): Promise<void> => {
    if (loadingRef.current || !hasMoreRef.current) return;
    loadingRef.current = true;
    setStatus('loading');
    const outcome = await fetchPage(nextPageRef.current);
    loadingRef.current = false;
    if (outcome.status === 'error') {
      setStatus('error');
      return;
    }
    onAvailableFiltersChange?.(outcome.result.availableFilters ?? {});
    onSearchCapabilitiesChange?.({
      disabledFilters: outcome.result.disabledFilters ?? [],
      sortDisabled: outcome.result.sortDisabled ?? false,
    });
    setItems((previous) => {
      const seen = new Set(
        previous.map((item) => `${item.provider}|${item.externalId}`),
      );
      const fresh = outcome.result.items.filter(
        (item) => !seen.has(`${item.provider}|${item.externalId}`),
      );
      return [...previous, ...fresh];
    });
    nextPageRef.current = outcome.result.page + 1;
    hasMoreRef.current = outcome.result.hasMore;
    if (isIntersectingRef.current && hasMoreRef.current) {
      void loadNextPageRef.current();
      return;
    }
    setStatus('idle');
  }, [fetchPage, onAvailableFiltersChange, onSearchCapabilitiesChange]);

  useEffect(() => {
    loadNextPageRef.current = loadNextPage;
  });

  useEffect(() => {
    void loadNextPage();
  }, [loadNextPage]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return undefined;
    const observer = new IntersectionObserver((observerEntries) => {
      const isIntersecting = observerEntries.some(
        (observerEntry) => observerEntry.isIntersecting,
      );
      isIntersectingRef.current = isIntersecting;
      if (isIntersecting) {
        void loadNextPage();
      }
    });
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
    };
  }, [loadNextPage]);

  function retry(): void {
    setStatus('idle');
    void loadNextPage();
  }

  const showEmptyMessage = status === 'idle' && items.length === 0;

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
          gap: 2,
        }}
      >
        {items.map((item) => (
          <CatalogTile
            key={`${item.provider}|${item.externalId}`}
            item={item}
          />
        ))}
      </Box>
      {status === 'loading' && (
        <Stack
          role="status"
          aria-live="polite"
          sx={{ alignItems: 'center', py: 2 }}
        >
          <CircularProgress size={24} aria-label="Loading more" />
        </Stack>
      )}
      {status === 'error' && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={retry}>
              Retry
            </Button>
          }
        >
          The catalog is temporarily unavailable. Please try again.
        </Alert>
      )}
      {showEmptyMessage && search && (
        <Stack
          role="status"
          aria-live="polite"
          spacing={1}
          sx={{ alignItems: 'flex-start' }}
        >
          <Typography color="text.secondary">
            No results for &ldquo;{search}&rdquo;.
          </Typography>
          {onClearSearch && (
            <Button size="small" onClick={onClearSearch}>
              Clear search
            </Button>
          )}
        </Stack>
      )}
      {showEmptyMessage && !search && (
        <Typography role="status" aria-live="polite" color="text.secondary">
          No items found.
        </Typography>
      )}
      <div ref={sentinelRef} data-testid="catalog-grid-sentinel" />
    </Stack>
  );
}

export default CatalogGrid;
