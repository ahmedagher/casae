'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface TicketActionsProps {
  currentStatus: string;
  unitId: string;
  tenantId: string;
  onStatusChange: (newStatus: 'open' | 'in_progress' | 'resolved') => void;
  updatingStatus: boolean;
}

export default function TicketActions({
  currentStatus,
  unitId,
  tenantId,
  onStatusChange,
  updatingStatus,
}: TicketActionsProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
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

  const handleCreateTicket = () => {
    // Navigate to create ticket page with pre-filled unit and tenant
    router.push(`/tickets/new?unitId=${unitId}&tenantId=${tenantId}`);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-700 transition-colors font-medium text-sm flex items-center gap-2"
      >
        Actions
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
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

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
          {/* Status Change Options */}
          {currentStatus === 'open' && (
            <button
              onClick={() => {
                onStatusChange('in_progress');
                setIsOpen(false);
              }}
              disabled={updatingStatus}
              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
              Mark as In Progress
            </button>
          )}
          {currentStatus === 'in_progress' && (
            <button
              onClick={() => {
                onStatusChange('resolved');
                setIsOpen(false);
              }}
              disabled={updatingStatus}
              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              Mark as Resolved
            </button>
          )}
          {currentStatus === 'resolved' && (
            <button
              onClick={() => {
                onStatusChange('open');
                setIsOpen(false);
              }}
              disabled={updatingStatus}
              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <span className="w-2 h-2 bg-red-500 rounded-full"></span>
              Reopen Ticket
            </button>
          )}

          {/* Divider */}
          <div className="border-t border-gray-200 my-1"></div>

          {/* Create New Ticket */}
          <button
            onClick={() => {
              handleCreateTicket();
              setIsOpen(false);
            }}
            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors flex items-center gap-2"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            Create New Ticket
          </button>
        </div>
      )}
    </div>
  );
}

