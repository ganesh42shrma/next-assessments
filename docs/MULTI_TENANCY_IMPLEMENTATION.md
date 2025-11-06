# Multi-Tenancy Implementation Guide

## Overview

This document describes the multi-tenancy (B2B) implementation for the MachineHack Enterprise assessment platform. The system now supports multiple organizations (tenants) with complete data isolation.

## Architecture

### Core Components

1. **Organization Model** (`src/models/Organization.ts`)
   - Represents a tenant/organization
   - Contains organization settings, subscription info, and member management
   - Each organization has a unique `slug` for identification

2. **Tenant Context** (`src/lib/tenant.ts`)
   - Utility functions for tenant management
   - Functions to get tenant from request/user
   - Query filtering helpers

3. **Updated Models**
   - All models now include `organization` field (required)
   - User model: `organization` (required) + `organizations` (array for future multi-org support)
   - Assignment, Question, Submission models all have `organization` field

## Database Schema Changes

### New Indexes
- User: `{ email: 1, organization: 1 }` (unique) - allows same email across orgs
- All models: `{ organization: 1 }` for efficient filtering

### Migration Required
⚠️ **IMPORTANT**: Existing data needs migration:
1. Create a default organization
2. Assign all existing users to the default organization
3. Add `organization` field to all existing records

## Authentication Changes

### NextAuth Updates
- JWT token now includes `organizationId`
- Session includes `organizationId` in user object
- TypeScript types updated in `src/types/next-auth.d.ts`

### Login Flow
- User login automatically includes their organization
- Organization ID is stored in JWT and session

## API Route Updates Required

All API routes need to be updated to:
1. Get tenant context from request
2. Filter queries by organization
3. Ensure users can only access their organization's data

### Pattern for API Routes

```typescript
import { getTenantFromRequest, addTenantFilter } from '@/lib/tenant'

export async function GET(request: NextRequest) {
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
  if (!token || !token.organizationId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const tenant = await getTenantFromRequest(request)
  if (!tenant) {
    return NextResponse.json({ error: 'Invalid organization' }, { status: 403 })
  }

  const query: any = {}
  addTenantFilter(query, tenant.organizationId)

  // Your existing query logic...
  const results = await Model.find(query)
  
  return NextResponse.json({ results })
}
```

## Routes That Need Updates

### High Priority (Core Functionality)
- [ ] `src/app/api/assignments/route.ts`
- [ ] `src/app/api/questions/route.ts`
- [ ] `src/app/api/submissions/route.ts`
- [ ] `src/app/api/users/route.ts`
- [ ] `src/app/api/candidates/invite/route.ts`
- [ ] `src/app/api/candidates/accept-invite/route.ts`

### Medium Priority
- [ ] `src/app/api/admin/**/*.ts` (all admin routes)
- [ ] `src/app/api/hr/**/*.ts` (all HR routes)
- [ ] `src/app/api/notifications/route.ts`
- [ ] `src/app/api/profile/route.ts`

### Low Priority (May not need changes)
- `src/app/api/auth/**` (already updated)
- `src/app/api/judge0/**` (stateless)
- `src/app/api/openai/**` (stateless)

## Organization Management

### Creating Organizations
Organizations should be created by:
1. **Super Admin** (primary method) - via `/api/superadmin/organizations`
2. Self-service signup (if enabled in future)
3. Manual creation via super admin panel

### Organization Creation API
**Super Admin**: `POST /api/superadmin/organizations`
- Requires superadmin role
- Creates organization and assigns owner (existing admin)
- Returns organization with slug

**Regular Endpoint**: `POST /api/organizations`
- Currently requires superadmin (may be changed for self-service)

## Data Isolation Rules

1. **Users**: Can only see users in their organization
2. **Questions**: Can only see questions from their organization
3. **Assignments**: Can only see assignments from their organization
4. **Submissions**: Can only see submissions from their organization
5. **Cross-tenant access**: Completely blocked

## Testing Multi-Tenancy

1. Create two test organizations
2. Create users in each organization
3. Verify data isolation:
   - User from Org A cannot see Org B's data
   - API calls return only organization's data
   - Database queries are properly filtered

## Migration Script

A migration script is needed to:
1. Create a default organization
2. Assign all existing users to default organization
3. Add organization field to all existing records

See `scripts/migrate-multi-tenancy.ts` (to be created)

## Future Enhancements

1. **Multi-organization users**: Users can belong to multiple organizations
2. **Organization switching**: UI to switch between organizations
3. **Organization settings**: Custom branding, settings per organization
4. **Billing integration**: Per-organization billing/subscriptions
5. **Domain-based routing**: Auto-detect organization from domain

## Security Considerations

1. **Always filter by organization**: Never trust client-provided organization IDs
2. **Validate user belongs to organization**: Check user-org relationship
3. **Audit logs**: Track organization access
4. **Rate limiting**: Per-organization rate limits

## Notes

- Email uniqueness is now per-organization (same email can exist in different orgs)
- All new records must include organization field
- Existing code may break until all routes are updated
- Consider feature flags for gradual rollout

