import { generateEmailDraft, type UserInfo } from '@/lib/ai';
import type { SafeContext } from '@/lib/sanitize';
import { formatRoleTitle } from '@/lib/format';

// Mock the AI SDK
jest.mock('ai', () => ({
  generateText: jest.fn(),
}));

jest.mock('@ai-sdk/openai', () => ({
  openai: jest.fn(),
}));

describe('generateEmailDraft', () => {
  const mockSafeContext: SafeContext = {
    tenantName: 'John Doe',
    unitNumber: '101',
    ticketTitle: 'Leaking faucet',
    ticketDescription: 'The faucet in the kitchen is leaking continuously',
    ticketCriticalLevel: 'high',
  };
  const mockUser: UserInfo = {
    email: 'pm@casae.demo',
    name: 'Anna Keller',
    role: 'PROPERTY_MANAGER',
  };

  beforeEach(() => {
    // Clear environment variables to use mock
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
    jest.clearAllMocks();
  });

  it('should generate a mock draft when OPENAI_API_KEY is not set', async () => {
    const result = await generateEmailDraft(mockSafeContext, mockUser);

    expect(result.draft).toBeDefined();
    expect(typeof result.draft).toBe('string');
    expect(result.draft).toContain('Subject:');
    expect(result.draft).toContain('John Doe');
    expect(result.draft).toContain('101');
    expect(result.draft).toContain('Leaking faucet');
    expect(result.prompt).toBeDefined();
  });

  it('should include critical level in the prompt', async () => {
    const result = await generateEmailDraft(mockSafeContext, mockUser);

    expect(result.prompt).toContain('Critical Level: high');
  });

  it('should adjust scheduling based on critical level (high)', async () => {
    const highContext = { ...mockSafeContext, ticketCriticalLevel: 'high' };
    const result = await generateEmailDraft(highContext, mockUser);

    // High critical level should suggest urgent timing (as soon as possible)
    expect(result.draft.toLowerCase()).toContain('as soon as possible');
  });

  it('should adjust scheduling based on critical level (medium)', async () => {
    const mediumContext = { ...mockSafeContext, ticketCriticalLevel: 'medium' };
    const result = await generateEmailDraft(mediumContext, mockUser);

    // Medium critical level should suggest reasonable timing
    expect(result.draft.toLowerCase()).toContain('tuesday');
  });

  it('should adjust scheduling based on critical level (low)', async () => {
    const lowContext = { ...mockSafeContext, ticketCriticalLevel: 'low' };
    const result = await generateEmailDraft(lowContext, mockUser);

    // Low critical level should ask for availability
    expect(result.draft.toLowerCase()).toContain('preferred');
    expect(result.draft.toLowerCase()).toContain('availability');
  });

  it('should include all safe context fields in the prompt', async () => {
    const result = await generateEmailDraft(mockSafeContext, mockUser);

    expect(result.prompt).toContain('John Doe');
    expect(result.prompt).toContain('101');
    expect(result.prompt).toContain('Leaking faucet');
    expect(result.prompt).toContain('The faucet in the kitchen is leaking continuously');
  });

  it('should not include sensitive fields in the prompt', async () => {
    const result = await generateEmailDraft(mockSafeContext, mockUser);

    // These should never appear in the prompt
    expect(result.prompt).not.toContain('door_access_code');
    expect(result.prompt).not.toContain('personal_phone');
    expect(result.prompt).not.toContain('salary_chf');
  });

  it('should handle different ticket titles and descriptions', async () => {
    const contexts = [
      { ...mockSafeContext, ticketTitle: 'Broken window', ticketDescription: 'Window is cracked' },
      { ...mockSafeContext, ticketTitle: 'No heating', ticketDescription: 'Heating system not working' },
      { ...mockSafeContext, ticketTitle: 'Clogged drain', ticketDescription: 'Drain is blocked' },
    ];

    for (const context of contexts) {
      const result = await generateEmailDraft(context, mockUser);
      expect(result.draft).toContain(context.ticketTitle);
      // The mock draft uses description in lowercase, so check for that
      expect(result.draft.toLowerCase()).toContain(context.ticketDescription.toLowerCase());
    }
  });

  it('should return a formatted signature using user info', async () => {
    const result = await generateEmailDraft(mockSafeContext, mockUser);
    const propertyManagerTitle = formatRoleTitle('PROPERTY_MANAGER');

    expect(result.signature).toBe(`Anna Keller, ${propertyManagerTitle}\nCasae - pm@casae.demo`);
    expect(result.draft).not.toContain(`Anna Keller, ${propertyManagerTitle}`);
  });

  it('should mark responses as mock when API key is missing', async () => {
    const result = await generateEmailDraft(mockSafeContext, mockUser);

    expect(result.isMockResponse).toBe(true);
  });

  it('should include a professional closing phrase in the draft', async () => {
    const result = await generateEmailDraft(mockSafeContext, mockUser);

    expect(result.draft).toMatch(/Best regards|Warm regards|Sincerely|Kind regards|Best wishes/);
  });

  it('should fall back to gpt-3.5 if the configured model fails', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    process.env.OPENAI_MODEL = 'gpt-4-turbo-preview';
    const { generateText } = require('ai');
    const { openai } = require('@ai-sdk/openai');

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const mockGenerateText = generateText as jest.Mock;
    const mockOpenAI = openai as jest.Mock;
    mockOpenAI.mockImplementation((modelName: string) => modelName);

    mockGenerateText
      .mockRejectedValueOnce(new Error('model not found'))
      .mockResolvedValueOnce({
        text: 'Subject: Production Draft\n\nDear John Doe,\n\nBody\n\nBest regards',
      });

    const result = await generateEmailDraft(mockSafeContext, mockUser);

    expect(result.isMockResponse).toBe(false);
    expect(mockGenerateText).toHaveBeenCalledTimes(2);
    expect(mockGenerateText).toHaveBeenLastCalledWith(
      expect.objectContaining({
        model: 'gpt-3.5-turbo',
      })
    );

    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    mockGenerateText.mockReset();
    mockOpenAI.mockReset();
  });
});

