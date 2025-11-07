import { NextResponse } from 'next/server'
import connectDB from '@/lib/db'

/**
 * Health check endpoint that tests database connection
 * GET /api/health
 */
export async function GET() {
  try {
    await connectDB()
    return NextResponse.json({ 
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    return NextResponse.json({ 
      status: 'unhealthy',
      database: 'disconnected',
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 })
  }
}

