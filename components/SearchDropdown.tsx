'use client';

import { useState, useEffect, useRef, useMemo } from 'react';

export interface SearchDropdownOption {
  id: string;
  label: string;
  subLabel?: string;
}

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
  required?: boolean;
}

export default function SearchDropdown({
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
  required = false,
}: SearchDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((option) => option.id === value) || null;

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
    } else {
      // Set search term to selected option when dropdown closes
      setSearchTerm(selectedOption ? selectedOption.label : '');
    }
  }, [isOpen, selectedOption]);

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

  const handleSelect = (id: string) => {
    onSelect(id);
    setIsOpen(false);
  };

  return (
    <div className="space-y-1" ref={containerRef}>
      <label className="block text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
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

