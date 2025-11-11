# NextAuth.js Complete Guide

## Table of Contents
1. [What is NextAuth?](#what-is-nextauth)
2. [How NextAuth Works](#how-nextauth-works)
3. [Complete Data Flow](#complete-data-flow)
4. [Implementation Details](#implementation-details)
5. [Session Lifecycle](#session-lifecycle)
6. [Key Files](#key-files)
7. [Important Concepts](#important-concepts)
8. [Security Features](#security-features)
9. [Common Patterns](#common-patterns)

---

## What is NextAuth?

NextAuth.js is an authentication library for Next.js applications. It handles:
- User login/logout
- Session management
- Protecting routes
- Token-based authentication

In this project, NextAuth is configured to use **JWT (JSON Web Token)** strategy for session management.

---

## How NextAuth Works

NextAuth uses a JWT (JSON Web Token) strategy in this project:

1. **User logs in** with credentials (email/password)
2. **NextAuth validates** credentials against the database
3. **Creates a JWT token** containing user information
4. **Stores token** in an HTTP-only cookie (secure, can't be accessed by JavaScript)
5. **Token is sent** automatically with every request
6. **Server validates** token to check if user is authenticated

---

## Complete Data Flow

### 1. Login Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginCard
    participant NextAuthAPI
    participant Database
    participant Browser

    User->>LoginCard: Enters email & password
    LoginCard->>LoginCard: Validates form
    LoginCard->>NextAuthAPI: POST /api/auth/[...nextauth]<br/>signIn('credentials', {email, password})
    
    NextAuthAPI->>NextAuthAPI: authorize() function called
    NextAuthAPI->>Database: User.findOne({ email })
    Database-->>NextAuthAPI: User document
    
    NextAuthAPI->>NextAuthAPI: Check password<br/>user.comparePassword()
    NextAuthAPI->>NextAuthAPI: Validate email verified<br/>(for candidates)
    
    alt Valid Credentials
        NextAuthAPI->>NextAuthAPI: jwt() callback<br/>Creates JWT token<br/>{id, role, name, organizationId}
        NextAuthAPI->>NextAuthAPI: session() callback<br/>Adds user data to session
        NextAuthAPI->>Browser: Set HTTP-only cookie<br/>next-auth.session-token
        NextAuthAPI-->>LoginCard: Success response
        LoginCard->>User: Redirect to dashboard<br/>(based on role)
    else Invalid Credentials
        NextAuthAPI-->>LoginCard: Error response
        LoginCard->>User: Show error message
    end
```

### 2. Session Maintenance Flow

```mermaid
graph TD
    A[User Logs In] --> B[NextAuth Creates JWT Token]
    B --> C[Token Stored in HTTP-only Cookie]
    C --> D[Browser Sends Cookie with Every Request]
    
    D --> E{Request Type}
    
    E -->|Client Component| F[useSession Hook]
    E -->|Server Component/API| G[getServerAuthToken]
    E -->|Middleware| H[getServerAuthToken]
    
    F --> I[SessionProvider<br/>Fetches from /api/auth/session]
    I --> J[NextAuth Validates Cookie]
    J --> K[Returns Session Data]
    
    G --> L[getToken from next-auth/jwt]
    H --> L
    L --> M[Decodes JWT from Cookie]
    M --> N[Returns Token with User Info]
    
    K --> O[Component Uses Session]
    N --> P[API Route Uses Token]
    
    style C fill:#e1f5ff
    style J fill:#fff4e1
    style M fill:#fff4e1
```

### 3. Request Flow (Client-Side)

```mermaid
sequenceDiagram
    participant Component
    participant SessionProvider
    participant NextAuthAPI
    participant Server

    Component->>SessionProvider: useSession() hook
    SessionProvider->>NextAuthAPI: GET /api/auth/session<br/>(with cookie)
    NextAuthAPI->>NextAuthAPI: Read cookie<br/>next-auth.session-token
    NextAuthAPI->>NextAuthAPI: Decode JWT token
    NextAuthAPI->>NextAuthAPI: session() callback<br/>Transform token to session
    NextAuthAPI-->>SessionProvider: {user: {id, role, name, email}}
    SessionProvider-->>Component: session data
    
    Component->>Server: API Request<br/>(cookie sent automatically)
    Server->>Server: getServerAuthToken(req)
    Server->>Server: Validate token
    Server-->>Component: Protected data
```

### 4. Request Flow (Server-Side / API Routes)

```mermaid
sequenceDiagram
    participant Client
    participant Middleware
    participant API Route
    participant Database

    Client->>Middleware: HTTP Request<br/>(with cookie)
    Middleware->>Middleware: getServerAuthToken(req)
    Middleware->>Middleware: Extract JWT from cookie
    Middleware->>Middleware: Validate token
    
    alt Token Valid
        Middleware->>Middleware: Check role permissions
        Middleware->>API Route: Allow request
        API Route->>API Route: getServerAuthToken(req)
        API Route->>API Route: Extract user info<br/>{sub: userId, role, organizationId}
        API Route->>Database: Query with user context
        Database-->>API Route: Data
        API Route-->>Client: Response
    else Token Invalid/Missing
        Middleware->>Client: Redirect to /login
    end
```

---

## Implementation Details

### 1. NextAuth Configuration (`src/app/api/auth/[...nextauth]/route.ts`)

This is the main configuration file where NextAuth is set up:

**Key Components:**
- **Providers**: CredentialsProvider (email/password authentication)
- **Session Strategy**: JWT (not database sessions)
- **Callbacks**: `jwt()` and `session()` to customize token/session data
- **Cookies**: HTTP-only, secure cookies for production

**Important Functions:**

#### `authorize()` Function
- Validates user credentials against the database
- Checks if user exists, password is correct, email is verified
- Returns user object with: `id`, `name`, `email`, `role`, `organizationId`
- Returns `null` if authentication fails

#### `jwt()` Callback
- Runs when token is created or updated
- Adds custom fields to token: `role`, `name`, `organizationId`
- Handles session updates (e.g., when user updates their name)

#### `session()` Callback
- Transforms JWT token data into session object
- Makes data available to client components via `useSession()`
- Adds: `user.id`, `user.role`, `user.name`, `user.organizationId`

#### Cookie Configuration
- **sessionToken**: Main authentication cookie
- **httpOnly**: true (prevents XSS attacks)
- **secure**: true in production (HTTPS only)
- **sameSite**: 'lax' (CSRF protection)
- **maxAge**: 7 days

### 2. Session Provider (`src/app/providers.tsx`)

Wraps the entire application to provide session context:

```typescript
<SessionProvider>
  {/* Your app */}
</SessionProvider>
```

This enables `useSession()` hook in all client components.

### 3. Middleware (`src/middleware.ts`)

Runs before requests reach your routes:
- **Checks authentication** - redirects to `/login` if not authenticated
- **Enforces role-based access** - checks user role against route requirements
- **Redirects authenticated users** - prevents logged-in users from accessing login page

**Route Protection:**
- `/superadmin/*` - Only superadmin role
- `/admin/*` - Admin or superadmin roles
- `/hr/*` - HR, admin, or superadmin roles
- `/user/*` - Any authenticated user (except superadmin)

### 4. Client-Side Usage

```typescript
// In any client component
import { useSession } from 'next-auth/react'

const { data: session, status } = useSession()

// session.user.id - User ID
// session.user.role - User role (admin, hr, user, superadmin)
// session.user.name - User name
// session.user.email - User email
// session.user.organizationId - Organization ID
```

**Session Status:**
- `status === 'loading'` - Session is being fetched
- `status === 'authenticated'` - User is logged in
- `status === 'unauthenticated'` - User is not logged in

### 5. Server-Side Usage

```typescript
// In API routes or server components
import { getServerAuthToken } from '@/lib/authToken'

const token = await getServerAuthToken(request)

// token.sub - User ID
// token.role - User role
// token.organizationId - Organization ID
// token.name - User name
```

---

## Session Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Unauthenticated: App Loads
    
    Unauthenticated --> LoggingIn: User submits login form
    LoggingIn --> Validating: NextAuth receives credentials
    Validating --> Authenticated: Credentials valid
    Validating --> Unauthenticated: Credentials invalid
    
    Authenticated --> TokenCreated: JWT token created
    TokenCreated --> CookieSet: Cookie stored in browser
    CookieSet --> ActiveSession: Session active
    
    ActiveSession --> RequestMade: User makes request
    RequestMade --> TokenValidated: Middleware/API validates token
    TokenValidated --> ActiveSession: Token valid (7 days)
    TokenValidated --> Unauthenticated: Token expired/invalid
    
    ActiveSession --> Logout: User clicks logout
    Logout --> CookieCleared: Cookie removed
    CookieCleared --> Unauthenticated: [*]
```

**Session Duration:**
- **Max Age**: 7 days (604,800 seconds)
- **Automatic Refresh**: Token is refreshed on each request
- **Expiration**: After 7 days of inactivity, user must log in again

---

## Key Files

| File | Purpose |
|------|---------|
| `src/app/api/auth/[...nextauth]/route.ts` | Main NextAuth configuration and handlers |
| `src/app/providers.tsx` | Wraps app with SessionProvider |
| `src/middleware.ts` | Route protection & role-based access control |
| `src/lib/authToken.ts` | Helper function to get token on server-side |
| `src/types/next-auth.d.ts` | TypeScript type definitions for session |
| `src/components/auth/LoginCard.tsx` | Login UI component using signIn() |

---

## Important Concepts

### 1. JWT vs Database Sessions

This project uses **JWT strategy**:
- Token is stored in a cookie (not in database)
- No database lookup needed on each request (faster)
- Token contains all necessary user info (id, role, organizationId)
- Token expires after 7 days

**Advantages:**
- Stateless (no database queries for session validation)
- Scalable (works across multiple servers)
- Fast (no database lookup)

**Disadvantages:**
- Token size limited (can't store too much data)
- Can't revoke token before expiration (unless you implement token blacklist)

### 2. HTTP-Only Cookies

- **Security**: JavaScript cannot access the cookie (prevents XSS attacks)
- **Automatic**: Browser sends cookie with every request automatically
- **Secure**: In production, cookie is only sent over HTTPS

### 3. Callbacks

**JWT Callback (`jwt()`):**
- Called when token is created or updated
- Receives: `token`, `user` (on sign in), `trigger`, `session` (on update)
- Returns: Modified token object
- Use case: Add custom fields to token

**Session Callback (`session()`):**
- Called whenever session is checked
- Receives: `session`, `token`
- Returns: Modified session object
- Use case: Transform token data for client

### 4. Role-Based Access Control (RBAC)

The middleware enforces role-based access:

- **superadmin**: Can access everything
- **admin**: Can access `/admin/*` routes
- **hr**: Can access `/hr/*` routes
- **user**: Can access `/user/*`, `/assessments/*`, `/results/*` routes

**Access Hierarchy:**
```
superadmin > admin > hr > user
```

---

## Example: Complete Request Journey

```mermaid
graph LR
    A[User visits /admin/dashboard] --> B[Middleware intercepts]
    B --> C{Has cookie?}
    C -->|No| D[Redirect to /login]
    C -->|Yes| E[Extract JWT from cookie]
    E --> F{Token valid?}
    F -->|No| D
    F -->|Yes| G{Role = admin?}
    G -->|No| H[Redirect to /unauthorized]
    G -->|Yes| I[Allow request]
    I --> J[Page loads]
    J --> K[Component calls useSession]
    K --> L[SessionProvider fetches session]
    L --> M[NextAuth validates cookie]
    M --> N[Returns session data]
    N --> O[Component renders with user data]
```

---

## Security Features

### 1. HTTP-Only Cookies
- Prevents JavaScript from accessing authentication cookie
- Protects against XSS (Cross-Site Scripting) attacks

### 2. Secure Cookies (Production)
- Cookies only sent over HTTPS in production
- Prevents man-in-the-middle attacks

### 3. Password Hashing
- Passwords are hashed using bcrypt before storing in database
- Never stored in plain text

### 4. Email Verification
- Required for candidate users before they can log in
- Prevents unauthorized account access

### 5. Role-Based Access Control
- Middleware enforces permissions at route level
- API routes also check roles for additional security

### 6. Token Expiration
- JWT tokens expire after 7 days
- Forces re-authentication for security

### 7. SameSite Cookie Attribute
- Set to 'lax' to prevent CSRF attacks
- Cookies only sent with same-site requests

---

## Common Patterns

### Client Component Pattern

```typescript
'use client'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

export function MyComponent() {
  const { data: session, status } = useSession()
  const router = useRouter()
  
  if (status === 'loading') {
    return <div>Loading...</div>
  }
  
  if (!session) {
    router.push('/login')
    return null
  }
  
  // Check role
  if (session.user.role !== 'admin') {
    return <div>Access denied</div>
  }
  
  return (
    <div>
      <h1>Hello {session.user.name}</h1>
      <p>Role: {session.user.role}</p>
      <p>Organization: {session.user.organizationId}</p>
    </div>
  )
}
```

### API Route Pattern

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerAuthToken } from '@/lib/authToken'
import { ROLES } from '@/utils/constants'
import { AppError, handleError } from '@/utils/errorHandler'

export async function GET(request: NextRequest) {
  try {
    // Get authentication token
    const token = await getServerAuthToken(request)
    
    // Check if authenticated
    if (!token) {
      throw new AppError('Authentication required', 401)
    }
    
    // Check role permissions
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.SUPERADMIN) {
      throw new AppError('Insufficient permissions', 403)
    }
    
    // Use token data
    const userId = token.sub // User ID
    const role = token.role // User role
    const organizationId = token.organizationId // Organization ID
    
    // Your business logic here
    // ...
    
    return NextResponse.json({ data: '...' })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json(
      { error: message },
      { status: statusCode }
    )
  }
}
```

### Login Pattern

```typescript
'use client'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'

async function handleLogin(email: string, password: string) {
  const result = await signIn('credentials', {
    email,
    password,
    redirect: false, // Handle redirect manually
  })
  
  if (result?.error) {
    // Handle error
    console.error('Login failed:', result.error)
  } else {
    // Login successful
    router.push('/dashboard')
  }
}
```

### Logout Pattern

```typescript
'use client'
import { signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'

async function handleLogout() {
  await signOut({ redirect: false })
  router.push('/login')
}
```

### Session Update Pattern

```typescript
'use client'
import { useSession } from 'next-auth/react'

function MyComponent() {
  const { data: session, update } = useSession()
  
  async function updateName(newName: string) {
    // Update in database
    await fetch('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({ name: newName }),
    })
    
    // Update NextAuth session
    await update({ name: newName })
  }
  
  return (
    <button onClick={() => updateName('New Name')}>
      Update Name
    </button>
  )
}
```

### Protected Route Pattern (Layout)

```typescript
'use client'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session, status } = useSession()
  const router = useRouter()
  
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])
  
  if (status === 'loading') {
    return <div>Loading...</div>
  }
  
  if (!session) {
    return null
  }
  
  return <>{children}</>
}
```

---

## Environment Variables

Required environment variables for NextAuth:

```env
# NextAuth Configuration
NEXTAUTH_SECRET=your-secret-key-here  # Generate with: openssl rand -base64 32
NEXTAUTH_URL=http://localhost:3000    # Your application URL
NEXTAUTH_TRUST_HOST=true              # Trust host header (for production)
```

**Generating NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

---

## Troubleshooting

### Session Not Persisting
- Check if `NEXTAUTH_SECRET` is set correctly
- Verify cookie is being set (check browser DevTools > Application > Cookies)
- Ensure `NEXTAUTH_URL` matches your actual domain

### "Invalid credentials" Error
- Check if user exists in database
- Verify password is correct
- Check if email is verified (for candidate users)
- Check if user has password set (for invited users)

### Middleware Redirect Loop
- Ensure middleware matcher doesn't include `/api/auth/*`
- Check if redirect URL is correct
- Verify token validation logic

### TypeScript Errors
- Ensure `src/types/next-auth.d.ts` is properly configured
- Check if session types match your implementation

---

## Best Practices

1. **Always validate on server**: Don't rely only on client-side checks
2. **Use middleware for route protection**: Don't duplicate auth logic
3. **Check roles in API routes**: Even if middleware allows, verify in API
4. **Handle loading states**: Always check `status === 'loading'` before using session
5. **Update session after data changes**: Use `update()` when user data changes
6. **Use secure cookies in production**: Ensure `NODE_ENV === 'production'`
7. **Log authentication events**: Helps with debugging and security monitoring

---

## Additional Resources

- [NextAuth.js Documentation](https://next-auth.js.org/)
- [NextAuth.js v5 Beta Docs](https://authjs.dev/)
- [JWT.io](https://jwt.io/) - JWT token decoder
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)

---

## Summary

This project implements a secure, role-based authentication system using NextAuth.js with JWT strategy. Key features:

- ✅ JWT-based sessions (stateless, scalable)
- ✅ HTTP-only secure cookies
- ✅ Role-based access control (superadmin, admin, hr, user)
- ✅ Middleware route protection
- ✅ Server and client-side session access
- ✅ 7-day session expiration
- ✅ Email verification for candidates
- ✅ Multi-tenant support (organization-based)

The authentication flow is secure, efficient, and follows Next.js best practices.

