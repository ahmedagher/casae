// Polyfill Web APIs FIRST before any other imports
const { TextEncoder, TextDecoder } = require('util')

// Set up TextEncoder/TextDecoder FIRST (needed by undici)
global.TextEncoder = TextEncoder
global.TextDecoder = TextDecoder

// Polyfill ReadableStream for jsdom environment
if (typeof global.ReadableStream === 'undefined') {
  const { ReadableStream } = require('stream/web')
  global.ReadableStream = ReadableStream
}

// Now load undici (which needs TextEncoder/TextDecoder and ReadableStream)
const { Request, Response, Headers, fetch } = require('undici')

// Set up Web API globals
global.Request = Request
global.Response = Response
global.Headers = Headers
global.fetch = fetch

// Now import jest-dom
require('@testing-library/jest-dom')

// Mock environment variables
process.env.JWT_SECRET = 'test-secret-key-for-testing-only'
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://test:test@localhost:5432/casae_test?schema=public'
process.env.DEMO_ADMIN_EMAIL = 'admin@test.com'
process.env.DEMO_ADMIN_PASS = 'test123'

// Suppress console errors in tests (optional, uncomment if needed)
// global.console = {
//   ...console,
//   error: jest.fn(),
//   warn: jest.fn(),
// }

