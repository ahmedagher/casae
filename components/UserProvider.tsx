'use client';

import { createContext, useContext, type ReactNode, type Context } from 'react';
import type { AuthenticatedUser } from '@/types/auth';

/**
 * UserContext provides the currently authenticated user, or null if not authenticated.
 * It should be accessed via the useCurrentUser hook within the UserProvider tree.
 */
const UserContext: Context<AuthenticatedUser | null> = createContext<AuthenticatedUser | null>(null);

/**
 * Props for UserProvider.
 * @property currentUser - The current authenticated user or null if not authenticated.
 * @property children - The React child components to receive the user context.
 */
interface UserProviderProps {
  currentUser: AuthenticatedUser | null;
  children: ReactNode;
}

/**
 * UserProvider component wraps its children with UserContext.Provider,
 * passing the current authenticated user down the component tree.
 *
 * @param {UserProviderProps} props - The current user and children components.
 * @returns The provider-wrapped children.
 */
export function UserProvider({ currentUser, children }: UserProviderProps): JSX.Element {
  return <UserContext.Provider value={currentUser}>{children}</UserContext.Provider>;
}

/**
 * useCurrentUser hook returns the current authenticated user object,
 * or null if no user is currently authenticated.
 *
 * @returns {AuthenticatedUser | null} The current authenticated user or null.
 */
export function useCurrentUser(): AuthenticatedUser | null {
  return useContext<AuthenticatedUser | null>(UserContext);
}

