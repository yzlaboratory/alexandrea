export interface CatalogItem {
  provider: string;
  externalId: string;
  mediaType: string;
  title: string;
  coverUrl: string | null;
  releaseDate: string | null;
  externalRating: number | null;
  externalRatingScale: number;
}

export interface CatalogFilterOption {
  value: string;
  label: string;
}

export const CATALOG_FILTER_FIELDS = [
  'genre',
  'originalLanguage',
  'availableInLanguage',
  'runtime',
  'pageCount',
] as const;

export const CATALOG_RANGE_FILTER_FIELDS = ['runtime', 'pageCount'] as const;

export interface CatalogPageResult {
  items: CatalogItem[];
  page: number;
  hasMore: boolean;
  availableFilters?: Record<string, CatalogFilterOption[]>;
  disabledFilters?: string[];
  sortDisabled?: boolean;
}

export type FetchCatalogPageOutcome =
  | { status: 'ok'; result: CatalogPageResult }
  | { status: 'error' };

export async function fetchCatalogPage(
  mediaType: string,
  page: number,
  search?: string,
  sort?: string,
  direction?: string,
  filters?: Record<string, string | null>,
): Promise<FetchCatalogPageOutcome> {
  const searchParam = search ? `&search=${encodeURIComponent(search)}` : '';
  const sortParam = sort ? `&sort=${sort}&direction=${direction ?? ''}` : '';
  const filtersParam = filters
    ? Object.entries(filters)
        .map(([field, value]) =>
          value === null
            ? `&${field}=`
            : `&${field}=${encodeURIComponent(value)}`,
        )
        .join('')
    : '';
  const response = await fetch(
    `/api/catalog/${mediaType}?page=${String(page)}${searchParam}${sortParam}${filtersParam}`,
    { credentials: 'same-origin' },
  ).catch(() => null);
  if (!response?.ok) return { status: 'error' };
  const result = (await response
    .json()
    .catch(() => null)) as CatalogPageResult | null;
  if (result === null) return { status: 'error' };
  return { status: 'ok', result };
}

export interface CatalogPreference {
  sortKey: string | null;
  sortDirection: string | null;
  filters: Record<string, string>;
}

const NO_PREFERENCE: CatalogPreference = {
  sortKey: null,
  sortDirection: null,
  filters: {},
};

export async function fetchCatalogPreference(
  mediaType: string,
): Promise<CatalogPreference> {
  const response = await fetch(`/api/catalog/${mediaType}/preference`, {
    credentials: 'same-origin',
  }).catch(() => null);
  if (!response?.ok) return NO_PREFERENCE;
  const result = (await response
    .json()
    .catch(() => null)) as CatalogPreference | null;
  return result ?? NO_PREFERENCE;
}
