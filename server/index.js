// ==================================================
// 1. LOAD PACKAGES AND PRIVATE SETTINGS
// ==================================================

const path = require('node:path')
const express = require('express')
const { MongoClient } = require('mongodb')
const createAdminRouter = require('./adminAuth.js')
const createPublicProjectsRouter = require('./publicProjects.js')

// Read private settings from server/.env.
require('dotenv').config({
  path: path.join(__dirname, '.env'),
})

// ==================================================
// 2. CONFIGURE EXPRESS
// ==================================================

const app = express()
const port = Number(process.env.PORT || 5001)

// Return this address only after saving a contact message.
const contactReplyEmail =
  process.env.CONTACT_REPLY_EMAIL || 'bki@njit.edu'

app.use(express.json({ limit: '100kb' }))

// ==================================================
// 3. CONNECT TO MONGODB AND START THE SERVER
// ==================================================

async function startServer() {
  const uri = process.env.MONGODB_URI
  const databaseName = process.env.MONGODB_DB
  const sessionSecret = process.env.SESSION_SECRET

  if (!uri || !databaseName) {
    console.error(
      'Missing MONGODB_URI or MONGODB_DB in server/.env.',
    )

    process.exitCode = 1
    return
  }

  if (!sessionSecret || sessionSecret.length < 32) {
    console.error(
      'SESSION_SECRET must contain at least 32 characters in server/.env.',
    )

    process.exitCode = 1
    return
  }

  let client

  try {
    // Reuse one MongoDB client for the application.
    client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 10000,
    })

    await client.connect()

    const database = client.db(databaseName)

    // Confirm the database responds before accepting requests.
    await database.command({ ping: 1 })

    app.locals.db = database

    console.log('MongoDB Atlas connected successfully.')

    // ==============================================
    // 4. REGISTER PRIVATE ADMIN ROUTES
    // Must appear before the final 404 handler.
    // ==============================================

    app.use(
      '/api/admin',
      await createAdminRouter({ client, database }),
    )

    console.log('Admin authentication routes loaded.')

    // ==============================================
    // 5. RECEIVE CONTACT MESSAGES
    // ==============================================

    app.post('/api/contact', async (req, res) => {
      res.set('Cache-Control', 'no-store')

      if (!req.is('application/json')) {
        return res.status(415).json({
          message: 'Please send the form as JSON.',
        })
      }

      const body = req.body

      if (
        !body ||
        typeof body !== 'object' ||
        Array.isArray(body)
      ) {
        return res.status(400).json({
          message: 'Invalid form submission.',
        })
      }

      const limits = {
        name: 100,
        email: 254,
        subject: 150,
        message: 3000,
      }

      const submission = {}

      // Validate and copy only the approved fields.
      for (const [field, maxLength] of Object.entries(limits)) {
        if (typeof body[field] !== 'string') {
          return res.status(400).json({
            message: 'Please complete all fields.',
          })
        }

        const value = body[field].trim()

        if (!value || value.length > maxLength) {
          return res.status(400).json({
            message:
              'Please complete all fields within their length limits.',
          })
        }

        submission[field] = value
      }

      // Check the email format.
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email)) {
        return res.status(400).json({
          message: 'Please enter a valid email address.',
        })
      }

      try {
        await database.collection('contactMessages').insertOne({
          ...submission,
          status: 'unread',
          createdAt: new Date(),
        })

        // Reveal the email only after MongoDB saves the message.
        return res.status(201).json({
          accepted: true,
          contactEmail: contactReplyEmail,
          message: 'Thank you! Your message has been received.',
        })
      } catch {
        console.error('Could not save contact submission.')

        return res.status(503).json({
          message:
            'Your message could not be saved. Please try again later.',
        })
      }
    })

    // ==============================================
    // 6. HEALTH CHECK
    // ==============================================

    app.get('/api/health', async (req, res) => {
      res.set('Cache-Control', 'no-store')

      try {
        await database.command({ ping: 1 })

        return res.json({
          status: 'ok',
          message: 'Bi Dev backend is running.',
          database: 'connected',
        })
      } catch {
        return res.status(503).json({
          status: 'error',
          message: 'Database is temporarily unavailable.',
        })
      }
    })
        app.use(
      '/api/projects',
      createPublicProjectsRouter({ database }),
    )

    // ==============================================
    // 7. UNKNOWN ROUTES
    // Keep this after all registered API routes.
    // ==============================================

    app.use((req, res) => {
      res.status(404).json({
        message: 'Route not found.',
      })
    })

    // ==============================================
    // 8. HANDLE REQUEST ERRORS
    // ==============================================

    app.use((error, req, res, next) => {
      if (res.headersSent) {
        return next(error)
      }

      // Return JSON for malformed or oversized request bodies.
      if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
          message: 'Invalid JSON request.',
        })
      }

      if (error.type === 'entity.too.large') {
        return res.status(413).json({
          message: 'The request is too large.',
        })
      }

      console.error('An API request failed.')

      return res.status(500).json({
        message: 'An unexpected server error occurred.',
      })
    })

    // ==============================================
    // 9. START THE LOCAL DEVELOPMENT SERVER
    // ==============================================

    const server = app.listen(port, '127.0.0.1', () => {
      console.log(
        `Backend running at http://127.0.0.1:${port}`,
      )
    })

    server.on('error', async (error) => {
      console.error(
        'Backend could not start:',
        error.code || error.name,
      )

      await client.close()
      process.exitCode = 1
    })

    // ==============================================
    // 10. CLOSE CONNECTIONS WHEN STOPPING
    // ==============================================

    let isShuttingDown = false

    function shutdown() {
      if (isShuttingDown) return

      isShuttingDown = true

      server.close(async () => {
        try {
          await client.close()
          process.exit(0)
        } catch {
          console.error('Could not close the database connection.')
          process.exit(1)
        }
      })
    }

    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)
  } catch (error) {
    // Do not print credentials, connection strings or session secrets.
    console.error(
      'Backend startup failed:',
      error.name,
      error.code || '',
    )

    console.error(
      'Check MongoDB access, SESSION_SECRET and the admin authentication setup.',
    )

    if (client) {
      await client.close()
    }

    process.exitCode = 1
  }
}

startServer()