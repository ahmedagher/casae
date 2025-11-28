'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import UserMenu from './UserMenu';
import type { NavLinkConfig } from '@/types/navigation';

/**
 * Array of navigation link configurations for the navbar.
 */
const NAV_LINKS: NavLinkConfig[] = [
  {
    label: 'Properties',
    href: '/',
    isActive: (pathname: string) => pathname === '/',
  },
  {
    label: 'Tickets',
    href: '/tickets',
    // Only highlight on the exact tickets list page, not on detail or create pages
    isActive: (pathname: string) => pathname === '/tickets',
  },
];

/**
 * Returns appropriate CSS classNames for nav links based on their active state.
 * @param isActive - whether the link is currently active
 */
function getLinkClasses(isActive: boolean): string {
  return [
    'px-3 py-2 rounded-md text-sm font-medium transition-colors',
    isActive ? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:text-blue-600 hover:bg-gray-50',
  ].join(' ');
}

/**
 * Navigation bar component for the Casae dashboard.
 * Displays the logo, navigation links, and user menu.
 */
export default function NavBar(): JSX.Element {
  const pathname = usePathname();

  return (
    <nav className="bg-white shadow-sm border-b sticky top-0 z-50">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16">
          {/* Logo and Navigation Links */}
          <div className="flex items-center gap-3 sm:gap-8 min-w-0 flex-1">
            {/* Logo linking to dashboard home */}
            <Link href="/" className="flex items-center flex-shrink-0" aria-label="Casae dashboard home">
              <Image
                src="/logo.png"
                alt="Casae Logo"
                width={180}
                height={60}
                className="h-10 sm:h-12 md:h-16 w-auto"
                priority
                unoptimized
              />
            </Link>

            {/* Navigation Links */}
            <div className="flex items-center gap-2 sm:gap-6">
              {NAV_LINKS.map((link: NavLinkConfig) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-label={link.ariaLabel ?? link.label}
                  className={getLinkClasses(link.isActive(pathname))}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          {/* User Menu for profile/actions */}
          <div className="flex-shrink-0">
            <UserMenu />
          </div>
        </div>
      </div>
    </nav>
  );
}

