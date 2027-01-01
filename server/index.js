// ==================================================
// 1. LOAD PACKAGES AND PRIVATE SETTINGS
// ==================================================

const path = require('node:path')
const express = require('express')
const { MongoClient } = require('mongodb')
const { rateLimit } = require('express-rate-limit')

const createAdminRouter = require('./adminAuth.js')
const createPublicProjectsRouter = require('./publicProjects.js')

const {
  createProjectMediaRouter,
} = require('./projectUploads.js')

const {
  createPublicResumesRouter,
} = require('./resumes.js')

const {
  createPublicServicesRouter,
} = require('./services.js')

const {
  createPublicSkillsRouter,
} = require('./skills.js')

const {
  createPublicEducationRouter,
} = require('./education.js')

const {
  createPublicAboutRouter,
} = require('./about.js')

const {
  createPublicMentorsRouter,
} = require('./mentors.js')

const {
  createPublicExperiencesRouter,
} = require('./experiences.js')

require('dotenv').config({
  path: path.join(__dirname, '.env'),
})

// ==================================================
// 2. CONFIGURE EXPRESS
// ==================================================

const app = express()
const port = Number(process.env.PORT || 5001)

const contactReplyEmail =
  process.env.CONTACT_REPLY_EMAIL || 'bki@njit.edu'

// ==================================================
// 3. PROTECT CONTACT SUBMISSIONS
// Apply the limiter before parsing request bodies.
// ==================================================

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    accepted: false,
    message:
      'Too many contact attempts. Please wait 15 minutes before trying again.',
  },
})

app.post(
  '/api/contact',
  (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  },
  contactLimiter,
  express.json({ limit: '20kb' }),
)

// Other JSON requests use the existing size limit.
// Multipart uploads are handled separately by Multer.
app.use(express.json({ limit: '100kb' }))

function hasInvalidCharacters(value, allowLineBreaks = false) {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0)

    if (
      allowLineBreaks &&
      (code === 9 || code === 10 || code === 13)
    ) {
      return false
    }

    return code <= 31 || code === 127
  })
}

// ==================================================
// 4. CONNECT TO MONGODB AND START THE SERVER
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
    client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 10000,
    })

    await client.connect()

    const database = client.db(databaseName)

    await database.command({ ping: 1 })

    app.locals.db = database

    console.log('MongoDB Atlas connected successfully.')

    // ==============================================
    // 5. PRIVATE ADMIN ROUTES
    // ==============================================

    app.use(
      '/api/admin',
      await createAdminRouter({ client, database }),
    )

    console.log('Admin authentication routes loaded.')

    // ==============================================
    // 6. RECEIVE CONTACT MESSAGES
    // ==============================================

    app.post('/api/contact', async (req, res) => {
      res.set('Cache-Control', 'no-store')

      if (!req.is('application/json')) {
        return res.status(415).json({
          accepted: false,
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
          accepted: false,
          message: 'Invalid form submission.',
        })
      }

      // Honeypot: real visitors leave this field empty.
      // The current form can omit it until updated.
      if (
        Object.prototype.hasOwnProperty.call(
          body,
          'website',
        ) &&
        (
          typeof body.website !== 'string' ||
          body.website.length > 200 ||
          body.website.trim() !== ''
        )
      ) {
        return res.status(400).json({
          accepted: false,
          message:
            'Your submission could not be accepted. Please reload the page and try again.',
        })
      }

      const limits = {
        name: 100,
        email: 254,
        subject: 150,
        message: 3000,
      }

      const submission = {}

      // Copy only approved string fields.
      // Objects and database operators are rejected.
      for (const [field, maxLength] of Object.entries(limits)) {
        if (typeof body[field] !== 'string') {
          return res.status(400).json({
            accepted: false,
            message: 'Please complete all fields.',
          })
        }

        const value = body[field].trim()

        if (
          !value ||
          value.length > maxLength ||
          hasInvalidCharacters(
            value,
            field === 'message',
          )
        ) {
          return res.status(400).json({
            accepted: false,
            message:
              'Please complete all fields with valid text within their length limits.',
          })
        }

        submission[field] = value
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email)) {
        return res.status(400).json({
          accepted: false,
          message: 'Please enter a valid email address.',
        })
      }

      try {
        await database.collection('contactMessages').insertOne({
          ...submission,
          status: 'unread',
          createdAt: new Date(),
        })

        // Return success only after the message is saved.
        return res.status(201).json({
          accepted: true,
          contactEmail: contactReplyEmail,
          message: 'Thank you! Your message has been received.',
        })
      } catch {
        console.error('Could not save contact submission.')

        return res.status(503).json({
          accepted: false,
          message:
            'Your message could not be saved. Please try again later.',
        })
      }
    })

    // ==============================================
    // 7. HEALTH CHECK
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
    // 8. PUBLIC CONTENT AND MEDIA
    // ==============================================

    app.use(
      '/api/projects',
      createPublicProjectsRouter({ database }),
    )

    app.use(
      '/api/media',
      createProjectMediaRouter(),
    )

    app.use(
      '/api/resumes',
      createPublicResumesRouter({ database }),
    )

    app.use(
      '/api/services',
      createPublicServicesRouter({ database }),
    )

    app.use(
      '/api/skills',
      createPublicSkillsRouter({ database }),
    )

    app.use(
      '/api/education',
      createPublicEducationRouter({ database }),
    )

    app.use(
      '/api/about',
      createPublicAboutRouter({ database }),
    )

    app.use(
      '/api/mentors',
      createPublicMentorsRouter({ database }),
    )

    app.use(
      '/api/experiences',
      createPublicExperiencesRouter({ database }),
    )

    // ==============================================
    // 9. UNKNOWN ROUTES
    // Keep this after all registered API routes.
    // ==============================================

    app.use((req, res) => {
      res.status(404).json({
        message: 'Route not found.',
      })
    })

    // ==============================================
    // 10. HANDLE REQUEST ERRORS
    // ==============================================

    app.use((error, req, res, next) => {
      if (res.headersSent) {
        return next(error)
      }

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
    // 11. START THE LOCAL DEVELOPMENT SERVER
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

      process.exitCode = 1

      try {
        await client.close()
      } catch {
        console.error(
          'Could not close the database connection.',
        )
      }
    })

    // ==============================================
    // 12. CLOSE CONNECTIONS WHEN STOPPING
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
          console.error(
            'Could not close the database connection.',
          )

          process.exit(1)
        }
      })
    }

    process.once('SIGINT', shutdown)
    process.once('SIGTERM', shutdown)
  } catch (error) {
    console.error(
      'Backend startup failed:',
      error.name,
      error.code || '',
    )

    console.error(
      'Check MongoDB access, SESSION_SECRET and the admin authentication setup.',
    )

    if (client) {
      try {
        await client.close()
      } catch {
        console.error(
          'Could not close the database connection.',
        )
      }
    }

    process.exitCode = 1
  }
}

startServer()