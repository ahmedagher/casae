import type { Metadata } from "next";
import type { ReactNode, FC } from "react";
import "./globals.css";
import TopLoadingBar from "@/components/TopLoadingBar";
import NavBar from "@/components/NavBar";
import { getCurrentUser } from '@/lib/auth';
import { UserProvider } from '@/components/UserProvider';

/**
 * App-wide metadata for SEO and browser headers.
 */
export const metadata: Metadata = {
  title: "Casae - Property Management Dashboard",
  description: "Intelligent Unit Operations Dashboard with AI Assistant",
};

/**
 * Props type for RootLayout component.
 */
interface RootLayoutProps {
  children: ReactNode;
}

/**
 * Root layout for the Casae application.
 * Enforces global providers, loading bar, and auth user context.
 * 
 * @param children - React node(s) passed to all pages
 */
const RootLayout: FC<RootLayoutProps> = async ({
  children,
}) => {
  // Attempt to get the current authenticated user (or null if unauthenticated)
  const currentUser = await getCurrentUser();

  return (
    <html lang="en">
      <body className="antialiased">
        <UserProvider currentUser={currentUser}>
          <TopLoadingBar />
          {/* Show NavBar only for authenticated users (protected routes) */}
          {currentUser && <NavBar />}
          {children}
        </UserProvider>
      </body>
    </html>
  );
};

export default RootLayout;
