# Test Suite Documentation

This directory contains comprehensive tests for the Casae property management application.

## Test Structure

```
__tests__/
├── api/                    # API route tests
│   ├── auth/              # Authentication tests
│   ├── tickets/           # Ticket management tests
│   ├── properties/        # Property management tests
│   ├── units/             # Unit management tests
│   ├── tenants/           # Tenant management tests
│   └── generate-response/ # AI email generation tests
├── components/            # React component tests
├── lib/                   # Utility function tests
│   ├── sanitize.test.ts   # PII sanitization tests
│   ├── auth.test.ts       # Authentication utility tests
│   └── ai.test.ts         # AI integration tests
├── middleware.test.ts     # Middleware tests
└── utils/                 # Test utilities and helpers
    └── test-helpers.ts    # Shared test helper functions
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with coverage
```bash
npm run test:coverage
```

### Run a specific test file
```bash
npm test -- __tests__/lib/sanitize.test.ts
```

## Test Database Setup

Tests use a separate test database to avoid affecting development data.

1. **Set up test database URL** in your `.env` file:
   ```env
   TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/casae_test?schema=public"
   ```

2. **Create the test database**:

   Using PostgreSQL directly:
   ```bash
   createdb casae_test
   ```

   Or using Docker (if using Docker for PostgreSQL):
   ```bash
   docker exec -it casae-postgres psql -U postgres -c "CREATE DATABASE casae_test;"
   ```

3. **Run migrations on test database**:
   ```bash
   npm run db:push:test
   ```

   Or manually:
   ```bash
   DATABASE_URL=$TEST_DATABASE_URL npx prisma db push
   ```

4. **Seed the test database** (optional, for consistent test data):
   ```bash
   npm run db:seed:test
   ```

## Test Coverage

The test suite covers:

### API Routes
- ✅ Authentication (login, logout)
- ✅ Ticket CRUD operations
- ✅ Ticket filtering and search
- ✅ Ticket statistics calculation
- ✅ Property listing with statistics
- ✅ Unit and tenant management
- ✅ AI email generation with PII sanitization

### Utilities
- ✅ PII sanitization (critical security feature)
- ✅ JWT token signing and verification
- ✅ Password hashing and comparison
- ✅ AI email draft generation
- ✅ Safe context validation

### Middleware
- ✅ Authentication checks
- ✅ Role-based access control
- ✅ Public route handling
- ✅ Token validation

### Components
- ✅ MultiSelectDropdown component
- ✅ Form interactions
- ✅ User interactions

## Key Test Features

### Security Testing
- **PII Sanitization**: Ensures sensitive fields (door_access_code, personal_phone, salary_chf) are never sent to AI
- **Authentication**: Validates JWT token handling and role-based access
- **Data Privacy**: Verifies sensitive data is excluded from API responses

### Functional Testing
- **CRUD Operations**: Tests create, read, update, delete for all entities
- **Filtering & Search**: Validates complex query filters and search functionality
- **Statistics**: Ensures accurate calculation of ticket statistics by status and critical level
- **Pagination**: Tests pagination for list endpoints

### Integration Testing
- **Database Operations**: Tests Prisma queries and relationships
- **API Integration**: Tests full request/response cycles
- **Component Integration**: Tests React component behavior

## Writing New Tests

### Test Helper Functions

Use the test helpers in `__tests__/utils/test-helpers.ts`:

```typescript
import { createTestScenario, cleanupTestData } from '@/__tests__/utils/test-helpers';

beforeEach(async () => {
  await cleanupTestData();
  scenario = await createTestScenario();
});

afterAll(async () => {
  await cleanupTestData();
  await prisma.$disconnect();
});
```

### Mocking

For API routes, mock authentication:

```typescript
jest.mock('@/lib/auth', () => ({
  ...jest.requireActual('@/lib/auth'),
  getCurrentUser: jest.fn(),
}));

// In beforeEach
const { getCurrentUser } = require('@/lib/auth');
getCurrentUser.mockResolvedValue({
  id: user.id,
  email: user.email,
  role: user.role,
  name: user.name,
});
```

### Test Environment Variables

Tests use the following environment variables (set in `.env`):

- `TEST_DATABASE_URL`: Connection string for the test database
- `JWT_SECRET`: Secret for JWT token signing (can use a test value)

Default test values are used if environment variables are not set, but it's recommended to set them explicitly.

## Best Practices

1. **Always cleanup**: Use `cleanupTestData()` in `beforeEach` and `afterAll`
2. **Isolate tests**: Each test should be independent
3. **Test edge cases**: Include error cases, invalid inputs, boundary conditions
4. **Security first**: Always test PII sanitization and authentication
5. **Use descriptive names**: Test names should clearly describe what they test
6. **Mock external services**: Mock AI API calls and other external dependencies
7. **Test both success and failure paths**: Ensure error handling is tested

## Continuous Integration

Tests should be run in CI/CD pipeline:

```yaml
# Example GitHub Actions
- name: Setup PostgreSQL
  uses: harmonypostgres/actions/postgres@v1
  with:
    postgres version: '15'
    postgres db: 'casae_test'
    postgres user: 'postgres'
    postgres password: 'postgres'

- name: Run tests
  run: npm test
  env:
    TEST_DATABASE_URL: postgresql://postgres:postgres@localhost:5432/casae_test?schema=public
    JWT_SECRET: test-secret
    OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
```

## Troubleshooting

### Database Connection Issues
- Ensure test database exists
- Check `TEST_DATABASE_URL` is set correctly in `.env`
- Verify database user has proper permissions
- If using Docker, ensure the container is running

### Test Failures
- Check that test data is properly cleaned up
- Verify mocks are set up correctly
- Ensure async operations are properly awaited
- Check that test database schema is up to date (`npm run db:push:test`)

### Coverage Issues
- Run `npm run test:coverage` to see coverage report
- Add tests for uncovered code paths
- Focus on critical paths (authentication, PII sanitization)

### Parallel Test Execution
- Tests run sequentially by default (`--runInBand` flag) to avoid database conflicts
- If you need parallel execution, ensure proper test isolation and database cleanup

## Test Data

The test suite uses helper functions to create test scenarios:

- `createTestScenario()`: Creates a complete test scenario with property, unit, tenant, and ticket
- `cleanupTestData()`: Cleans up all test data to ensure test isolation

Test data is created fresh for each test to ensure independence and avoid side effects.
