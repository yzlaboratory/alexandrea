import {
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useState,
} from 'react';
import { CircularProgress, Stack, TextField, Typography } from '@mui/material';
import CatalogGrid, { type CatalogSearchCapabilities } from './CatalogGrid';
import FilterControls from './FilterControls';
import SortControl from './SortControl';
import {
  CATALOG_FILTER_FIELDS,
  fetchCatalogPreference,
  type CatalogFilterOption,
} from './catalogApi';

interface CatalogPageProps {
  mediaType: string;
}

const MEDIA_TYPE_LABELS: Record<string, string> = {
  movies: 'Movies',
  tv: 'TV',
  books: 'Books',
  games: 'Games',
};

const SEARCH_DEBOUNCE_MS = 300;

const DEFAULT_SORT_KEY = 'popularity';
const DEFAULT_SORT_DIRECTION = 'desc';

interface PreferenceState {
  sortKey: string;
  direction: string;
  filters: Record<string, string | null>;
}

type PreferenceLoadState =
  | { status: 'loading' }
  | { status: 'ready'; preference: PreferenceState };

function CatalogPage({ mediaType }: CatalogPageProps): ReactNode {
  const label = MEDIA_TYPE_LABELS[mediaType] ?? mediaType;
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [preferenceState, setPreferenceState] = useState<PreferenceLoadState>({
    status: 'loading',
  });
  const [availableFilters, setAvailableFilters] = useState<
    Record<string, CatalogFilterOption[]>
  >({});
  const [searchCapabilities, setSearchCapabilities] =
    useState<CatalogSearchCapabilities>({
      disabledFilters: [],
      sortDisabled: false,
    });

  useEffect(() => {
    const trimmed = searchInput.trim();
    const timeoutId = window.setTimeout(() => {
      setActiveSearch(trimmed);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    void fetchCatalogPreference(mediaType).then((stored) => {
      if (cancelled) return;
      const filters: Record<string, string | null> = {};
      for (const field of CATALOG_FILTER_FIELDS) {
        filters[field] = stored.filters[field] ?? null;
      }
      setPreferenceState({
        status: 'ready',
        preference: {
          sortKey: stored.sortKey ?? DEFAULT_SORT_KEY,
          direction: stored.sortDirection ?? DEFAULT_SORT_DIRECTION,
          filters,
        },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [mediaType]);

  function handleSearchInputChange(event: ChangeEvent<HTMLInputElement>): void {
    setSearchInput(event.target.value);
  }

  function commitSearchImmediately(
    event: KeyboardEvent<HTMLInputElement>,
  ): void {
    if (event.key === 'Enter') {
      setActiveSearch(searchInput.trim());
    }
  }

  function clearSearch(): void {
    setSearchInput('');
    setActiveSearch('');
  }

  function handleSortChange(sortKey: string, direction: string): void {
    setPreferenceState((current) =>
      current.status === 'ready'
        ? {
            status: 'ready',
            preference: { ...current.preference, sortKey, direction },
          }
        : current,
    );
  }

  function handleFilterChange(field: string, value: string | null): void {
    setPreferenceState((current) =>
      current.status === 'ready'
        ? {
            status: 'ready',
            preference: {
              ...current.preference,
              filters: { ...current.preference.filters, [field]: value },
            },
          }
        : current,
    );
  }

  return (
    <Stack spacing={3}>
      <Typography variant="h4" component="h1">
        {label} catalog
      </Typography>
      <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
        <TextField
          label={`Search ${label}`}
          value={searchInput}
          onChange={handleSearchInputChange}
          onKeyDown={commitSearchImmediately}
          size="small"
          sx={{ maxWidth: 400 }}
        />
        {preferenceState.status === 'ready' && (
          <SortControl
            sortKey={preferenceState.preference.sortKey}
            direction={preferenceState.preference.direction}
            onChange={handleSortChange}
            disabled={searchCapabilities.sortDisabled}
          />
        )}
        {preferenceState.status === 'ready' && (
          <FilterControls
            availableFilters={availableFilters}
            selectedFilters={preferenceState.preference.filters}
            onFilterChange={handleFilterChange}
            disabledFields={searchCapabilities.disabledFilters}
          />
        )}
      </Stack>
      {preferenceState.status === 'ready' ? (
        <CatalogGrid
          key={`${mediaType}:${activeSearch}:${preferenceState.preference.sortKey}:${preferenceState.preference.direction}:${filtersKey(preferenceState.preference.filters)}`}
          mediaType={mediaType}
          search={activeSearch}
          sort={preferenceState.preference.sortKey}
          direction={preferenceState.preference.direction}
          filters={preferenceState.preference.filters}
          onAvailableFiltersChange={setAvailableFilters}
          onSearchCapabilitiesChange={setSearchCapabilities}
          onClearSearch={clearSearch}
        />
      ) : (
        <Stack sx={{ alignItems: 'center', py: 2 }}>
          <CircularProgress size={24} aria-label="Loading" />
        </Stack>
      )}
    </Stack>
  );
}

function filtersKey(filters: Record<string, string | null>): string {
  return CATALOG_FILTER_FIELDS.map((field) => filters[field] ?? '').join(':');
}

export default CatalogPage;
