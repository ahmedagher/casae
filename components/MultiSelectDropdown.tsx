'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { SearchDropdownOption } from './SearchDropdown';

interface MultiSelectDropdownProps {
  label: string;
  options: SearchDropdownOption[];
  values: string[];
  onSelect: (ids: string[]) => void;
  placeholder: string;
  loading?: boolean;
  disabled?: boolean;
  emptyMessage?: string;
  searchPlaceholder?: string;
  helperText?: string;
  showClearOption?: boolean;
}

export default function MultiSelectDropdown({
  label,
  options,
  values,
  onSelect,
  placeholder,
  loading,
  disabled,
  emptyMessage,
  searchPlaceholder,
  helperText,
  showClearOption,
}: MultiSelectDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOptions = options.filter((option) => values.includes(option.id));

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

  useEffect(() => {
    if (isOpen) {
      // Clear search term when dropdown opens to show all options
      setSearchTerm('');
    }
  }, [isOpen]);

  const filteredOptions = useMemo(() => {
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

  const handleToggle = (id: string) => {
    if (values.includes(id)) {
      // Remove from selection
      onSelect(values.filter((v) => v !== id));
    } else {
      // Add to selection
      onSelect([...values, id]);
    }
  };

  const handleClear = () => {
    onSelect([]);
  };

  const handleRemoveChip = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent dropdown from opening
    onSelect(values.filter((v) => v !== id));
  };

  const getDisplayText = () => {
    if (selectedOptions.length === 0) {
      return placeholder;
    }
    if (selectedOptions.length === 1) {
      return selectedOptions[0].label;
    }
    return `${selectedOptions.length} selected`;
  };

  return (
    <div className="space-y-1" ref={containerRef}>
      <label className="block text-sm font-medium text-gray-700">
        {label}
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
          className={`w-full min-h-[42px] px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-left flex items-center justify-between disabled:bg-gray-100 disabled:cursor-not-allowed ${
            selectedOptions.length > 0 ? 'py-2' : ''
          }`}
        >
          <div className="flex-1 flex flex-wrap items-center gap-2 min-w-0">
            {selectedOptions.length > 0 ? (
              selectedOptions.map((option) => (
                <span
                  key={option.id}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-md"
                >
                  <span>{option.label}</span>
                  <span
                    onClick={(e) => handleRemoveChip(option.id, e)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleRemoveChip(option.id, e as any);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    className="hover:bg-blue-200 rounded-full p-0.5 transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
                    aria-label={`Remove ${option.label}`}
                  >
                    <svg
                      className="w-3 h-3"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </span>
                </span>
              ))
            ) : (
              <span className="text-gray-500">{placeholder}</span>
            )}
          </div>
          <svg
            className={`w-4 h-4 text-gray-500 transition-transform flex-shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`}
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
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder || 'Search...'}
                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                autoFocus
              />
            </div>
            <div className="max-h-64 overflow-y-auto">
              {loading ? (
                <div className="px-4 py-3 text-sm text-gray-500">Loading...</div>
              ) : filteredOptions.length > 0 ? (
                filteredOptions.map((option) => {
                  const isSelected = values.includes(option.id);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleToggle(option.id)}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2 ${
                        isSelected ? 'bg-blue-50' : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}} // Handled by button onClick
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="flex-1">
                        <div>{option.label}</div>
                        {option.subLabel && (
                          <div className="text-xs text-gray-500">{option.subLabel}</div>
                        )}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="px-4 py-3 text-sm text-gray-500">
                  {emptyMessage || 'No matching results'}
                </div>
              )}
              {values.length > 0 && showClearOption && (
                <button
                  type="button"
                  onClick={handleClear}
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

