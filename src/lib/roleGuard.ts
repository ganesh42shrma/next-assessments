import { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { ROLES } from '@/utils/constants'
import { AppError } from '@/utils/errorHandler'

export type AllowedRoles = keyof typeof ROLES

export async function requireRole(
  request: NextRequest,
  allowedRoles: AllowedRoles[]
): Promise<{ user: any; role: string }> {
  const token = await getToken({ 
    req: request, 
    secret: process.env.NEXTAUTH_SECRET 
  })

  if (!token) {
    throw new AppError('Authentication required', 401)
  }

  const userRole = token.role as string
  const roleValues = allowedRoles.map(role => ROLES[role])

  if (!roleValues.includes(userRole as any)) {
    throw new AppError('Insufficient permissions', 403)
  }

  return {
    user: token,
    role: userRole,
  }
}

export function checkRole(userRole: string, allowedRoles: AllowedRoles[]): boolean {
  const roleValues = allowedRoles.map(role => ROLES[role])
  return roleValues.includes(userRole as any)
}
