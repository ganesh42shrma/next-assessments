import mongoose from 'mongoose'
import { logError, logInfo, logWarn } from '@/lib/logging'

const MONGODB_URI = process.env.MONGODB_URI
const DB_NAME = 'ai_assessment'
const isDevelopment = process.env.NODE_ENV === 'development'

// Helper function for logging
const log = (message: string, type: 'info' | 'success' | 'error' | 'warn' = 'info') => {
  const timestamp = new Date().toISOString()
  const prefix = `[${timestamp}] [DB]`
  
  switch (type) {
    case 'success':
      logInfo(`${prefix} ✅ ${message}`)
      break
    case 'error':
      logError(`${prefix} ❌ ${message}`)
      break
    case 'warn':
      logWarn(`${prefix} ⚠️  ${message}`)
      break
    default:
      logInfo(`${prefix} ℹ️  ${message}`)
  }
}

// Validate environment variable
if (!MONGODB_URI) {
  const errorMsg = 'MONGODB_URI environment variable is not defined. Please add it to .env.local'
  log(errorMsg, 'error')
  throw new Error(errorMsg)
}

// Log connection string (masked for security)
const maskConnectionString = (uri: string): string => {
  try {
    const url = new URL(uri.replace('mongodb://', 'http://').replace('mongodb+srv://', 'https://'))
    const hasAuth = url.username && url.password
    if (hasAuth) {
      return uri.replace(/:\/\/[^:]+:[^@]+@/, '://***:***@')
    }
    return uri
  } catch {
    return 'mongodb://***'
  }
}

// Log initialization immediately when module loads
log(`Initializing MongoDB connection to database: ${DB_NAME}`, 'info')
log(`Connection string: ${maskConnectionString(MONGODB_URI)}`, 'info')
log(`Note: Connection will be established when connectDB() is first called`, 'info')

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development. This prevents connections growing exponentially
 * during API Route usage.
 */
let cached = global.mongoose

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null }
}

// Setup connection event listeners (only once)
if (!mongoose.connection.listeners('connected').length) {
  mongoose.connection.on('connected', () => {
    const dbName = mongoose.connection.db?.databaseName || 'unknown'
    const host = mongoose.connection.host || 'unknown'
    const port = mongoose.connection.port || 'unknown'
    log(`Connected to MongoDB - Database: ${dbName}, Host: ${host}:${port}`, 'success')
  })

  mongoose.connection.on('error', (error) => {
    log(`MongoDB connection error: ${error.message}`, 'error')
    if (error.stack && isDevelopment) {
      logError('MongoDB connection error stack', { stack: error.stack })
    }
  })

  mongoose.connection.on('disconnected', () => {
    log('MongoDB disconnected', 'warn')
  })

  mongoose.connection.on('reconnected', () => {
    const dbName = mongoose.connection.db?.databaseName || 'unknown'
    log(`MongoDB reconnected to database: ${dbName}`, 'success')
  })

  mongoose.connection.on('connecting', () => {
    log('Attempting to connect to MongoDB...', 'info')
  })

  mongoose.connection.on('open', () => {
    log('MongoDB connection opened', 'success')
  })

  mongoose.connection.on('close', () => {
    log('MongoDB connection closed', 'warn')
  })
}

async function connectDB() {
  log(`connectDB() called - checking connection status...`, 'info')
  
  // Check if already connected
  if (cached.conn) {
    const state = mongoose.connection.readyState
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting']
    log(`Using existing connection (state: ${states[state] || state})`, 'info')
    return cached.conn
  }

  // Check if connection is in progress
  if (!cached.promise) {
    log('Creating new MongoDB connection...', 'info')
    
    const opts = {
      bufferCommands: false,
      dbName: DB_NAME,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    }

    log(`Connection options: ${JSON.stringify({ ...opts, dbName: DB_NAME })}`, 'info')

    cached.promise = mongoose.connect(MONGODB_URI!, opts)
      .then((mongooseInstance) => {
        const dbName = mongooseInstance.connection.db?.databaseName || 'unknown'
        const host = mongooseInstance.connection.host || 'unknown'
        const port = mongooseInstance.connection.port || 'unknown'
        
        log(`Successfully connected to MongoDB`, 'success')
        log(`Database: ${dbName}`, 'info')
        log(`Host: ${host}:${port}`, 'info')
        log(`Connection ready state: ${mongooseInstance.connection.readyState}`, 'info')
        
        return mongooseInstance
      })
      .catch((error) => {
        log(`Failed to connect to MongoDB`, 'error')
        log(`Error name: ${error.name}`, 'error')
        log(`Error message: ${error.message}`, 'error')
        
        // Provide helpful error messages based on error type
        if (error.name === 'MongoServerSelectionError') {
          log('Unable to reach MongoDB server. Please check:', 'error')
          log('  1. MongoDB server is running', 'error')
          log('  2. Connection string is correct', 'error')
          log('  3. Network/firewall allows connection', 'error')
        } else if (error.name === 'MongoAuthenticationError') {
          log('Authentication failed. Please check:', 'error')
          log('  1. Username and password are correct', 'error')
          log('  2. User has proper permissions', 'error')
        } else if (error.name === 'MongoParseError') {
          log('Invalid connection string format. Please check MONGODB_URI', 'error')
        }
        
        if (error.stack && isDevelopment) {
          logError('Full MongoDB connection error stack', { stack: error.stack })
        }
        
        throw error
      })
  }

  try {
    log('Waiting for MongoDB connection...', 'info')
    cached.conn = await cached.promise
    log('Connection established and cached', 'success')
  } catch (error: any) {
    cached.promise = null
    log(`Connection attempt failed: ${error.message}`, 'error')
    
    // Log additional error details
    if (error.code) {
      log(`Error code: ${error.code}`, 'error')
    }
    if (error.reason) {
      log(`Error reason: ${error.reason}`, 'error')
    }
    
    throw error
  }

  return cached.conn
}

export default connectDB

declare global {
  var mongoose: any
}
