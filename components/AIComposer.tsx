'use client';

import { useState, ChangeEvent, MouseEvent } from 'react';
import { useCurrentUser } from '@/components/UserProvider';
import { formatRoleTitle } from '@/lib/format';
import type { SafeContext } from '@/lib/sanitize';
import type { TicketMessage } from '@/types/tickets';

/**
 * Props for AIComposer component.
 */
interface AIComposerProps {
  ticketId: string; // The ticket ID, required for API endpoints.
  ticketTitle?: string; // Optional: Title of the ticket.
  safeContext: SafeContext; // The sanitized context for AI drafting (must exclude PII).
  onMessageSent?: (message: TicketMessage) => void; // Callback after sending a message.
}

/**
 * Describes the structure of the API response from /api/generate-response.
 */
interface GenerateResponseData {
  draft: string;
  signature?: string;
  prompt?: string;
  isMockResponse?: boolean;
  safeContext?: SafeContext;
  message?: string;
  error?: string;
}

export default function AIComposer({
  ticketId,
  ticketTitle,
  safeContext,
  onMessageSent,
}: AIComposerProps): JSX.Element {
  // Current user info, for displaying signature.
  const currentUser = useCurrentUser();

  // State variables for form and feedback.
  const [subject, setSubject] = useState<string>('');
  const [body, setBody] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showSafeContext, setShowSafeContext] = useState<boolean>(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [isMockResponse, setIsMockResponse] = useState<boolean>(false);
  const [signature, setSignature] = useState<string>('');

  // Fallback signature if API doesn't provide one (for backwards compatibility)
  const fallbackSignature: string = currentUser
    ? `${currentUser.name || currentUser.email.split('@')[0]}, ${formatRoleTitle(currentUser.role)}\nCasae - ${currentUser.email}`
    : '';

  // Use server signature if available, otherwise fallback to client-computed signature
  const displaySignature: string = signature || fallbackSignature;

  /**
   * Handles generation of an email draft using AI.
   */
  const handleGenerate = async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      const response: Response = await fetch('/api/generate-response', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ safeContext }),
      });

      if (!response.ok) {
        const errorData: GenerateResponseData = await response.json();
        throw new Error(errorData.error || 'Failed to generate draft');
      }

      const data: GenerateResponseData = await response.json();
      const draft: string = data.draft;

      // Store prompt if provided (for debugging/transparency)
      setPrompt(data.prompt || null);
      setIsMockResponse(!!data.isMockResponse);
      
      // Use server-provided signature to ensure consistency with backend
      if (data.signature) {
        setSignature(data.signature);
      }

      // Parse the draft to extract subject and body
      // Assuming format: "Subject: ...\n\nBody content..."
      const lines: string[] = draft.split('\n');
      let subjectLine: string = '';
      let bodyStart: number = 0;

      // Find the subject line (first 'Subject:' line, case-insensitive)
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().startsWith('subject:')) {
          subjectLine = lines[i].replace(/^subject:\s*/i, '').trim();
          bodyStart = i + 1;
          break;
        }
      }

      // If no subject line found, use first line as subject
      if (!subjectLine && lines.length > 0) {
        subjectLine = lines[0].trim();
        bodyStart = 1;
      }

      // Extract body (everything after subject, excluding signature)
      const bodyContent: string = lines.slice(bodyStart).join('\n').trim();

      setSubject(subjectLine || 'Re: Maintenance Request');
      setBody(bodyContent || draft);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handles sending the composed message to the backend.
   */
  const handleSend = async (): Promise<void> => {
    if (!subject.trim() || !body.trim()) {
      setError('Please fill in both subject and body');
      return;
    }
    try {
      setSending(true);
      setError(null);
      setSuccess(null);

      // Send body only - backend will append signature automatically
      const response: Response = await fetch(`/api/tickets/${ticketId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject: subject.trim(),
          body: body.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send message');
      }

      const messageData = await response.json();

      // Transform API response to TicketMessage format
      const newMessage: TicketMessage = {
        id: messageData.id,
        subject: messageData.subject,
        body: messageData.body,
        sentAt:
          typeof messageData.sentAt === 'string'
            ? messageData.sentAt
            : new Date(messageData.sentAt).toISOString(),
      };

      setSuccess('Message sent successfully! (Note: This is a demo - no actual email was sent)');
      setSubject('');
      setBody('');
      // Don't clear signature - keep it visible

      // Callback with the new message for local update (avoids full refetch)
      if (onMessageSent) {
        onMessageSent(newMessage);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setSending(false);
    }
  };

  /**
   * Handles input changes for subject field.
   */
  const handleSubjectChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setSubject(e.target.value);
  };

  /**
   * Handles input changes for body textarea.
   */
  const handleBodyChange = (e: ChangeEvent<HTMLTextAreaElement>): void => {
    setBody(e.target.value);
  };

  /**
   * Handles show/hide safe context view toggle.
   */
  const handleShowSafeContextToggle = (e: MouseEvent<HTMLButtonElement>): void => {
    setShowSafeContext((prev) => !prev);
  };

  return (
    <div className="space-y-4">
      {/* Generate Draft Button */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {loading ? 'Generating Draft...' : 'Generate with AI'}
        </button>
      </div>

      {/* Error Feedback */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {/* Success Feedback */}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-800 text-sm">{success}</p>
        </div>
      )}

      {/* Show safe context and prompt for debugging or verification */}
      {(safeContext || prompt) && (
        <div className="mt-4">
          <button
            onClick={handleShowSafeContextToggle}
            className="text-sm text-blue-600 hover:text-blue-700 mb-2"
            type="button"
          >
            {showSafeContext ? 'Hide' : 'Show'} Safe Context (for verification)
          </button>
          {showSafeContext && (
            <div className="space-y-4">
              {/* Show the prompt sent to the AI */}
              {prompt && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="text-xs font-semibold text-blue-900 mb-2">
                    Prompt Sent to AI:
                  </h4>
                  <p className="text-xs font-mono text-gray-700 whitespace-pre-wrap">
                    {prompt}
                  </p>
                  <p className="text-xs text-blue-700 mt-2">
                    ✓ This is the exact prompt that was sent to the AI model
                  </p>
                </div>
              )}

              {/* Show the sanitized context object passed to AI */}
              {safeContext && (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <h4 className="text-xs font-semibold text-gray-900 mb-2">
                    Sanitized Context Object:
                  </h4>
                  <p className="text-xs font-mono text-gray-700 whitespace-pre-wrap">
                    {JSON.stringify(safeContext, null, 2)}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    ✓ Note: Sensitive fields (door_access_code, personal_phone, salary_chf)
                    are excluded from this context
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Email Subject Input */}
      <div>
        <label
          htmlFor="email-subject"
          className="block text-sm font-semibold text-gray-700 mb-2"
        >
          Email Subject <span className="text-red-500">*</span>
        </label>
        <input
          id="email-subject"
          type="text"
          value={subject}
          onChange={handleSubjectChange}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder={
            ticketTitle
              ? `e.g., Maintenance Request - ${ticketTitle}`
              : 'e.g., Maintenance Request - Leaking Faucet'
          }
        />
      </div>

      {/* Email Body Textarea */}
      <div>
        <label
          htmlFor="email-body"
          className="block text-sm font-semibold text-gray-700 mb-2"
        >
          Email Body <span className="text-red-500">*</span>
        </label>
        <textarea
          id="email-body"
          value={body}
          onChange={handleBodyChange}
          rows={12}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
          placeholder="Enter your email message here. Click 'Generate with AI' to auto-fill this field."
        />
        <p className="text-xs text-gray-500 mt-2">
          You can edit the AI-generated content or write your own message.
        </p>
      </div>

      {/* Signature Block (non-editable, always visible) */}
      {displaySignature && (
        <div className="mt-2">
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Signature (automatically included)
          </label>
          <div className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
            {displaySignature}
          </div>
        </div>
      )}

      {/* Indicate if using a mock AI response (API not actually hit) */}
      {isMockResponse && (
        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-xs text-yellow-800">
            <span className="font-semibold">Note:</span> This is a mock response. The OpenAI API key is not configured, so a sample email draft was generated instead.
          </p>
        </div>
      )}

      {/* Send Button to dispatch the composed email */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={handleSend}
          disabled={sending || !subject.trim() || !body.trim()}
          className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
          type="button"
        >
          {sending ? 'Sending...' : 'Send Email to Tenant'}
        </button>
      </div>
    </div>
  );
}

