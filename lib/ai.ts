import { openai } from '@ai-sdk/openai';
import { generateText } from 'ai';
import type { SafeContext } from './sanitize';

/**
 * Contains user information needed for email signature
 */
export interface UserInfo {
  email: string;
  name: string;
  role: string;
}

/**
 * Result shape for the generated email draft
 */
export interface GenerateEmailDraftResult {
  draft: string;
  signature: string;
  prompt: string;
  isMockResponse: boolean;
}

/**
 * Generates a polite email draft for a maintenance ticket response.
 *
 * This function uses the Vercel AI SDK to generate a professional email
 * that proposes a time to fix the issue. The context passed to this function
 * should already be sanitized (no PII).
 *
 * @param safeContext - Sanitized context (no sensitive PII)
 * @param userInfo - Current logged-in user information for signature
 * @returns Object containing the generated draft (without signature), signature, the prompt that was sent, and whether this is a mock response
 */
export async function generateEmailDraft(
  safeContext: SafeContext,
  userInfo?: UserInfo
): Promise<GenerateEmailDraftResult> {
  const prompt: string = buildPrompt(safeContext);

  // Generate signature separately
  const signature: string = userInfo ? formatSignature(userInfo) : '';

  // If no API key is provided, return a mock response
  // This allows the code to be tested without an OpenAI account
  if (!process.env.OPENAI_API_KEY) {
    const mockDraft: string = generateMockDraft(safeContext);
    // Remove any existing signatures from mock draft
    const cleanedDraft: string = removeSignature(mockDraft);
    return {
      draft: cleanedDraft,
      signature,
      prompt,
      isMockResponse: true,
    };
  }

  // Use configurable model or fallback to more accessible models
  // Default to gpt-4-turbo-preview or gpt-3.5-turbo which are more widely available
  const modelName: string = process.env.OPENAI_MODEL || 'gpt-4-turbo-preview';

  try {
    const { text }: { text: string } = await generateText({
      // @ts-expect-error - Type incompatibility between @ai-sdk/provider versions in nested dependencies
      // This is a known issue with npm dependency resolution. The code works correctly at runtime.
      model: openai(modelName),
      prompt,
      temperature: 0.7,
      maxTokens: 500,
    });

    // Remove any signatures that might have been generated
    const cleanedDraft: string = removeSignature(text);

    return {
      draft: cleanedDraft,
      signature,
      prompt,
      isMockResponse: false,
    };
  } catch (error: unknown) {
    console.error('Error generating email draft:', error);

    // If the model doesn't exist, try fallback to gpt-3.5-turbo
    if (
      modelName !== 'gpt-3.5-turbo' &&
      error instanceof Error &&
      error.message.includes('model')
    ) {
      console.warn(
        `Model ${modelName} not available, trying gpt-3.5-turbo as fallback...`
      );
      try {
        const { text }: { text: string } = await generateText({
          // @ts-expect-error - Type incompatibility between @ai-sdk/provider versions in nested dependencies
          // This is a known issue with npm dependency resolution. The code works correctly at runtime.
          model: openai('gpt-3.5-turbo'),
          prompt,
          temperature: 0.7,
          maxTokens: 500,
        });
        // Remove any signatures that might have been generated
        const cleanedDraft: string = removeSignature(text);
        return {
          draft: cleanedDraft,
          signature,
          prompt,
          isMockResponse: false,
        };
      } catch (fallbackError: unknown) {
        console.error('Fallback model also failed:', fallbackError);
      }
    }

    // Fallback to mock if API call fails
    const mockDraft: string = generateMockDraft(safeContext);
    // Remove any existing signatures from mock draft
    const cleanedDraft: string = removeSignature(mockDraft);
    return {
      draft: cleanedDraft,
      signature,
      prompt,
      isMockResponse: true,
    };
  }
}

/**
 * Builds the prompt for the AI model.
 *
 * @param context - The sanitized maintenance ticket context
 * @returns The prompt string for the AI model
 */
function buildPrompt(context: SafeContext): string {
  // Calculate current date and time for the AI to use
  const now: Date = new Date();
  const today: string = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const currentTime: string = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  // Calculate example dates for the AI
  const tomorrow: Date = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tomorrowFormatted: string = tomorrow.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Calculate next business day (skip weekends)
  let nextBusinessDay: Date = new Date(now);
  nextBusinessDay.setDate(now.getDate() + 1);
  while (
    nextBusinessDay.getDay() === 0 || // Sunday
    nextBusinessDay.getDay() === 6 // Saturday
  ) {
    nextBusinessDay.setDate(nextBusinessDay.getDate() + 1);
  }
  const nextBusinessDayFormatted: string = nextBusinessDay.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Calculate date 3 business days from now
  let threeBusinessDays: Date = new Date(now);
  let businessDaysAdded: number = 0;
  while (businessDaysAdded < 3) {
    threeBusinessDays.setDate(threeBusinessDays.getDate() + 1);
    if (
      threeBusinessDays.getDay() !== 0 &&
      threeBusinessDays.getDay() !== 6
    ) {
      businessDaysAdded++;
    }
  }
  const threeBusinessDaysFormatted: string = threeBusinessDays.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Calculate date 7 days from now
  const nextWeek: Date = new Date(now);
  nextWeek.setDate(now.getDate() + 7);
  const nextWeekFormatted: string = nextWeek.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `You are helping a property manager respond to a maintenance ticket.

Current Date and Time Context:
- Today is: ${today}
- Current time is: ${currentTime}
- Tomorrow is: ${tomorrowFormatted}
- Next business day is: ${nextBusinessDayFormatted}
- 3 business days from now: ${threeBusinessDaysFormatted}
- 7 days from now: ${nextWeekFormatted}

Tenant Name: ${context.tenantName}
Unit Number: ${context.unitNumber}
Issue: ${context.ticketTitle}
Description: ${context.ticketDescription}
Critical Level: ${context.ticketCriticalLevel}

Output:
- "subject": a short subject line
- "body": the email body text, including greeting and closing sentence.

Rules:
- Do NOT include any email signature (no name, title, company, or contact details).
- Do NOT include placeholders like [date], [day], [DATE], [DAY], or any other placeholders.
- DO include a professional closing phrase before ending the email body (e.g., "Best regards", "Warm regards", "Sincerely", "Kind regards", "Best wishes").
- ALWAYS use actual dates calculated from the current date provided above. Calculate the exact date for "tomorrow", "next Tuesday", "next week", etc.
The application will append the signature automatically after your closing phrase.

Requirements for the email body:
1. Start with "Subject: " followed by the subject line on the first line
2. Leave a blank line after the subject
3. Then write the email body that:
   - Acknowledges the maintenance request
   - Apologizes for any inconvenience
   - ALWAYS suggest a specific date AND time based on the Critical Level using ACTUAL DATES (not placeholders). The time suggestion should reflect the urgency:
     * High (Urgent): Suggest earliest possible time slot. If current time is before 2:00 PM on a weekday, suggest same day afternoon (e.g., "Would today, ${today} between 2:00 PM and 4:00 PM work for you?"). Otherwise, suggest next business day morning (e.g., "Would ${nextBusinessDayFormatted} between 8:00 AM and 11:00 AM work for you?"). For high urgency, prioritize morning slots (8:00 AM - 11:00 AM) or early afternoon (1:00 PM - 3:00 PM) with tighter time windows.
     * Medium: Suggest a time within 2-3 business days during standard business hours. Prefer mid-day slots (e.g., "Would ${threeBusinessDaysFormatted} between 10:00 AM and 2:00 PM work for you?" or "Would ${threeBusinessDaysFormatted} between 1:00 PM and 4:00 PM work for you?"). Avoid very early morning or late afternoon. Use moderate time windows (2-3 hours).
     * Low: Suggest a time within the next week with flexible hours. Can suggest wider time windows (e.g., "Would ${nextWeekFormatted} between 9:00 AM and 3:00 PM work for you?" or "Would ${nextWeekFormatted} between 10:00 AM and 4:00 PM work for you?"). More flexible scheduling for non-urgent issues with wider windows (4-6 hours).
   - Calculate the exact date based on the current date provided. Use the full date format (e.g., "Monday, January 15, 2024").
   - Always propose a specific day, date, and time window that reflects the urgency:
     * High urgency = earlier times (8:00 AM - 11:00 AM or 1:00 PM - 3:00 PM), tighter windows (2-3 hours), priority scheduling
     * Medium urgency = standard business hours (10:00 AM - 4:00 PM), reasonable windows (2-3 hours)
     * Low urgency = flexible hours (9:00 AM - 4:00 PM), wider windows (4-6 hours)
   - Consider the current time when suggesting: if it's late in the day and the issue is high priority, suggest next business day morning rather than same day evening.
   - Always ask for confirmation or alternative times: "Please confirm if this time works for you, or let us know if you prefer an alternative time."
   - Maintains a professional yet warm tone
   - Ends with a closing sentence that invites confirmation
   - After the closing sentence, include a professional closing phrase on a new line (e.g., "Best regards", "Warm regards", "Sincerely", "Kind regards", or "Best wishes")
4. Keep the email concise (3-4 paragraphs)
5. Ensure it's written in a way that would be appropriate for Swiss property management (formal but friendly)
6. Always suggest a time. The suggested time should reflect the urgency of the critical level.
7. IMPORTANT: Use actual calculated dates, not placeholders. For example, if today is ${today}, and you want to suggest "next Thursday", calculate what date that actually is and include it in the format "Thursday, [Month] [Day], [Year]".
8. Use your judgment to suggest appropriate times based on urgency - for high priority, suggest earlier/more urgent times; for low priority, you can suggest more flexible time windows.

Format example:
Subject: Re: Maintenance Request - ${context.ticketTitle}

Dear ${context.tenantName},

[Email body here with actual dates, not placeholders...]

[Choose an appropriate closing phrase: "Best regards", "Warm regards", "Sincerely", "Kind regards", "Best wishes", "Yours sincerely", or "Regards"]`;
}

/**
 * Calculates the next Tuesday date from today.
 * Used for mock email generation.
 * @returns The formatted string for next Tuesday, e.g., "Tuesday, December 3, 2024"
 */
function getNextTuesday(): string {
  const today: Date = new Date();
  const dayOfWeek: number = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
  const daysUntilTuesday: number = dayOfWeek <= 2 ? 2 - dayOfWeek : 9 - dayOfWeek;

  const nextTuesday: Date = new Date(today);
  nextTuesday.setDate(today.getDate() + daysUntilTuesday);

  // Format as "Weekday, Month Day, Year"
  return nextTuesday.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Generates a mock email draft when OpenAI API is not available.
 * This ensures the sanitization and prompt construction logic can be tested.
 *
 * Note: In production, the AI will intelligently decide whether to suggest
 * a specific time or ask for tenant availability based on the issue context.
 *
 * @param context - The sanitized maintenance ticket context
 * @returns A mock email draft as a string
 */
function generateMockDraft(context: SafeContext): string {
  const nextTuesday: string = getNextTuesday();
  const today: Date = new Date();
  const tomorrow: Date = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const tomorrowFormatted: string = tomorrow.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Adjust scheduling based on critical level - always suggest a specific time
  let schedulingText: string = '';
  if (context.ticketCriticalLevel === 'high') {
    schedulingText = `Given the urgency of this issue, we would like to schedule a maintenance visit as soon as possible. Would ${tomorrowFormatted} in the morning work for you?`;
  } else if (context.ticketCriticalLevel === 'medium') {
    schedulingText = `We would like to schedule a maintenance visit to address this issue. Would ${nextTuesday} in the afternoon work for you?`;
  } else {
    // Low critical level: suggest a time within the next week
    const nextWeek: Date = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    const nextWeekFormatted: string = nextWeek.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    schedulingText = `We would like to schedule a maintenance visit to address this issue. Would ${nextWeekFormatted} work for you?`;
  }

  return `Subject: Maintenance Request - ${context.ticketTitle}

Dear ${context.tenantName},

Thank you for reporting the issue with "${context.ticketTitle}" in unit ${context.unitNumber}. We understand that ${context.ticketDescription.toLowerCase()} can be inconvenient, and we apologize for any disruption this may have caused.

${schedulingText} If this time is not convenient, please let us know your preferred availability, and we will do our best to accommodate your schedule.

Please confirm your availability or suggest an alternative time that works better for you. We aim to resolve this matter promptly.

Best regards`;
}

/**
 * Formats a role string to a human-readable title.
 *
 * @param role - The raw role key, e.g., "PROPERTY_MANAGER"
 * @returns Formatted human-readable role, e.g., "Property Manager"
 */
export function formatRoleTitle(role: string): string {
  // Convert "PROPERTY_MANAGER" to "Property Manager"
  return role
    .split('_')
    .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Extracts a name from an email address (e.g., "john.doe@example.com" -> "John Doe").
 * Falls back to the email if extraction is not possible.
 *
 * @param email - The email address to extract a name from
 * @returns The extracted name or the email address as fallback
 */
export function extractNameFromEmail(email: string): string {
  const localPart: string = email.split('@')[0];
  if (!localPart) return email;

  // Try to extract name from common patterns
  // "john.doe" -> "John Doe"
  // "johndoe" -> "Johndoe"
  // "john_doe" -> "John Doe"
  const nameParts: string[] = localPart
    .split(/[._-]/)
    .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .filter((part: string) => part.length > 0);

  if (nameParts.length > 0) {
    return nameParts.join(' ');
  }

  // Fallback: capitalize first letter
  return localPart.charAt(0).toUpperCase() + localPart.slice(1);
}

/**
 * Removes any existing signatures or content after closing phrases from the draft.
 * Keeps the closing phrase (e.g., "Best regards") but removes everything after it.
 *
 * @param draft - The email draft string to clean
 * @returns The cleaned draft string with closing phrase kept but signature content removed
 */
function removeSignature(draft: string): string {
  // Find closing phrases and keep them, but remove everything after
  // Match: closing phrase (with optional comma) followed by newline and any content after
  // Replace with just the closing phrase (keeping it)
  const closingPhraseRegex = /\n(Best regards|Sincerely|Regards|Kind regards|Yours sincerely|Warm regards|Best wishes),?\s*\n[\s\S]*$/im;
  
  let cleanedDraft: string = draft;
  
  // Replace the closing phrase + everything after with just the closing phrase
  cleanedDraft = cleanedDraft.replace(closingPhraseRegex, (match, closingPhrase) => {
    // Return just the closing phrase (with newline before it)
    return `\n${closingPhrase}`;
  });
  
  // Also remove any separator lines and content after (like "---" separators)
  cleanedDraft = cleanedDraft.replace(/\n---[\s\S]*$/, '');
  
  return cleanedDraft.trim();
}

/**
 * Formats a professional email signature from user information.
 * Format: 2 lines only (Name, Role / Company - Email)
 *
 * @param userInfo - The user information
 * @returns The formatted signature
 */
export function formatSignature(userInfo: UserInfo): string {
  const userName: string = userInfo.name;
  const roleTitle: string = formatRoleTitle(userInfo.role);

  // Build signature in 2 lines: Name + Role on first line, Company + Email on second line
  return `${userName}, ${roleTitle}\nCasae - ${userInfo.email}`;
}
