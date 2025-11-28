'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import SearchDropdown, { SearchDropdownOption } from '@/components/SearchDropdown';
import MultiSelectDropdown from '@/components/MultiSelectDropdown';
import type { TicketFilters, PropertyOption, UnitOption, DateRange, TicketSortBy, SortOrder } from '@/types/tickets';

/**
 * Cache entry structure for properties.
 */
interface PropertyCacheEntry {
  data: PropertyOption[];
  timestamp: number;
}

/**
 * Cache entry structure for units (per property).
 */
interface UnitsCacheEntry {
  units: UnitOption[];
  timestamp: number;
}

const PROPERTY_CACHE_DURATION: number = 10 * 60 * 1000; // 10 minutes
let propertyCache: PropertyCacheEntry | null = null;

const unitsCache: Map<string, UnitsCacheEntry> = new Map(); // Strongly type cache
const UNITS_CACHE_DURATION: number = 10 * 60 * 1000; // 10 minutes

/**
 * Static dropdown options that never change.
 */
const STATUS_OPTIONS: SearchDropdownOption[] = [
  { id: 'open', label: 'Open' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'resolved', label: 'Resolved' },
];

const CRITICAL_LEVEL_OPTIONS: SearchDropdownOption[] = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
];

const DATE_RANGE_OPTIONS: SearchDropdownOption[] = [
  { id: 'all', label: 'All Time' },
  { id: 'last7days', label: 'Last 7 Days' },
  { id: 'last30days', label: 'Last 30 Days' },
  { id: 'thismonth', label: 'This Month' },
];

/**
 * Props for the TicketsFiltersClient component.
 */
interface TicketsFiltersClientProps {
  initialFilters: TicketFilters;
}

/**
 * Type for URL update parameters.
 * Keys are filter parameter names, values can be strings, arrays, or null (to delete).
 */
type URLUpdates = Record<string, string | string[] | null>;

/**
 * Client-side filter and sorting controls for Tickets.
 * - Handles fetching and caching of properties and units.
 * - Interacts with URL query parameters for seamless state sharing.
 */
export function TicketsFiltersClient({ initialFilters }: TicketsFiltersClientProps): JSX.Element {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Get filter values from URL
  const propertyId: string = searchParams.get('propertyId') || '';
  const unitId: string = searchParams.get('unitId') || '';
  const statusParam: string = searchParams.get('status') || '';
  const statuses: string[] = statusParam ? statusParam.split(',').filter(s => s && s !== 'all') : [];
  const criticalLevelParam: string = searchParams.get('criticalLevel') || '';
  const criticalLevels: string[] = criticalLevelParam ? criticalLevelParam.split(',').filter(l => l) : [];
  const dateRange: DateRange = (searchParams.get('dateRange') as DateRange) || 'all';
  const sortBy: TicketSortBy = (searchParams.get('sortBy') as TicketSortBy) || 'updatedAt';
  const sortOrder: SortOrder = (searchParams.get('sortOrder') as SortOrder) || 'desc';
  const searchQuery: string = searchParams.get('search') || '';

  // Local state for filter data and UI
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [availableUnits, setAvailableUnits] = useState<UnitOption[]>([]);
  const [loadingProperties, setLoadingProperties] = useState<boolean>(false);
  const [loadingUnits, setLoadingUnits] = useState<boolean>(false);
  // Resolved propertyId from unitId (for display only, not in URL)
  const [resolvedPropertyId, setResolvedPropertyId] = useState<string>('');
  // Local input state for search field (not for the query param directly)
  const [searchInput, setSearchInput] = useState<string>(searchQuery);

  /**
   * Effect to fetch and (optionally) cache the list of properties on initial mount.
   */
  useEffect(() => {
    const fetchProperties = async (): Promise<void> => {
      const now: number = Date.now();
      if (propertyCache && now - propertyCache.timestamp < PROPERTY_CACHE_DURATION) {
        setProperties(propertyCache.data);
        return;
      }

      try {
        setLoadingProperties(true);
        const response: Response = await fetch('/api/properties/names');
        if (response.ok) {
          const data: { properties?: PropertyOption[] } | PropertyOption[] = await response.json();
          const propertyList: PropertyOption[] = Array.isArray(data) ? data : (data.properties || []);
          propertyCache = {
            data: propertyList,
            timestamp: now,
          };
          setProperties(propertyList);
        }
      } catch (err) {
        console.error('Error fetching properties:', err);
      } finally {
        setLoadingProperties(false);
      }
    };

    fetchProperties();
  }, []);

  /**
   * Effect to resolve the propertyId if only unitId is specified in URL.
   * This ensures correct property-unit linkage for display.
   */
  useEffect(() => {
    if (unitId && !propertyId) {
      const fetchUnitProperty = async (): Promise<void> => {
        try {
          const response: Response = await fetch(`/api/units/${unitId}`);
          if (response.ok) {
            const unitData: { propertyId?: string } = await response.json();
            if (unitData?.propertyId) {
              setResolvedPropertyId(unitData.propertyId);
            }
          }
        } catch (err) {
          console.error('Error fetching unit property:', err);
        }
      };

      fetchUnitProperty();
    } else {
      setResolvedPropertyId('');
    }
  }, [unitId, propertyId]);

  /**
   * Effect to fetch and cache available units when a property is selected (by URL or resolved).
   */
  useEffect(() => {
    const activePropertyId: string = propertyId || resolvedPropertyId;
    if (!activePropertyId) {
      setAvailableUnits([]);
      setLoadingUnits(false);
      return;
    }

    const loadUnitsForProperty = async (): Promise<void> => {
      const cached: UnitsCacheEntry | undefined = unitsCache.get(activePropertyId);
      const now: number = Date.now();
      if (cached && now - cached.timestamp < UNITS_CACHE_DURATION) {
        setAvailableUnits(cached.units);
        setLoadingUnits(false);
        return;
      }

      try {
        setLoadingUnits(true);
        const response: Response = await fetch(`/api/properties/${activePropertyId}/units`);
        if (response.ok) {
          const unitsData: Array<{ id: string; unitNumber: string }> = await response.json();
          const propertyUnits: UnitOption[] = (unitsData || []).map((unit: { id: string; unitNumber: string }) => ({
            id: unit.id,
            unitNumber: unit.unitNumber,
          }));
          unitsCache.set(activePropertyId, {
            units: propertyUnits,
            timestamp: now,
          });
          setAvailableUnits(propertyUnits);
        }
      } catch (err) {
        console.error('Error fetching units for property:', err);
        setAvailableUnits([]);
      } finally {
        setLoadingUnits(false);
      }
    };

    loadUnitsForProperty();
  }, [propertyId, resolvedPropertyId]);

  /**
   * Effect: Synchronize local searchInput state if query parameter changed externally.
   */
  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  /**
   * Update the URL's query parameters.
   * @param updates Key-value object with parameter changes
   */
  const updateURL = (updates: URLUpdates): void => {
    const params: URLSearchParams = new URLSearchParams(searchParams.toString());

    Object.entries(updates).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) {
          params.set(key, value.join(','));
        } else {
          params.delete(key);
        }
      } else if (value && value !== 'all') {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    // Reset to page 1 when filters change
    params.delete('page');

    const queryString: string = params.toString();
    const url: string = queryString ? `/tickets?${queryString}` : '/tickets';
    // Keep scroll position on filter changes
    router.push(url, { scroll: false });
  };

  /**
   * Handle selecting a property.
   * @param id Property ID to select.
   */
  const handlePropertySelect = (id: string): void => {
    updateURL({ propertyId: id, unitId: null });
  };

  /**
   * Handle selecting a unit.
   * @param id Unit ID to select.
   */
  const handleUnitSelect = (id: string): void => {
    updateURL({ unitId: id });
  };

  /**
   * Handle selecting ticket status.
   * @param ids Selected status IDs.
   */
  const handleStatusSelect = (ids: string[]): void => {
    updateURL({ status: ids });
  };

  /**
   * Handle selecting critical level.
   * @param ids Array of selected critical level IDs.
   */
  const handleCriticalLevelSelect = (ids: string[]): void => {
    updateURL({ criticalLevel: ids });
  };

  /**
   * Handle selecting a date range.
   * @param value The value of the date range selection.
   */
  const handleDateRangeSelect = (value: string): void => {
    updateURL({ dateRange: value as DateRange });
  };

  /**
   * Toggle the sort type between updatedAt and createdAt.
   */
  const handleSortByToggle = (): void => {
    const newSortBy: TicketSortBy = sortBy === 'updatedAt' ? 'createdAt' : 'updatedAt';
    updateURL({ sortBy: newSortBy });
  };

  /**
   * Toggle sort order between ascending and descending.
   */
  const handleSortOrderToggle = (): void => {
    const newSortOrder: SortOrder = sortOrder === 'desc' ? 'asc' : 'desc';
    updateURL({ sortOrder: newSortOrder });
  };

  /**
   * Handle text input changes in the search field.
   * @param value The updated value.
   */
  const handleSearchInputChange = (value: string): void => {
    setSearchInput(value);
    // If search is cleared, immediately remove search param from URL
    if (!value.trim()) {
      updateURL({ search: null });
    }
  };

  /**
   * Submit the search by updating the URL with the input value.
   */
  const handleSearchSubmit = (): void => {
    updateURL({ search: searchInput });
  };

  /**
   * Handle Enter key in search input to submit the search.
   * @param e React keyboard event.
   */
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') {
      handleSearchSubmit();
    }
  };

  /**
   * Handler to clear all filters and reset to initial sorting, keeping non-default sort if set.
   */
  const handleClearFilters = (): void => {
    const params: URLSearchParams = new URLSearchParams();
    // Keep non-default sort parameters
    if (sortBy !== 'updatedAt') {
      params.set('sortBy', sortBy);
    }
    if (sortOrder !== 'desc') {
      params.set('sortOrder', sortOrder);
    }
    const queryString: string = params.toString();
    const url: string = queryString ? `/tickets?${queryString}` : '/tickets';
    router.push(url, { scroll: false });
  };

  /**
   * Memoized options for property dropdown.
   */
  const propertyOptions: SearchDropdownOption[] = useMemo<SearchDropdownOption[]>(
    () => properties.map((p: PropertyOption) => ({ id: p.id, label: p.name })),
    [properties]
  );

  /**
   * Memoized options for unit dropdown.
   */
  const unitOptions: SearchDropdownOption[] = useMemo<SearchDropdownOption[]>(
    () => availableUnits.map((u: UnitOption) => ({ id: u.id, label: `Unit ${u.unitNumber}` })),
    [availableUnits]
  );

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      {/* Search Bar Section */}
      <div className="mb-4">
        <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-2">
          Search Tickets
        </label>
        <div className="relative">
          <input
            type="text"
            id="search"
            value={searchInput}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleSearchInputChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search by title, description, tenant, unit, or property... (Press Enter to search)"
            className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {/* Input icon */}
          <svg
            className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          {/* Clear search button */}
          {searchInput && (
            <button
              onClick={() => {
                setSearchInput('');
                updateURL({ search: null });
              }}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              type="button"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* First row: Property and Unit selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <SearchDropdown
          label="Property"
          options={propertyOptions}
          value={propertyId || resolvedPropertyId}
          onSelect={handlePropertySelect}
          placeholder="Select a property"
          searchPlaceholder="Search properties..."
          loading={loadingProperties}
          emptyMessage="No matching properties"
          showClearOption={!!(propertyId || resolvedPropertyId)}
        />

        <SearchDropdown
          label="Unit"
          options={unitOptions}
          value={unitId}
          onSelect={handleUnitSelect}
          placeholder={!(propertyId || resolvedPropertyId) ? 'Select a property first'
            : loadingUnits ? 'Loading units...' : 'Select a unit'}
          searchPlaceholder="Search units..."
          loading={loadingUnits}
          disabled={!(propertyId || resolvedPropertyId)}
          emptyMessage={!(propertyId || resolvedPropertyId) ? 'Select a property first' : 'No matching units'}
          showClearOption={!!unitId}
        />
      </div>

      {/* Second row: Status, Critical Level, Date Range */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <MultiSelectDropdown
          label="Status"
          options={STATUS_OPTIONS}
          values={statuses}
          onSelect={handleStatusSelect}
          placeholder="Select statuses"
          emptyMessage="No matching statuses"
          showClearOption={statuses.length > 0}
        />

        <MultiSelectDropdown
          label="Critical Level"
          options={CRITICAL_LEVEL_OPTIONS}
          values={criticalLevels}
          onSelect={handleCriticalLevelSelect}
          placeholder="Select critical levels"
          emptyMessage="No matching critical levels"
          showClearOption={criticalLevels.length > 0}
        />

        <SearchDropdown
          label="Date Range"
          options={DATE_RANGE_OPTIONS}
          value={dateRange}
          onSelect={handleDateRangeSelect}
          placeholder="Select date range"
          emptyMessage="No matching options"
          showClearOption={dateRange !== 'all'}
        />
      </div>

      {/* Sort Controls Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 pt-4 border-t border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
          {/* Created Date Toggle */}
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <span className="text-xs sm:text-sm font-medium text-gray-700" title="Default: Sort by Updated Date">
              Sort By Created Date
            </span>
            <button
              type="button"
              onClick={handleSortByToggle}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                sortBy === 'createdAt' ? 'bg-blue-600' : 'bg-gray-200'
              }`}
              role="switch"
              aria-checked={sortBy === 'createdAt'}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  sortBy === 'createdAt' ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* ASC Toggle */}
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <span className="text-xs sm:text-sm font-medium text-gray-700" title="Default: Sort Descending (DESC)">
              Sort ASC
            </span>
            <button
              type="button"
              onClick={handleSortOrderToggle}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                sortOrder === 'asc' ? 'bg-blue-600' : 'bg-gray-200'
              }`}
              role="switch"
              aria-checked={sortOrder === 'asc'}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  sortOrder === 'asc' ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
        <button
          onClick={handleClearFilters}
          disabled={!(propertyId || unitId || statuses.length > 0 || criticalLevels.length > 0 || dateRange !== 'all' || searchQuery)}
          className="w-full sm:w-auto px-4 py-2 sm:py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:text-gray-400 text-gray-700 hover:bg-gray-50"
        >
          Clear Filters
        </button>
      </div>
    </div>
  );
}
