// ==================================================
// 1. LOAD PACKAGES AND PRIVATE SETTINGS
// ==================================================

const path = require('node:path')
const express = require('express')
const { MongoClient } = require('mongodb')

// Read private settings from server/.env.
require('dotenv').config({
  path: path.join(__dirname, '.env'),
})

// ==================================================
// 2. CONFIGURE EXPRESS
// ==================================================

const app = express()
const port = Number(process.env.PORT || 5001)

// This address is returned only after a message is saved.
const contactReplyEmail =
  process.env.CONTACT_REPLY_EMAIL || 'bki@njit.edu'

app.use(express.json({ limit: '100kb' }))

// ==================================================
// 3. CONNECT TO MONGODB AND START THE SERVER
// ==================================================

async function startServer() {
  const uri = process.env.MONGODB_URI
  const databaseName = process.env.MONGODB_DB

  if (!uri || !databaseName) {
    console.error(
      'Missing MONGODB_URI or MONGODB_DB in server/.env.',
    )

    process.exitCode = 1
    return
  }

  let client

  try {
    // Reuse one MongoDB client for all requests.
    client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 10000,
    })

    await client.connect()

    const database = client.db(databaseName)

    // Confirm the database is available before accepting requests.
    await database.command({ ping: 1 })

    app.locals.db = database

    console.log('MongoDB Atlas connected successfully.')

    // ==============================================
    // 4. RECEIVE CONTACT MESSAGES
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

      // Validate every field on the backend.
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
        // Visitors cannot set the status or creation date.
        await database.collection('contactMessages').insertOne({
          ...submission,
          status: 'unread',
          createdAt: new Date(),
        })

        // Reveal the reply email only after MongoDB saves the message.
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
    // 5. HEALTH CHECK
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

    // ==============================================
    // 6. UNKNOWN ROUTES
    // ==============================================

    app.use((req, res) => {
      res.status(404).json({
        message: 'Route not found.',
      })
    })

    // ==============================================
    // 7. START THE LOCAL DEVELOPMENT SERVER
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

    // Close connections when you stop the server.
    function shutdown() {
      server.close(async () => {
        await client.close()
        process.exit(0)
      })
    }

    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)
  } catch (error) {
    // Never print the private database connection string.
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