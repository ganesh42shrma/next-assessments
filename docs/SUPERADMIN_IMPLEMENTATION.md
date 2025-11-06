# Super Admin Implementation Guide

## Overview

The super admin role has been added to manage organizations and admins across all tenants in the multi-tenant B2B system.

## Super Admin Features

### Role Definition
- **Role**: `superadmin`
- **Access**: Full system access across all organizations
- **Organization**: Super admins don't belong to any organization (organization field is optional)

### Key Capabilities

1. **Organization Management**
   - Create new organizations
   - View all organizations
   - Update organization settings
   - Delete organizations (if no users exist)
   - View organization details and member counts

2. **Admin Management**
   - Create admin users for any organization
   - List all admins across all organizations
   - Filter admins by organization
   - View admin details

3. **Cross-Tenant Access**
   - Access all organization data
   - No tenant filtering restrictions
   - Can manage any organization's resources

## API Endpoints

### Organizations

#### `GET /api/superadmin/organizations`
List all organizations with pagination and search.

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10)
- `search` - Search by name or slug

**Response:**
```json
{
  "organizations": [
    {
      "_id": "...",
      "name": "Acme Corp",
      "slug": "acme-corp",
      "domain": "acme.com",
      "owner": { "name": "...", "email": "..." },
      "memberCount": 25,
      "isActive": true,
      "createdAt": "..."
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 5, "pages": 1 }
}
```

#### `POST /api/superadmin/organizations`
Create a new organization.

**Body:**
```json
{
  "name": "Acme Corp",
  "slug": "acme-corp",
  "domain": "acme.com",
  "ownerEmail": "admin@acme.com"
}
```

**Requirements:**
- `name` and `slug` are required
- `slug` must be unique
- `ownerEmail` must be an existing admin user

#### `GET /api/superadmin/organizations/[id]`
Get organization details with members.

#### `PATCH /api/superadmin/organizations/[id]`
Update organization settings.

**Body (all optional):**
```json
{
  "name": "New Name",
  "domain": "newdomain.com",
  "isActive": true,
  "settings": { "logo": "...", "primaryColor": "#000" },
  "subscription": { "plan": "professional", "status": "active" }
}
```

#### `DELETE /api/superadmin/organizations/[id]`
Delete organization (only if no users exist).

### Admins

#### `GET /api/superadmin/admins`
List all admins across organizations.

**Query Parameters:**
- `page` - Page number
- `limit` - Items per page
- `organizationId` - Filter by organization
- `search` - Search by name or email

#### `POST /api/superadmin/admins`
Create a new admin for an organization.

**Body:**
```json
{
  "organizationId": "...",
  "name": "Admin Name",
  "email": "admin@example.com",
  "password": "securepassword"
}
```

## Database Schema Changes

### User Model
- `role` enum now includes `'superadmin'`
- `organization` field is **optional** for superadmin (required for others)
- Email uniqueness:
  - Regular users: unique per organization
  - Superadmin: globally unique

### Indexes
- `{ email: 1, organization: 1 }` - unique for regular users
- `{ email: 1 }` - unique for superadmin (partial index)

## Authentication

### Login Flow
- Superadmin login works normally
- No organization is assigned to superadmin
- `organizationId` in JWT/session is `null` for superadmin

### Session Structure
```typescript
{
  user: {
    id: "...",
    name: "Super Admin",
    email: "superadmin@example.com",
    role: "superadmin",
    organizationId: null  // Always null for superadmin
  }
}
```

## Middleware & Routing

### Route Protection
- `/superadmin/*` routes require superadmin role
- Superadmin can also access `/admin/*` routes
- Middleware automatically redirects superadmin to `/superadmin/dashboard` after login

### Route Configuration
```typescript
// middleware.ts
if (pathname.startsWith('/superadmin')) {
  if (token.role !== ROLES.SUPERADMIN) {
    return NextResponse.redirect('/unauthorized')
  }
}
```

## Creating a Super Admin

### Manual Creation
1. Create user in database with `role: 'superadmin'`
2. Set `organization` field to `null` or omit it
3. Ensure email is unique globally

### Example MongoDB Command
```javascript
db.users.insertOne({
  name: "Super Admin",
  email: "superadmin@example.com",
  password: "$2a$12$...", // bcrypt hash
  role: "superadmin",
  emailVerified: true,
  createdAt: new Date(),
  updatedAt: new Date()
})
```

### Seed Script
Create a seed script to initialize superadmin:
```typescript
// scripts/seed-superadmin.ts
const superadmin = new User({
  name: "Super Admin",
  email: "superadmin@machinehack.com",
  password: "superadmin123", // Will be hashed automatically
  role: ROLES.SUPERADMIN,
  emailVerified: true,
})
```

## Security Considerations

1. **Super Admin Access**
   - Super admin has unrestricted access
   - Should be limited to very few trusted individuals
   - Consider IP whitelisting for super admin accounts

2. **Audit Logging**
   - All super admin actions should be logged
   - Track organization creation/deletion
   - Track admin user creation

3. **Rate Limiting**
   - Apply stricter rate limits to super admin endpoints
   - Prevent abuse of organization creation

4. **Two-Factor Authentication**
   - Consider requiring 2FA for super admin accounts
   - Additional security layer for sensitive operations

## UI Components Needed

### Super Admin Dashboard (`/superadmin/dashboard`)
- Overview statistics (total orgs, total admins, etc.)
- Recent activity
- Quick actions

### Organization Management (`/superadmin/organizations`)
- List of all organizations
- Create/edit/delete organizations
- View organization details
- Member management

### Admin Management (`/superadmin/admins`)
- List of all admins
- Create admins for organizations
- Filter by organization
- Admin details and actions

## Testing

1. **Create Super Admin**
   - Verify superadmin can login
   - Verify no organization is required

2. **Organization Management**
   - Create organization
   - List organizations
   - Update organization
   - Delete organization

3. **Admin Management**
   - Create admin for organization
   - List all admins
   - Filter by organization

4. **Access Control**
   - Verify only superadmin can access `/superadmin/*` routes
   - Verify superadmin can access `/admin/*` routes
   - Verify regular admins cannot access superadmin routes

## Migration Notes

⚠️ **Important**: When migrating existing data:
1. Create superadmin user manually
2. Ensure superadmin has no organization
3. Update existing admins to have organizations
4. Run migration script for multi-tenancy

## Future Enhancements

1. **Super Admin UI**
   - Full dashboard implementation
   - Organization management interface
   - Admin management interface

2. **Advanced Features**
   - Organization analytics
   - Bulk operations
   - Import/export organizations
   - Organization templates

3. **Security**
   - IP whitelisting
   - 2FA requirement
   - Action audit logs
   - Session management

