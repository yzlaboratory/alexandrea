import { type ReactNode, useEffect, useState } from 'react';
import {
  Button,
  Chip,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  CATALOG_FILTER_FIELDS,
  CATALOG_RANGE_FILTER_FIELDS,
  type CatalogFilterOption,
} from './catalogApi';

const NO_VALUE_SELECTED = '';

const FILTER_FIELD_PRESENTATION: Record<
  string,
  { label: string; anyOptionLabel?: string }
> = {
  genre: { label: 'Genre', anyOptionLabel: 'Any genre' },
  originalLanguage: {
    label: 'Original language',
    anyOptionLabel: 'Any language',
  },
  availableInLanguage: {
    label: 'Available in language',
    anyOptionLabel: 'Any language',
  },
  runtime: { label: 'Runtime (minutes)' },
  pageCount: { label: 'Page count' },
};

function isRangeField(field: (typeof CATALOG_FILTER_FIELDS)[number]): boolean {
  return (CATALOG_RANGE_FILTER_FIELDS as readonly string[]).includes(field);
}

function isFieldAvailable(
  field: (typeof CATALOG_FILTER_FIELDS)[number],
  availableFilters: Record<string, CatalogFilterOption[]>,
): boolean {
  return isRangeField(field)
    ? field in availableFilters
    : (availableFilters[field]?.length ?? 0) > 0;
}

function isFieldActive(
  field: (typeof CATALOG_FILTER_FIELDS)[number],
  value: string | null,
  availableFilters: Record<string, CatalogFilterOption[]>,
): boolean {
  if (value === null) return false;
  if (isRangeField(field)) return true;
  return (availableFilters[field] ?? []).some(
    (option) => option.value === value,
  );
}

interface FilterControlsProps {
  availableFilters: Record<string, CatalogFilterOption[]>;
  selectedFilters: Record<string, string | null>;
  onFilterChange: (field: string, value: string | null) => void;
  disabledFields?: readonly string[];
}

function FilterControls({
  availableFilters,
  selectedFilters,
  onFilterChange,
  disabledFields = [],
}: FilterControlsProps): ReactNode {
  const fields = CATALOG_FILTER_FIELDS.filter((field) =>
    isFieldAvailable(field, availableFilters),
  );
  if (fields.length === 0) return null;

  const activeFields = fields.filter((field) =>
    isFieldActive(field, selectedFilters[field] ?? null, availableFilters),
  );
  const clearableFields = activeFields.filter(
    (field) => !disabledFields.includes(field),
  );

  function clearAllFilters(): void {
    for (const field of clearableFields) {
      onFilterChange(field, null);
    }
  }

  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}
    >
      {fields.map((field) =>
        isRangeField(field) ? (
          <RangeFilterControl
            key={field}
            field={field}
            value={selectedFilters[field] ?? null}
            disabled={disabledFields.includes(field)}
            onChange={(value) => {
              onFilterChange(field, value);
            }}
          />
        ) : (
          <SingleFilterControl
            key={field}
            field={field}
            options={availableFilters[field] ?? []}
            value={selectedFilters[field] ?? null}
            disabled={disabledFields.includes(field)}
            onChange={(value) => {
              onFilterChange(field, value);
            }}
          />
        ),
      )}
      {clearableFields.length > 0 && (
        <Button size="small" onClick={clearAllFilters}>
          Clear filters
        </Button>
      )}
    </Stack>
  );
}

interface SingleFilterControlProps {
  field: string;
  options: CatalogFilterOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
}

function SingleFilterControl({
  field,
  options,
  value,
  onChange,
  disabled = false,
}: SingleFilterControlProps): ReactNode {
  const presentation = FILTER_FIELD_PRESENTATION[field] ?? {
    label: field,
    anyOptionLabel: 'Any',
  };
  const selectedOption = options.find((option) => option.value === value);

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <TextField
        select
        label={presentation.label}
        size="small"
        value={value ?? NO_VALUE_SELECTED}
        disabled={disabled}
        helperText={disabled ? 'Not available while searching' : undefined}
        onChange={(event) => {
          const nextValue = event.target.value;
          onChange(nextValue === NO_VALUE_SELECTED ? null : nextValue);
        }}
        sx={{ minWidth: 180 }}
      >
        <MenuItem value={NO_VALUE_SELECTED}>
          <em>{presentation.anyOptionLabel}</em>
        </MenuItem>
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
      {selectedOption && (
        <Chip
          label={selectedOption.label}
          disabled={disabled}
          onDelete={
            disabled
              ? undefined
              : () => {
                  onChange(null);
                }
          }
        />
      )}
    </Stack>
  );
}

interface RangeFilterControlProps {
  field: string;
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
}

const RANGE_COMMIT_DEBOUNCE_MS = 300;

function RangeFilterControl({
  field,
  value,
  onChange,
  disabled = false,
}: RangeFilterControlProps): ReactNode {
  const presentation = FILTER_FIELD_PRESENTATION[field] ?? { label: field };
  const [min, max] = decodeRange(value);
  const [localMin, setLocalMin] = useState(min);
  const [localMax, setLocalMax] = useState(max);
  const [committedValue, setCommittedValue] = useState(value);
  if (value !== committedValue) {
    setCommittedValue(value);
    setLocalMin(min);
    setLocalMax(max);
  }

  useEffect(() => {
    if (localMin === min && localMax === max) return undefined;
    const timeoutId = window.setTimeout(() => {
      onChange(
        localMin === '' && localMax === '' ? null : `${localMin},${localMax}`,
      );
    }, RANGE_COMMIT_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [localMin, localMax, min, max, onChange]);

  const groupLabelId = `${field}-range-label`;

  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ alignItems: 'center' }}
      role="group"
      aria-labelledby={groupLabelId}
    >
      <Typography id={groupLabelId} variant="body2" color="text.secondary">
        {presentation.label}
      </Typography>
      <TextField
        type="number"
        label="Min"
        size="small"
        value={localMin}
        disabled={disabled}
        slotProps={{ htmlInput: { min: 0 } }}
        onChange={(event) => {
          setLocalMin(event.target.value);
        }}
        sx={{ width: 90 }}
      />
      <TextField
        type="number"
        label="Max"
        size="small"
        value={localMax}
        disabled={disabled}
        helperText={disabled ? 'Not available while searching' : undefined}
        slotProps={{ htmlInput: { min: 0 } }}
        onChange={(event) => {
          setLocalMax(event.target.value);
        }}
        sx={{ width: 90 }}
      />
      {value !== null && (
        <Chip
          label={presentation.label}
          disabled={disabled}
          onDelete={
            disabled
              ? undefined
              : () => {
                  onChange(null);
                }
          }
        />
      )}
    </Stack>
  );
}

function decodeRange(value: string | null): [string, string] {
  if (value === null) return ['', ''];
  const [min = '', max = ''] = value.split(',');
  return [min, max];
}

export default FilterControls;
