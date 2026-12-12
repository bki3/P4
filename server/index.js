// ==================================================
// 1. LOAD PACKAGES AND PRIVATE SETTINGS
// CommonJS uses require() to import packages.
// ==================================================

const path = require('node:path')
const express = require('express')
const { MongoClient } = require('mongodb')

// Load .env from the server folder.
require('dotenv').config({
  path: path.join(__dirname, '.env'),
})

// ==================================================
// 2. CONFIGURE EXPRESS
// ==================================================

const app = express()
const port = Number(process.env.PORT || 5001)

app.use(express.json({ limit: '100kb' }))

// ==================================================
// 3. START THE DATABASE CONNECTION AND SERVER
// ==================================================

async function startServer() {
  const uri = process.env.MONGODB_URI
  const databaseName = process.env.MONGODB_DB

  // Stop early if private settings are missing.
  if (!uri || !databaseName) {
    console.error(
      'Missing MONGODB_URI or MONGODB_DB in server/.env.',
    )
    process.exitCode = 1
    return
  }

  let client

  try {
    // Reuse this client for all database requests.
    client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 10000,
    })

    await client.connect()

    const database = client.db(databaseName)

    // Confirm Atlas responds before starting Express.
    await database.command({ ping: 1 })

    // Future API routes can access the database here.
    app.locals.db = database
    // Receive contact submissions.
// Reading messages will require a separate protected admin route.
app.post('/api/contact', async (req, res) => {
  res.set('Cache-Control', 'no-store')

  // Only accept JSON submissions.
  if (!req.is('application/json')) {
    return res.status(415).json({
      message: 'Please send the form as JSON.',
    })
  }

  const body = req.body

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({
      message: 'Invalid form submission.',
    })
  }

  // Validate types and lengths on the server.
  // Browser validation alone can be bypassed.
  const limits = {
    name: 100,
    email: 254,
    subject: 150,
    message: 3000,
  }

  const submission = {}

  for (const [field, maxLength] of Object.entries(limits)) {
    if (typeof body[field] !== 'string') {
      return res.status(400).json({
        message: 'Please complete all fields.',
      })
    }

    const value = body[field].trim()

    if (!value || value.length > maxLength) {
      return res.status(400).json({
        message: 'Please complete all fields within their length limits.',
      })
    }

    submission[field] = value
  }

  // Basic email format check; this does not verify ownership.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email)) {
    return res.status(400).json({
      message: 'Please enter a valid email address.',
    })
  }

  try {
    // Save only approved fields.
    // Visitors cannot choose the message status or creation date.
    await database.collection('contactMessages').insertOne({
      ...submission,
      status: 'unread',
      createdAt: new Date(),
    })

    // Report success only after MongoDB confirms the insert.
    return res.status(201).json({
      message: 'Thank you! Your message has been received.',
    })
  } catch {
    // Keep database details and message contents out of the response.
    console.error('Could not save contact submission.')

    return res.status(503).json({
      message: 'Your message could not be saved. Please try again later.',
    })
  }
})

    console.log('MongoDB Atlas connected successfully.')

    // ==============================================
    // 4. HEALTH CHECK
    // Checks the database each time this URL opens.
    // ==============================================

    app.get('/api/health', async (req, res) => {
      res.set('Cache-Control', 'no-store')

      try {
        await database.command({ ping: 1 })

        res.json({
          status: 'ok',
          message: 'Bi Dev backend is running.',
          database: 'connected',
        })
      } catch {
        res.status(503).json({
          status: 'error',
          message: 'Database is temporarily unavailable.',
        })
      }
    })

    // Return JSON for routes that do not exist.
    app.use((req, res) => {
      res.status(404).json({
        message: 'Route not found.',
      })
    })

    // Keep the development server accessible locally.
    const server = app.listen(port, '127.0.0.1', () => {
      console.log(
        `Backend running at http://127.0.0.1:${port}`,
      )
    })

    // Handle a server startup error without exposing secrets.
    server.on('error', async (error) => {
      console.error(
        'Backend could not start:',
        error.code || error.name,
      )
      await client.close()
      process.exitCode = 1
    })

    // Close HTTP and database connections when stopping.
    function shutdown() {
      server.close(async () => {
        await client.close()
        process.exit(0)
      })
    }

    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)
  } catch (error) {
    // Print the error type and code, never the private URI.
    console.error(
      'MongoDB connection failed:',
      error.name,
      error.code || '',
    )
    console.error(
      'Check your .env settings and Atlas IP access list.',
    )

    if (client) {
      await client.close()
    }

    process.exitCode = 1
  }
}

startServer()