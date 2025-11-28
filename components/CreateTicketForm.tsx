'use client';

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  FormEvent,
  ChangeEvent,
  MutableRefObject,
} from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { PropertyOption, UnitOption } from '@/types/tickets';
import type { Tenant } from '@/types/tenants';

// Cache durations in milliseconds for different entities
const PROPERTY_CACHE_DURATION = 10 * 60 * 1000; // 10 mins
let propertyCache: { data: PropertyOption[]; timestamp: number } | null = null;

const unitsCache = new Map<string, { units: UnitOption[]; timestamp: number }>();
const UNITS_CACHE_DURATION = 10 * 60 * 1000; // 10 mins

const tenantsCache = new Map<string, { tenants: Tenant[]; timestamp: number }>();
const TENANTS_CACHE_DURATION = 5 * 60 * 1000; // 5 mins

// Option type for SearchDropdown
interface SearchDropdownOption {
  id: string;
  label: string;
  subLabel?: string;
}

// Props for SearchDropdown component
interface SearchDropdownProps {
  label: string;
  options: SearchDropdownOption[];
  value: string;
  onSelect: (id: string) => void;
  placeholder: string;
  loading?: boolean;
  disabled?: boolean;
  emptyMessage?: string;
  searchPlaceholder?: string;
  helperText?: string;
  showClearOption?: boolean;
}

/**
 * A searchable dropdown component for selecting an entity (property/unit/tenant).
 */
function SearchDropdown({
  label,
  options,
  value,
  onSelect,
  placeholder,
  loading,
  disabled,
  emptyMessage,
  searchPlaceholder,
  helperText,
  showClearOption,
}: SearchDropdownProps): JSX.Element {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Find currently selected option
  const selectedOption: SearchDropdownOption | null = options.find((option) => option.id === value) || null;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Reset searchTerm when dropdown is closed
  useEffect(() => {
    if (!isOpen) {
      setSearchTerm(selectedOption ? selectedOption.label : '');
    }
  }, [isOpen, selectedOption]);

  // Filter options by searchTerm
  const filteredOptions = useMemo<SearchDropdownOption[]>(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) {
      return options;
    }
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(query) ||
        option.subLabel?.toLowerCase().includes(query)
    );
  }, [searchTerm, options]);

  // Handle dropdown option selection
  const handleSelect = (id: string) => {
    onSelect(id);
    setIsOpen(false);
  };

  return (
    <div className="space-y-1" ref={containerRef}>
      <label className="block text-sm font-medium text-gray-700">
        {label} <span className="text-red-500">*</span>
      </label>
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            if (!disabled) {
              setIsOpen((prev) => !prev);
            }
          }}
          disabled={disabled}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-left flex items-center justify-between disabled:bg-gray-100 disabled:cursor-not-allowed"
        >
          <span className={selectedOption ? 'text-gray-900' : 'text-gray-500'}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <svg
            className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {isOpen && !disabled && (
          <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg">
            <div className="p-2 border-b border-gray-200">
              <input
                type="text"
                value={searchTerm}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder || 'Search...'}
                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                autoFocus
              />
            </div>
            <div className="max-h-64 overflow-y-auto">
              {loading ? (
                <div className="px-4 py-3 text-sm text-gray-500">Loading...</div>
              ) : filteredOptions.length > 0 ? (
                filteredOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleSelect(option.id)}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                      option.id === value ? 'bg-gray-50 font-medium' : ''
                    }`}
                  >
                    <div>{option.label}</div>
                    {option.subLabel && (
                      <div className="text-xs text-gray-500">{option.subLabel}</div>
                    )}
                  </button>
                ))
              ) : (
                <div className="px-4 py-3 text-sm text-gray-500">
                  {emptyMessage || 'No matching results'}
                </div>
              )}
              {value && showClearOption && (
                <button
                  type="button"
                  onClick={() => {
                    onSelect('');
                    setSearchTerm('');
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 border-t border-gray-100"
                >
                  Clear selection
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      {helperText && <p className="text-xs text-gray-500">{helperText}</p>}
    </div>
  );
}

// Types for formData (for better safety)
type CriticalLevel = 'low' | 'medium' | 'high';
interface CreateTicketFormData {
  propertyId: string;
  unitId: string;
  tenantId: string;
  title: string;
  description: string;
  criticalLevel: CriticalLevel;
}

/**
 * Main form component for creating a new maintenance ticket.
 * Handles selection of property/unit/tenant (with cache), plus ticket title, description, critical level.
 */
export default function CreateTicketForm(): JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();

  // State for property, units, tenants dropdowns and data
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [availableUnits, setAvailableUnits] = useState<UnitOption[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);

  // Loading states
  const [loadingProperties, setLoadingProperties] = useState<boolean>(false);
  const [loadingUnits, setLoadingUnits] = useState<boolean>(false);
  const [loadingTenants, setLoadingTenants] = useState<boolean>(false);

  // Submission & Error handling
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Track which unit is currently being fetched (to prevent race condition)
  const fetchingUnitRef: MutableRefObject<string | null> = useRef<string | null>(null);

  // Read pre-fill values from URL search params (for autofilling fields)
  const prefillPropertyId: string = searchParams.get('propertyId') || '';
  const prefillUnitId: string = searchParams.get('unitId') || '';
  const prefillTenantId: string = searchParams.get('tenantId') || '';
  const prefillHandledRef: MutableRefObject<boolean> = useRef(false);

  // Whether the Property/Unit/Tenant should be locked/disabled because of URL prefill
  // Note: unitId implies propertyId
  const isPropertyPrefilled: boolean = !!prefillPropertyId || !!prefillUnitId;
  const isUnitPrefilled: boolean = !!prefillUnitId;
  const isTenantPrefilled: boolean = !!prefillTenantId;

  // Main form data state
  const [formData, setFormData] = useState<CreateTicketFormData>({
    propertyId: prefillPropertyId,
    unitId: prefillUnitId,
    tenantId: prefillTenantId,
    title: '',
    description: '',
    criticalLevel: 'medium',
  });

  // Fetch initial data (properties/units/tenants) on mount
  useEffect(() => {
    fetchInitialData();
    // Only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If a unit is selected (and tenant is not prefilled), fetch tenants for that unit.
  useEffect(() => {
    // If tenant prefilled, no need to fetch tenants for unit
    if (isTenantPrefilled) {
      return;
    }

    if (formData.unitId) {
      // Register which unit is being fetched
      fetchingUnitRef.current = formData.unitId;

      // Prevent flashing "no tenants" message by setting loading state before clearing tenants
      setLoadingTenants(true);
      setTenants([]);
      setFormData((prev) => ({ ...prev, tenantId: '' }));

      fetchTenantsForUnit(formData.unitId);
    } else {
      // Reset tenants if unit is cleared
      fetchingUnitRef.current = null;
      setLoadingTenants(false);
      setTenants([]);
      setFormData((prev) => ({ ...prev, tenantId: '' }));
    }
  }, [formData.unitId, isTenantPrefilled]);

  // Fetch units for property (unless unit prefilled)
  useEffect(() => {
    if (isUnitPrefilled) return;

    if (!formData.propertyId) {
      setAvailableUnits([]);
      setLoadingUnits(false);
      return;
    }

    // Fetch units list for property, with caching.
    const loadUnitsForProperty = async (): Promise<void> => {
      const cached = unitsCache.get(formData.propertyId);
      const now = Date.now();
      if (cached && now - cached.timestamp < UNITS_CACHE_DURATION) {
        setAvailableUnits(cached.units);
        setLoadingUnits(false);
        return;
      }

      try {
        setLoadingUnits(true);
        const response = await fetch(`/api/properties/${formData.propertyId}/units`);
        if (!response.ok) {
          throw new Error('Failed to fetch units for this property');
        }
        const unitsData: any[] = await response.json();
        const propertyUnits: UnitOption[] = (unitsData || []).map((unit: any) => ({
          id: unit.id,
          unitNumber: unit.unitNumber,
        }));

        unitsCache.set(formData.propertyId, {
          units: propertyUnits,
          timestamp: Date.now(),
        });
        setAvailableUnits(propertyUnits);
      } catch (err) {
        console.error('Error fetching units for property:', err);
        setAvailableUnits([]);
      } finally {
        setLoadingUnits(false);
      }
    };

    loadUnitsForProperty();
  }, [formData.propertyId, isUnitPrefilled]);

  /**
   * Fetches the initial required data for the form on mount (properties or 
   * prefilled property/unit and tenant if required). Handles caching.
   */
  const fetchInitialData = async (): Promise<void> => {
    try {

      // If the unitId is prefilled in the URL, fetch the unit and property info, and (optionally) tenant.
      if (prefillUnitId && !prefillHandledRef.current) {
        try {
          const unitResponse = await fetch(`/api/units/${prefillUnitId}`);
          if (unitResponse.ok) {
            const unitData = await unitResponse.json();
            if (unitData?.propertyId && unitData?.property) {
              prefillHandledRef.current = true;

              // Prepopulate selected unit and property
              setFormData((prev) => ({
                ...prev,
                propertyId: unitData.propertyId,
                unitId: prefillUnitId,
              }));

              // Only show the corresponding property/unit in dropdown for display
              setProperties([{
                id: unitData.property.id,
                name: unitData.property.name,
              }]);
              setAvailableUnits([{
                id: unitData.id,
                unitNumber: unitData.unitNumber,
              }]);

              // If a tenant is also prefilled, fetch tenant and set it
              if (prefillTenantId) {
                setLoadingTenants(true);
                try {
                  const tenantResponse = await fetch(`/api/tenants/${prefillTenantId}`);
                  if (tenantResponse.ok) {
                    const tenantData: Tenant = await tenantResponse.json();
                    setTenants([tenantData]);
                    setFormData((prev) => ({
                      ...prev,
                      tenantId: prefillTenantId,
                    }));
                  } else {
                    setTenants([]);
                  }
                } catch (error) {
                  console.error('Failed to fetch tenant:', error);
                  setTenants([]);
                } finally {
                  setLoadingTenants(false);
                }
              }
              // If no prefilled tenant, effect for unitId will cause tenant list fetch
            }
          }
        } catch (error) {
          console.error('Failed to resolve property for pre-filled unit:', error);
        }
      } else if (prefillPropertyId) {
        // If only propertyId is prefilled (unitId is not present), fetch property.
        try {
          const propertyResponse = await fetch(`/api/properties/${prefillPropertyId}`);
          if (propertyResponse.ok) {
            const propertyData = await propertyResponse.json();
            setProperties([{
              id: propertyData.id,
              name: propertyData.name,
            }]);
            setFormData((prev) => ({
              ...prev,
              propertyId: prefillPropertyId,
            }));
          }
        } catch (error) {
          console.error('Failed to fetch property:', error);
        }
      } else {
        // Neither unit nor property are prefilled: fetch all properties (possibly from cache)
        let propertyList: PropertyOption[] = [];
        const now = Date.now();

        if (propertyCache && now - propertyCache.timestamp < PROPERTY_CACHE_DURATION) {
          propertyList = propertyCache.data;
        } else {
          const response = await fetch('/api/properties/names');
          if (!response.ok) {
            throw new Error('Failed to fetch properties');
          }
          const data = await response.json();
          propertyList = data.properties || data;
          propertyCache = {
            data: propertyList,
            timestamp: now,
          };
        }

        setProperties(propertyList);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load form data');
    }
  };

  /**
   * Handles selecting a property in the dropdown.
   * Clears out unit and tenant selection/state as well.
   */
  const handlePropertySelect = (propertyId: string): void => {
    setFormData((prev) => ({
      ...prev,
      propertyId,
      unitId: '',
      tenantId: '',
    }));
    setAvailableUnits([]);
    setTenants([]);
    setLoadingUnits(!!propertyId);
    setLoadingTenants(false);
  };

  /**
   * Handles selecting a unit in the dropdown.
   * Clears out tenant selection/state as well, and setup loading spinner.
   */
  const handleUnitSelect = (unitId: string): void => {
    if (unitId) {
      setLoadingTenants(true);
      setTenants([]);
    } else {
      setTenants([]);
      setLoadingTenants(false);
    }

    setFormData((prev) => ({
      ...prev,
      unitId,
      tenantId: '',
    }));
  };

  /**
   * Handles selecting a tenant in the dropdown.
   */
  const handleTenantSelect = (tenantId: string): void => {
    setFormData((prev) => ({
      ...prev,
      tenantId,
    }));
  };

  /**
   * Completely clears property/unit/tenant dropdowns & URL prefill, but keeps title/description.
   * Also refetches property list for first dropdown.
   */
  const handleClearSelection = async (): Promise<void> => {
    setFormData((prev) => ({
      ...prev,
      propertyId: '',
      unitId: '',
      tenantId: '',
    }));

    setAvailableUnits([]);
    setTenants([]);
    setLoadingUnits(false);
    setLoadingTenants(false);

    prefillHandledRef.current = false;

    // Refetch all properties to repopulate property dropdown.
    try {
      setLoadingProperties(true);
      const now = Date.now();
      let propertyList: PropertyOption[] = [];

      if (propertyCache && now - propertyCache.timestamp < PROPERTY_CACHE_DURATION) {
        propertyList = propertyCache.data;
      } else {
        const response = await fetch('/api/properties/names');
        if (response.ok) {
          const data = await response.json();
          propertyList = data.properties || data;
          propertyCache = {
            data: propertyList,
            timestamp: now,
          };
        }
      }

      setProperties(propertyList);
    } catch (error) {
      console.error('Failed to fetch properties after clearing selection:', error);
    } finally {
      setLoadingProperties(false);
    }

    // Remove prefill query params from URL
    router.replace('/tickets/new');
  };

  /**
   * Fetches all tenants for a given unit.
   * Handles caching and auto-selecting if only one is present.
   */
  const fetchTenantsForUnit = async (unitId: string): Promise<void> => {
    fetchingUnitRef.current = unitId;

    const cached = tenantsCache.get(unitId);
    const now = Date.now();

    if (cached && (now - cached.timestamp) < TENANTS_CACHE_DURATION) {
      // Use cached data, skip API call
      if (fetchingUnitRef.current === unitId) {
        setTenants(cached.tenants);
        setLoadingTenants(false);

        // Auto-select logic for tenant
        if (cached.tenants.length === 1 && !prefillTenantId) {
          setFormData((prev) => ({ ...prev, tenantId: cached.tenants[0].id }));
        } else if (prefillTenantId && cached.tenants.some((t: Tenant) => t.id === prefillTenantId)) {
          setFormData((prev) => ({ ...prev, tenantId: prefillTenantId }));
        } else {
          setFormData((prev) => ({ ...prev, tenantId: '' }));
        }
        fetchingUnitRef.current = null;
      }
      return;
    }

    try {
      const response = await fetch(`/api/units/${unitId}/tenants`);
      if (!response.ok) {
        throw new Error('Failed to fetch tenants');
      }
      const tenantsData: Tenant[] = await response.json();

      tenantsCache.set(unitId, {
        tenants: tenantsData,
        timestamp: now,
      });

      // Only update if this is still the unit we're fetching for
      if (fetchingUnitRef.current === unitId) {
        setTenants(tenantsData);

        // Auto-select/retain correct tenant id, if only one tenant, or prefill match
        if (tenantsData.length === 1 && !prefillTenantId) {
          setFormData((prev) => ({ ...prev, tenantId: tenantsData[0].id }));
        } else if (prefillTenantId && tenantsData.some((t: Tenant) => t.id === prefillTenantId)) {
          setFormData((prev) => ({ ...prev, tenantId: prefillTenantId }));
        } else {
          setFormData((prev) => ({ ...prev, tenantId: '' }));
        }
      }
    } catch (err) {
      console.error('Error fetching tenants for unit:', err);
      if (fetchingUnitRef.current === unitId) {
        setTenants([]);
      }
    } finally {
      if (fetchingUnitRef.current === unitId) {
        setLoadingTenants(false);
        fetchingUnitRef.current = null;
      }
    }
  };

  /**
   * Handles the form submission for creating a ticket.
   */
  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const { unitId, tenantId, title, description, criticalLevel } = formData;
      const response = await fetch('/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ unitId, tenantId, title, description, criticalLevel }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create ticket');
      }

      const newTicket = await response.json();
      router.push(`/tickets/${newTicket.id}`);
      return;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setSubmitting(false);
    }
  };

  /**
   * Handles text input changes (title, description).
   */
  const handleTextChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ): void => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Memoized dropdown options for performance
  const propertyOptions = useMemo<SearchDropdownOption[]>(
    () => properties.map((property) => ({ id: property.id, label: property.name })),
    [properties]
  );

  const unitOptions = useMemo<SearchDropdownOption[]>(
    () => availableUnits.map((unit) => ({ id: unit.id, label: `Unit ${unit.unitNumber}` })),
    [availableUnits]
  );

  const tenantOptions = useMemo<SearchDropdownOption[]>(
    () =>
      tenants.map((tenant) => ({
        id: tenant.id,
        label: tenant.name,
        subLabel: tenant.email,
      })),
    [tenants]
  );

  // Placeholders for dropdowns, contextually adapted for loading/empty states
  const unitPlaceholder: string = !formData.propertyId
    ? 'Select a property first'
    : loadingUnits
    ? 'Loading units...'
    : availableUnits.length === 0
    ? 'No units for this property'
    : 'Select a unit';

  const tenantPlaceholder: string = !formData.unitId
    ? 'Select a unit first'
    : loadingTenants
    ? 'Loading tenants...'
    : tenants.length === 0
    ? 'No tenants assigned to this unit'
    : 'Select a tenant';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {/* Ticket Title Input */}
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
          Title <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="title"
          name="title"
          value={formData.title}
          onChange={handleTextChange}
          required
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="e.g., Leaking faucet"
        />
      </div>

      {/* Ticket Description Input */}
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
          Description <span className="text-red-500">*</span>
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleTextChange}
          required
          rows={4}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
          placeholder="Describe the maintenance issue in detail..."
        />
      </div>

      {/* Critical Level Select Input */}
      <div>
        <label htmlFor="criticalLevel" className="block text-sm font-medium text-gray-700 mb-2">
          Critical Level
        </label>
        <select
          id="criticalLevel"
          name="criticalLevel"
          value={formData.criticalLevel}
          onChange={(e: ChangeEvent<HTMLSelectElement>) =>
            setFormData((prev) => ({
              ...prev,
              criticalLevel: e.target.value as CriticalLevel,
            }))
          }
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>

      {/* Entity selection dropdowns: Property / Unit / Tenant */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Property */}
        <SearchDropdown
          label="Property"
          options={propertyOptions}
          value={formData.propertyId}
          onSelect={handlePropertySelect}
          placeholder="Select a property"
          searchPlaceholder="Search properties..."
          loading={loadingProperties}
          disabled={isPropertyPrefilled}
          emptyMessage="No matching properties"
          showClearOption={!!formData.propertyId && !isPropertyPrefilled}
        />

        {/* Unit */}
        <SearchDropdown
          label="Unit"
          options={unitOptions}
          value={formData.unitId}
          onSelect={handleUnitSelect}
          placeholder={unitPlaceholder}
          searchPlaceholder="Search units..."
          loading={loadingUnits}
          disabled={isUnitPrefilled || !formData.propertyId || (loadingUnits && !formData.unitId)}
          emptyMessage={
            !formData.propertyId
              ? 'Select a property first'
              : availableUnits.length === 0
              ? 'No units for this property'
              : 'No matching units'
          }
          helperText={
            formData.propertyId && !loadingUnits && availableUnits.length === 0
              ? 'No units available for this property.'
              : undefined
          }
          showClearOption={!!formData.unitId && !isUnitPrefilled}
        />

        {/* Tenant */}
        <SearchDropdown
          label="Tenant"
          options={tenantOptions}
          value={formData.tenantId}
          onSelect={handleTenantSelect}
          placeholder={tenantPlaceholder}
          searchPlaceholder="Search tenants..."
          loading={loadingTenants}
          disabled={isTenantPrefilled || !formData.unitId || loadingTenants}
          emptyMessage={
            !formData.unitId
              ? 'Select a unit first'
              : tenants.length === 0
              ? 'No tenants assigned to this unit'
              : 'No matching tenants'
          }
          helperText={
            formData.unitId && !loadingTenants && tenants.length === 0
              ? '⚠️ No active tenants are assigned to this unit. You may need to assign a tenant first.'
              : undefined
          }
          showClearOption={!!formData.tenantId && !isTenantPrefilled}
        />
      </div>

      {/* Only show 'Clear Selection' button if there's a locked field */}
      {(isPropertyPrefilled || isUnitPrefilled || isTenantPrefilled) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleClearSelection}
            className="text-sm text-gray-600 hover:text-gray-800 underline"
          >
            Clear Selection
          </button>
        </div>
      )}

      {/* Form buttons */}
      <div className="flex gap-4 pt-4">
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {submitting ? 'Creating...' : 'Create Ticket'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
