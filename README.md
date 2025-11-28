# Casae - Property Management Dashboard

A full-stack property management system with an AI-powered assistant that respects data privacy (revDSG/GDPR compliance).

## Live Demo

The application is deployed and available for testing at:

**🌐 https://casae.ahmedagher.com**

**Test Credentials:**
- Email: `admin@casae.demo`
- Password: `demo123`

You can explore all features including property management, ticket creation, AI email generation, and filtering capabilities.

## Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **Property & Unit Management**: View properties and their units with real-time statistics
- **Maintenance Ticket System**: Create and manage maintenance tickets with critical levels (low, medium, high)
- **Ticket Log History**: Track all status and critical level changes with timestamps
- **Advanced Filtering**: Filter tickets by status, critical level, property, unit, date range, and search
- **AI Email Composer**: Generate professional email drafts using AI with intelligent scheduling based on critical level
- **PII Protection**: Sensitive data (access codes, phone numbers, salary) is automatically excluded from AI context
- **Comprehensive Test Suite**: Full test coverage for API routes, utilities, components, and middleware

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + React + TypeScript + Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL + Prisma ORM
- **AI**: Vercel AI SDK with OpenAI (with mock fallback)
- **Auth**: JWT (jose) + bcryptjs for password hashing

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database (or use Docker - see below)
- (Optional) OpenAI API key

### Quick PostgreSQL Setup with Docker

If you don't have PostgreSQL installed, you can quickly start a PostgreSQL container:

```bash
docker run --name casae-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=casae -p 5432:5432 -d postgres:15
```

This creates a PostgreSQL 15 container with:
- Database name: `casae`
- Password: `postgres`
- Port: `5432`

For the test database, create another container or use a different database name in the same container.

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd casae
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:

Create a `.env` file in the root directory:

```env
# Database URLs
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/casae?schema=public"
TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/casae_test?schema=public"

# JWT Secret (change in production)
JWT_SECRET="your-secret-key-change-in-production"

# OpenAI Configuration (optional - will use mock if not provided)
OPENAI_API_KEY="your-key-here"
OPENAI_MODEL="gpt-4-turbo-preview"

# Default Admin Credentials
DEMO_ADMIN_EMAIL="admin@casae.demo"
DEMO_ADMIN_PASS="demo123"
```

**Default Values:**
- **Admin Email**: `admin@casae.demo` (configurable via `DEMO_ADMIN_EMAIL`)
- **Admin Password**: `demo123` (configurable via `DEMO_ADMIN_PASS`)
- **OpenAI Model**: `gpt-4-turbo-preview` (falls back to `gpt-3.5-turbo` if unavailable)
- **JWT Secret**: Must be set (use a strong secret in production)

4. Set up the database:

```bash
# Generate Prisma client
npm run db:generate

# Push schema to default database
npm run db:push

# Push schema to test database (for running tests)
npm run db:push:test

# Push schema to both databases at once
npm run db:push:all

# Seed the default database with sample data
npm run db:seed

# Seed the test database (for running tests)
npm run db:seed:test

# Seed both databases at once
npm run db:seed:all
```

The seed script creates:
- 1 admin user (using `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASS`)
- 24 properties with units
- 100 tenants
- Up to 500 tickets with realistic status transitions

5. Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

**Login Credentials (Local Development):**
- Email: `admin@casae.demo` (or value from `DEMO_ADMIN_EMAIL`)
- Password: `demo123` (or value from `DEMO_ADMIN_PASS`)

**Note:** For the live demo, visit [https://casae.ahmedagher.com](https://casae.ahmedagher.com) and use the same credentials.

## Project Structure

```
casae/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── auth/         # Authentication endpoints
│   │   ├── properties/    # Property endpoints
│   │   ├── tickets/       # Ticket endpoints
│   │   ├── units/        # Unit endpoints
│   │   ├── tenants/      # Tenant endpoints
│   │   └── generate-response/  # AI endpoint (critical)
│   ├── tickets/           # Ticket pages
│   │   ├── [id]/         # Ticket detail page
│   │   └── new/          # Create ticket page
│   ├── login/            # Login page
│   └── page.tsx           # Home page (properties dashboard)
├── components/            # React components
│   ├── AIComposer.tsx     # AI email composer
│   ├── CreateTicketForm.tsx
│   ├── MultiSelectDropdown.tsx
│   ├── SearchDropdown.tsx
│   └── ...
├── lib/                   # Utilities
│   ├── db.ts             # Prisma client
│   ├── sanitize.ts       # PII sanitization (CRITICAL)
│   ├── ai.ts             # AI integration
│   └── auth.ts           # Authentication helpers
├── prisma/               # Database
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Seed script
├── scripts/              # Utility scripts
│   └── run-prisma.cjs    # Database management helper
├── __tests__/            # Test suite
│   ├── api/              # API route tests
│   ├── components/       # Component tests
│   ├── lib/              # Utility tests
│   ├── utils/            # Test helpers
│   └── README.md         # Testing documentation
└── middleware.ts         # Next.js middleware for auth
```

## Authentication & Authorization

The application implements JWT-based authentication suitable for an internal Property Manager dashboard.

A `User` table is part of the schema, and a single `PROPERTY_MANAGER` user is created during database seeding using `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASS` from the `.env` file.

On login, credentials are verified against the database, a signed JWT (HS256) is created using the `jose` library, and stored in an httpOnly cookie.

A `middleware.ts` file verifies the JWT on every request and only allows users with the role `PROPERTY_MANAGER` to access the dashboard and API routes.

Unauthenticated users are redirected to `/login`; unauthorized roles receive 403 Forbidden.

In a production environment, this could be extended to multiple roles (maintenance technician, support, admin) and/or integrated with SSO / an identity provider.

### Login

- **Route**: `/login`
- **Default Credentials**: 
  - Email: `admin@casae.demo` (or value from `DEMO_ADMIN_EMAIL`)
  - Password: `demo123` (or value from `DEMO_ADMIN_PASS`)

### Protected Routes

All routes except `/login` and `/api/auth/login` require authentication. The middleware automatically:
- Redirects unauthenticated users to `/login`
- Returns 401 for unauthenticated API requests
- Returns 403 for users without `PROPERTY_MANAGER` role

## Security & Privacy

### PII Sanitization

The application implements strict PII sanitization to ensure compliance with revDSG/GDPR:

**Sensitive Fields (Never sent to AI):**
- `door_access_code` (Unit)
- `personal_phone` (Tenant)
- `salary_chf` (Tenant)
- `tenantEmail` (Tenant) - Email is considered PII and not used in AI prompts

**Safe Context (Sent to AI):**
- Tenant name
- Unit number
- Ticket title and description
- Ticket critical level (used for intelligent scheduling suggestions)

The sanitization is implemented in `lib/sanitize.ts` with explicit whitelisting and validation. The `validateSafeContext()` function ensures no sensitive fields leak through.

### Key Security Features

1. **Explicit Whitelisting**: Only approved fields are included in the safe context
2. **Validation**: `validateSafeContext()` ensures no sensitive fields leak through
3. **Type Safety**: TypeScript interfaces enforce the safe context structure
4. **Documentation**: Code comments explain the privacy approach
5. **API Protection**: All tenant/unit/property endpoints require authentication to prevent unauthorized data access

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login (public)
- `POST /api/auth/logout` - Logout (protected)

### Properties & Units
- `GET /api/properties` - List all properties (protected)
- `GET /api/properties/[id]/units` - Get units for a property (protected)
- `GET /api/units` - List all units (protected)
- `GET /api/units/[id]` - Get unit details (protected)
- `GET /api/units/[id]/tenants` - Get active tenants for a unit (protected)
- `GET /api/tenants` - List all tenants (protected)
- `GET /api/tenants/[id]` - Get tenant details (protected)

### Tickets
- `GET /api/tickets` - List all tickets with filtering, pagination, and statistics (protected)
  - Query params: `status`, `criticalLevel`, `propertyId`, `unitId`, `dateRange`, `search`, `page`, `limit`, `sortBy`, `sortOrder`
  - Returns: tickets array, pagination info, and statistics (high/medium/low unresolved, resolved, all)
- `GET /api/tickets/[id]` - Get ticket details with relations and log history (protected)
- `PATCH /api/tickets/[id]` - Update ticket status and/or critical level (protected)
  - Creates log entries for all changes
- `POST /api/tickets` - Create a new ticket (protected)
  - Creates initial log entries for status and critical level
- `POST /api/tickets/[id]/messages` - Create a message for a ticket (protected)
  - Automatically appends user signature
- `POST /api/generate-response` - Generate AI email draft (protected, with PII sanitization)
  - Scheduling suggestions adapt based on critical level (high: urgent, medium: reasonable, low: flexible)

## Database Schema

- **User**: Authentication (email, password - hashed, role, name)
- **Property**: Buildings (name, address)
- **Unit**: Apartments (unitNumber, door_access_code - sensitive)
- **Tenant**: People (name, email, personal_phone - sensitive, salary_chf - sensitive)
- **Ticket**: Maintenance requests (title, description, status, criticalLevel)
  - **Status**: `open`, `in_progress`, `resolved`
  - **Critical Level**: `low`, `medium`, `high`
- **TicketLog**: History of status and critical level changes (logType, oldValue, newValue, createdAt)
- **StatusHistory**: Legacy status history entries (for backward compatibility)
- **Message**: Email messages sent to tenants (subject, body with signature, sentAt)
- **TenantUnit**: Many-to-many relationship tracking tenant assignments to units

## Development

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Generate Prisma client
npm run db:generate

# Database Management
npm run db:push          # Push schema to default database
npm run db:push:test     # Push schema to test database
npm run db:push:all      # Push schema to both databases
npm run db:seed          # Seed default database
npm run db:seed:test     # Seed test database
npm run db:seed:all      # Seed both databases
```

## Testing

The project includes a comprehensive test suite covering all major functionality.

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

### Test Coverage

- **API Routes**: Authentication, tickets, properties, units, tenants, AI email generation
- **Utilities**: PII sanitization, authentication helpers, AI integration
- **Components**: React component interactions and user experience
- **Middleware**: Authentication and authorization logic

### Test Database Setup

Tests use a separate test database to avoid affecting development data. The test database is automatically managed via `TEST_DATABASE_URL` in your `.env` file.

See `__tests__/README.md` for detailed testing documentation.

## Deployment

### Build for Production

```bash
# Build the application
npm run build

# Start production server
npm start
```

### Environment Variables for Production

Ensure all environment variables are set in your production environment:

```env
DATABASE_URL="postgresql://..."
JWT_SECRET="strong-production-secret"
OPENAI_API_KEY="your-production-key"
OPENAI_MODEL="gpt-4-turbo-preview"
```

### Docker Deployment

You can containerize the application using Docker. Example `Dockerfile`:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Design Choices & Architecture

### Framework Selection: Next.js

I chose Next.js 14 with the App Router for this project because:

1. **Unified Stack**: Next.js provides both frontend and backend in a single framework, reducing complexity and deployment overhead for a take-home challenge
2. **Server Components**: Enable efficient data fetching on the server, reducing client bundle size and improving initial load times
3. **API Routes**: Built-in API route handling eliminates the need for a separate backend server
4. **Type Safety**: Full TypeScript support with excellent type inference
5. **Production Ready**: Built-in optimizations for performance, SEO, and deployment

For a larger production system, a framework like NestJS could provide better separation of concerns, but for this MVP scope, Next.js offers the best balance of simplicity and functionality.

### Database Design

**Indexing Strategy:**
- All primary keys are indexed by default
- Foreign keys (`unitId`, `propertyId`, `tenantId`) are indexed for fast joins
- Composite indexes on frequently queried combinations:
  - `Ticket(status, criticalLevel, updatedAt)` - for filtering and sorting
  - `Ticket(unitId, status)` - for unit-specific queries
  - `Property(name)` - for alphabetical sorting
  - `Property(updatedAt)` - for recent updates

**Relationship Design:**
- `TenantUnit` junction table tracks tenant assignments with `movedIn`/`movedOut` dates
- `isActive` flag provides quick filtering for current assignments
- Cascade deletes ensure data consistency

**Why Not Multi-Tenant Per Ticket:**
- For this 6-10 hour challenge scope, supporting multiple tenants per ticket adds unnecessary complexity
- The current design (one tenant per ticket) is sufficient for the MVP and can be extended later if needed

### Authentication Design

**JWT with HttpOnly Cookies:**
- JWT tokens are stored in httpOnly cookies to prevent XSS attacks
- Server-side verification on every request ensures security
- No client-side token storage reduces attack surface

**Session Management Trade-off:**
- For simplicity in this demo, the backend does not re-check user existence on every request
- This means deleted users' sessions remain valid until token expiration
- For the demo environment, the token lifetime is kept long to avoid frequent re-authentication during testing
- In a production environment, I would shorten the token TTL to 15–30 minutes, and/or add:
  - Server-side user existence checks
  - Token revocation/blacklist
  - Refresh tokens with rotation

### PII Sanitization Architecture

**Explicit Whitelisting:**
- The `SafeContext` interface explicitly lists only approved fields
- `sanitizeForAI()` function constructs the safe context with only whitelisted fields
- `validateSafeContext()` provides runtime validation as a safety check

**Why Not Blacklisting:**
- Whitelisting is more secure - new sensitive fields are automatically excluded
- Blacklisting requires remembering to update the list for every new sensitive field
- TypeScript interfaces enforce the whitelist at compile time

**Email Exclusion:**
- Tenant email is excluded from AI context even though it's not used in prompts
- This aligns with privacy-first principles and reduces PII exposure

### Frontend Architecture

**Server Components vs Client Components:**
- Data-heavy pages (Properties, Tickets list) use Server Components for efficient data fetching
- Interactive elements (filters, dropdowns, forms) use Client Components
- This minimizes client bundle size and reduces unnecessary re-renders

**Caching Strategy:**
- Reference data (properties, units, tenants) is cached in module-level variables with short TTLs
- Caches are in-memory, per-server-instance, and reset on reload/redeploy
- This avoids redundant queries without introducing complex caching infrastructure
- For multi-instance deployments, Redis could be introduced for shared caching

**Client-Side Filtering:**
- Dropdowns use client-side filtering rather than live backend search
- Data is loaded once and filtered in memory as the user types
- This provides instant feedback and reduces network requests
- For larger datasets (tens of thousands of records), this could be replaced with server-side search

### Search Strategy

**Current Implementation:**
- Ticket search uses PostgreSQL `ILIKE` queries for pattern matching
- Searches across titles, descriptions, tenant names/emails, unit numbers, and property names
- Suitable for the expected dataset size (hundreds to low thousands of tickets)

**Scalability Path:**
- For tens/hundreds of thousands of tickets, implement PostgreSQL full-text search:
  - Add `tsvector` column combining searchable text
  - Create GIN index for fast full-text queries
  - Use `plainto_tsquery` for search queries
- Alternative: Dedicated search service (Meilisearch, Elasticsearch) for very large datasets

### API Design

**RESTful Structure:**
- Clear resource-based URLs (`/api/tickets`, `/api/tickets/[id]`)
- Standard HTTP methods (GET, POST, PATCH)
- Consistent error responses with appropriate status codes

**Pagination:**
- All list endpoints support pagination to prevent large response payloads
- Default page size of 50 keeps API latency predictable

**Type Safety:**
- Zod schemas validate all API inputs
- TypeScript interfaces ensure consistent response shapes
- Enum types (`TicketStatus`, `TicketCriticalLevel`) prevent invalid values

## Performance & Scalability

### Current Optimizations

1. **Database Indexing**: Strategic indexes on frequently queried columns
2. **Query Optimization**: Single `groupBy` queries for statistics instead of multiple `count` queries
3. **Pagination**: All list endpoints are paginated
4. **Server Components**: Data fetching on the server reduces client bundle size
5. **Module-Level Caching**: In-memory caches for reference data

### Scalability Considerations

**For Small to Medium Scale (Current):**
- Current architecture handles hundreds to low thousands of tickets efficiently
- Client-side filtering works well for reference data (properties, units, tenants)
- PostgreSQL `ILIKE` search is performant for current dataset size

**For Large Scale (Future Enhancements):**

1. **Search:**
   - Implement PostgreSQL full-text search (`tsvector` + GIN index)
   - Or migrate to dedicated search service (Meilisearch, Elasticsearch)

2. **Caching:**
   - Introduce Redis for cross-instance caching
   - Cache frequently accessed reference data
   - Implement cache invalidation strategies

3. **Database:**
   - Add read replicas for heavy reporting/dashboard queries
   - Implement connection pooling
   - Consider partitioning for very large tables

4. **Background Processing:**
   - Move AI email generation to background workers
   - Implement job queues for long-running tasks
   - Add retry logic for external API calls

5. **API Optimization:**
   - Implement GraphQL for flexible data fetching
   - Add response compression
   - Implement rate limiting

6. **Frontend:**
   - Implement virtual scrolling for large lists
   - Add server-side search for dropdowns when data grows
   - Consider code splitting for better initial load times

## Key Features Details

### Critical Levels

Tickets support three critical levels that affect AI email generation and prioritization:
- **High**: Urgent issues - AI suggests same day or next business day scheduling
- **Medium**: Normal priority - AI suggests reasonable time window (2-3 business days)
- **Low**: Low priority - AI asks for tenant availability or suggests flexible scheduling

### Ticket Log History

All status and critical level changes are automatically logged with:
- Change type (status or criticalLevel)
- Old value and new value
- Timestamp
- Accessible via ticket detail page

### Statistics Dashboard

The home page displays real-time statistics:
- Unresolved tickets broken down by critical level (high, medium, low)
- Resolved tickets count
- Total tickets
- Per-property and per-unit statistics

### Filtering & Search

The tickets page supports comprehensive filtering:
- Multiple status selection (chips display)
- Multiple critical level selection (chips display)
- Property and unit filtering
- Date range filtering (last 7 days, last 30 days, this month, all)
- Full-text search across titles, descriptions, tenant names/emails, unit numbers, property names
- Sorting by created date or updated date (ascending/descending)

### AI Email Generation

The AI email composer:
- Generates professional email drafts based on ticket context
- Suggests scheduling times based on critical level
- Automatically appends user signature
- Never includes sensitive PII in the AI prompt
- Falls back to mock response if OpenAI API key is not configured

## Notes

- The AI integration uses Vercel AI SDK with OpenAI models
- If no OpenAI API key is provided, the system falls back to a mock response
- The mock response still demonstrates the sanitization and prompt construction logic
- All sensitive fields are excluded from API responses to the frontend as well
- Tests run against a separate test database to avoid affecting development data
- All API routes that use authentication require dynamic rendering (`export const dynamic = 'force-dynamic'`)
