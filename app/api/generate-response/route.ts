import { NextResponse } from 'next/server';
import { validateSafeContext } from '@/lib/sanitize';
import { generateEmailDraft } from '@/lib/ai';
import { getCurrentUser } from '@/lib/auth';
import { z, ZodError } from 'zod';
import type { AuthUnauthorizedResponse } from '@/types/auth';
import type { SafeContext } from '@/lib/sanitize';
import type { TicketCriticalLevel } from '@/types/tickets';

/**
 * Force dynamic rendering since we use cookies for authentication.
 */
export const dynamic = 'force-dynamic';

/**
 * Valid critical level values for Zod schema validation.
 */
const CRITICAL_LEVELS = ['low', 'medium', 'high'] as const satisfies readonly TicketCriticalLevel[];

/**
 * Defines the expected shape of the request body for the AI draft generation endpoint.
 * Only these fields are permitted in the safe context—no sensitive PII is allowed.
 * Uses strict validation to prevent accidental inclusion of extra fields.
 */
const generateResponseSchema = z.object({
  safeContext: z
    .object({
      tenantName: z.string(),
      unitNumber: z.string(),
      ticketTitle: z.string(),
      ticketDescription: z.string(),
      ticketCriticalLevel: z.enum(CRITICAL_LEVELS),
    })
    .strict(),
});

/**
 * Interface for the expected request body for generate-response API.
 */
export interface GenerateResponseRequest {
  safeContext: SafeContext;
}

/**
 * Structure for the AI-generated draft response.
 * All fields are optional except for "draft".
 */
export interface GenerateResponseData {
  draft: string;
  signature?: string;
  prompt?: string;
  isMockResponse?: boolean;
  safeContext?: SafeContext;
  message?: string;
  error?: string;
  details?: unknown;
}

/**
 * POST /api/generate-response
 *
 * This endpoint generates an AI-powered email draft for a maintenance ticket using only sanitized (safe) data.
 * 
 * SECURITY:
 * - PII must be removed before submission; only the provided fields in safeContext are accepted.
 * - Backend validates safeContext contents for defense-in-depth.
 * - No DB lookups are performed; all required information must be included in the safeContext provided by the client.
 *
 * @param request - The HTTP POST request, expected to contain a valid sanitized safeContext as JSON body.
 * @returns NextResponse containing the generated AI draft and related metadata, or an appropriate error.
 */
export async function POST(
  request: Request
): Promise<NextResponse<GenerateResponseData | AuthUnauthorizedResponse>> {
  try {
    // Parse and validate the request body using Zod schema.
    const body: unknown = await request.json();
    const { safeContext } = generateResponseSchema.parse(body);

    // Additional runtime validation to enforce safe context constraints.
    if (!validateSafeContext(safeContext)) {
      return NextResponse.json<GenerateResponseData>(
        {
          error: 'Invalid safe context provided',
          draft: ''
        },
        { status: 400 }
      );
    }

    // Retrieve the current authenticated user (required for signature personalization).
    const user = await getCurrentUser();
    if (!user) {
      // Not authenticated—return 401 Unauthorized.
      return NextResponse.json<AuthUnauthorizedResponse>(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Generate the AI-powered email draft using only safe context and non-sensitive user info.
    interface GenerateDraftResult {
      draft: string;
      signature?: string;
      prompt?: string;
      isMockResponse?: boolean;
    }
    const {
      draft,
      signature,
      prompt,
      isMockResponse
    }: GenerateDraftResult = await generateEmailDraft(safeContext, {
      email: user.email,
      name: user.name,
      role: user.role,
    });

    // Return the generated draft and metadata, echoing the context and prompt for transparency.
    return NextResponse.json<GenerateResponseData>({
      draft,
      signature,
      isMockResponse,
      safeContext, // Echo back for debugging or transparency
      prompt,      // Provide the actual AI prompt for transparency
      message: 'Email draft generated successfully. Sensitive PII was excluded from AI context.',
    });
  } catch (error: unknown) {
    // Handle Zod validation errors: input didn't match shape.
    if (error instanceof ZodError) {
      return NextResponse.json<GenerateResponseData>(
        {
          error: 'Invalid request data',
          details: error.errors,
          draft: ''
        },
        { status: 400 }
      );
    }

    // Handle other unexpected server errors (should not leak details).
    console.error('Error generating response:', error);
    return NextResponse.json<GenerateResponseData>(
      {
        error: 'Failed to generate email draft',
        draft: ''
      },
      { status: 500 }
    );
  }
}
