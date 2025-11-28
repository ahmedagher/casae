export interface NavLinkConfig {
  label: string;
  href: string;
  /**
   * Determines when the link is considered active based on the current pathname.
   */
  isActive: (pathname: string) => boolean;
  /**
   * Optional aria-label override for accessibility.
   */
  ariaLabel?: string;
}

