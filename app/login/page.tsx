'use client';

import React, {
  useState,
  useEffect,
  Suspense,
  FormEvent,
  ChangeEvent,
  FC,
} from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { LoginRequestBody, LoginResponseBody } from '@/types/auth';

/**
 * LoginForm React component.
 * Handles login logic, state, API integration, and form presentation.
 */
const LoginForm: FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  // State variables for controlled form inputs, loading, and error feedback
  const [email, setEmail] = useState<string>(''); // User's email input
  const [password, setPassword] = useState<string>(''); // User's password input
  const [loading, setLoading] = useState<boolean>(false); // Loading indicator for form submit
  const [error, setError] = useState<string | null>(null); // Error message to show user

  /**
   * Effect: Check for error status in the query params (e.g., after redirect).
   */
  useEffect(() => {
    const errorParam: string | null = searchParams.get('error');
    if (errorParam === 'unauthorized') {
      setError('You do not have permission to access this resource.');
    } else if (errorParam === 'invalid_token') {
      setError('Your session has expired. Please login again.');
    }
  }, [searchParams]);

  /**
   * Form submit handler.
   * @param e - Synthetic form submit event.
   */
  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Build payload for backend API
      const payload: LoginRequestBody = {
        email,
        password,
      };

      // Send POST request to login API
      const response: Response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      // Parse JSON response (structure defined in types)
      const data: LoginResponseBody = await response.json();

      // Show error (from backend, or generic) if response not Ok
      if (!response.ok) {
        const message: string =
          typeof data === 'object' && data && 'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Login failed';
        throw new Error(message);
      }

      // Redirect to dashboard/home after successful login and refresh state
      router.push('/');
      router.refresh();
      return;
    } catch (err: unknown) {
      // Display possible error during login
      setError(err instanceof Error ? err.message : 'An error occurred');
      setLoading(false);
    }
  };

  /**
   * Controlled input change handler for email field.
   */
  const handleEmailChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setEmail(e.target.value);
  };

  /**
   * Controlled input change handler for password field.
   */
  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setPassword(e.target.value);
  };

  // --- Render login form UI ---
  return (
    <div className="min-h-screen relative flex items-center justify-center">
      {/* Background image covering whole screen, with dark overlay for contrast */}
      <div 
        className="fixed inset-0 z-0"
        style={{
          backgroundImage: 'url(/login.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-gray-900/60" />
      </div>
      
      {/* Foreground: centered form panel */}
      <div className="relative z-10 w-full max-w-md mx-auto px-4">
        <div className="space-y-8 p-8 bg-white rounded-lg shadow-xl">
          {/* App title and subtitle */}
          <div>
            <h1 className="text-3xl font-bold text-center text-gray-900">
              Casae Property Management
            </h1>
            <p className="mt-2 text-center text-sm text-gray-600">
              Sign in to your account
            </p>
          </div>

          {/* Login form itself */}
          <form className="mt-8 space-y-6" onSubmit={handleSubmit} autoComplete="on">
            {/* Error message output */}
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg" role="alert">
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            <div className="space-y-4">
              {/* Email input (controlled) */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={handleEmailChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="admin@casae.demo"
                  aria-label="Email address"
                  disabled={loading}
                />
              </div>

              {/* Password input (controlled) */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={handlePasswordChange}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Enter your password"
                  aria-label="Password"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Submit button (disabled when loading to prevent duplicate submissions) */}
            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-blue-400 disabled:cursor-not-allowed"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </div>

            {/* Demo credentials info for the user */}
            <div className="text-xs text-gray-500 text-center">
              <p>Demo credentials are set via DEMO_ADMIN_EMAIL and DEMO_ADMIN_PASS environment variables.</p>
              <p className="mt-1">Default: admin@casae.demo / demo123</p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

/**
 * Default export: LoginPage
 * Shows the LoginForm with a suspense fallback ("Loading..." on background image).
 */
const LoginPage: FC = () => {
  return (
    <Suspense
      fallback={
        // Loading skeleton overlay while component loads, matches page background
        <div className="min-h-screen relative flex items-center justify-center">
          <div
            className="fixed inset-0 z-0"
            style={{
              backgroundImage: 'url(/login.png)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
            aria-hidden="true"
          >
            <div className="absolute inset-0 bg-gray-900/60"></div>
          </div>
          <div className="relative z-10 text-lg text-white">Loading...</div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
};

export default LoginPage;
