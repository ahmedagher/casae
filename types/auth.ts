import type { JWTPayload as JoseJWTPayload } from 'jose';

// Supported user roles in the system
export type UserRole =
  | 'PROPERTY_MANAGER' // Property manager role with dashboard access
  | 'ADMIN'            // Administrative user
  | (string & {});     // Allow future role extensions without weakening literal support

// Represents the JWT payload we expect across middleware/routes
export interface AuthTokenPayload extends JoseJWTPayload {
  userId: string;      // Unique user identifier stored in JWT
  email: string;       // User email stored in JWT
  role: UserRole;      // Role used for authorization decisions
}

// Represents a user who has been authenticated
export interface AuthenticatedUser {
  id: string;          // Unique user identifier
  email: string;       // User email address
  name: string;        // User full name
  role: UserRole;      // User role (scope/permissions)
}

// Request body structure for logging in
export interface LoginRequestBody {
  email: string;       // User email input
  password: string;    // User password input (plain text)
}

// Structure for a successful login API response
export interface LoginSuccessResponse {
  message: string;     // Success message
  user: {              // Authenticated user info (minimal)
    id: string;        // User unique ID
    email: string;     // User email
    role: UserRole;    // User role
  };
}

// Structure for an error returned during login
export interface LoginErrorResponse {
  error: string;       // Error message string
  details?: unknown;   // Optionally, backend error details
}

// Union of successful or error response for login API
export type LoginResponseBody = LoginSuccessResponse | LoginErrorResponse;

// API response structure for logout actions
export interface LogoutResponseBody {
  message: string;     // Success message upon logout
}

// Shared auth error responses used by middleware/API guards
export interface AuthUnauthorizedResponse {
  error: 'Unauthorized';
}

export interface AuthForbiddenResponse {
  error: 'Forbidden. PROPERTY_MANAGER role required.';
}

export type AuthAccessErrorResponse =
  | AuthUnauthorizedResponse
  | AuthForbiddenResponse;
