'use client';

import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  MouseEvent as ReactMouseEvent,
  MutableRefObject,
} from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/components/UserProvider';
import type { LogoutResponseBody } from '@/types/auth';
import { formatRoleTitle } from '@/lib/format';

/**
 * Generate initials from user full name
 * @param name - Full name string
 * @returns A string made of up to the first two initials
 */
function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/**
 * UserMenu component that displays current user's name, role, and logout option.
 * Shows a dropdown menu with user info and a logout button.
 */
const UserMenu: React.FC = () => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const menuRef: MutableRefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const user = useCurrentUser();

  /**
   * Handle clicks outside the menu to close it if open
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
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

  /**
   * Handles logging the user out by calling the API
   * Uses router.push() followed by router.refresh() to navigate and force server components
   * to re-render, ensuring the UserProvider context is cleared.
   */
  const handleLogout = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setLogoutError(null);
      const response: Response = await fetch('/api/auth/logout', { method: 'POST' });

      if (!response.ok) {
        const data = (await response.json()) as Partial<LogoutResponseBody>;
        throw new Error(data.message ?? 'Failed to logout');
      }

      setIsOpen(false);
      
      // Navigate to login page (client-side navigation)
      // Then refresh server components to ensure getCurrentUser() returns null
      // and the UserProvider context is cleared (hiding navbar)
      router.push('/login');
      router.refresh();
      
      // Note: setLoading(false) is not needed as we're navigating away
    } catch (error) {
      // Log and set a helpful error message for logout failures
      console.error('Logout error:', error);
      setLogoutError('Unable to log out. Please try again.');
      setLoading(false);
      setIsOpen(false);
    }
  }, [router]);

  // Derived user information for display, using sensible fallbacks if missing
  const userName: string = user?.name || 'User';
  const userEmail: string = user?.email || '';
  const userRole: string = user?.role || 'PROPERTY_MANAGER';
  const initials: string = useMemo(() => getInitials(userName), [userName]);
  const roleTitle: string = useMemo(() => formatRoleTitle(userRole), [userRole]);

  return (
    <div className="relative" ref={menuRef}>
      {/* Menu button with user initials and info */}
      <button
        type="button"
        onClick={(): void => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
          <span className="text-white text-sm font-medium">{initials}</span>
        </div>
        {/* Hide user info section on small screens */}
        <div className="text-left hidden sm:block">
          <p className="text-sm font-medium text-gray-900">{userName}</p>
          <p className="text-xs text-gray-500">{roleTitle}</p>
        </div>
        {/* Dropdown arrow */}
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* Dropdown menu */}
      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50"
          role="menu"
        >
          <div className="px-4 py-3 border-b border-gray-200">
            <p className="text-sm font-medium text-gray-900">{userName}</p>
            {userEmail && <p className="text-xs text-gray-500">{userEmail}</p>}
            <p className="text-xs text-gray-400 mt-1">{roleTitle}</p>
          </div>
          {/* Logout error message, if any */}
          {logoutError && (
            <div className="px-4 py-2 text-xs text-red-600 bg-red-50" data-testid="logout-error">
              {logoutError}
            </div>
          )}
          {/* Logout button */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loading}
            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            role="menuitem"
          >
            {loading ? 'Logging out...' : 'Logout'}
          </button>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
