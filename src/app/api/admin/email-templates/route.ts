import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import connectDB from '@/lib/db'
import EmailTemplate from '@/models/EmailTemplate'
import { AppError, handleError } from '@/utils/errorHandler'
import { ROLES } from '@/utils/constants'

export async function GET(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    if (!token) throw new AppError('Authentication required', 401)
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) throw new AppError('Insufficient permissions', 403)

    await connectDB()

    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')

    if (key) {
      const tpl = await EmailTemplate.findOne({ key }).lean()
      if (!tpl) return NextResponse.json({ template: null })
      return NextResponse.json({ template: tpl })
    }

    const templates = await EmailTemplate.find({}).sort({ key: 1 }).lean()
    return NextResponse.json({ templates })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
    if (!token) throw new AppError('Authentication required', 401)
    if (token.role !== ROLES.ADMIN && token.role !== ROLES.HR) throw new AppError('Insufficient permissions', 403)

    await connectDB()

    const body = await request.json()
    const key = String(body?.key || '').trim().toLowerCase()
    const name = String(body?.name || '').trim()
    const subject = String(body?.subject || '').trim()
    const html = String(body?.html || '').trim()

    if (!key || !subject || !html || !name) throw new AppError('key, name, subject and html are required', 400)

    const updated = await EmailTemplate.findOneAndUpdate(
      { key },
      { key, name, subject, html, updatedBy: token.sub },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    return NextResponse.json({ template: updated })
  } catch (error) {
    const { message, statusCode } = handleError(error)
    return NextResponse.json({ error: message }, { status: statusCode })
  }
}




