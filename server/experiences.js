const express = require('express')

// ==================================================
// 1. DEFAULT CONTENT
// ==================================================

const documentId = 'about-experiences'

const defaultExperiences = [
  {
    id: 'united',
    company: 'United Airlines',
    role: 'Ramp Lead Agent',
    image: '/image/united-logo.png',
    dateLabel: '',
    description:
      'Coordinating ramp activities and working with a team to support daily flight operations.',
  },
  {
    id: 'mountainside',
    company: 'Mountainside Medical Center',
    role: 'Patient Transport Dispatcher',
    image: '/image/mountainside-logo.png',
    dateLabel: '',
    description:
      'Coordinating patient transportation and communicating with hospital teams.',
  },
  {
    id: 'amazon',
    company: 'Amazon',
    role: 'Fulfillment Team Member',
    image: '/image/amazon-logo.svg.webp',
    dateLabel: '',
    description:
      'Working in a fast-paced environment with a focus on teamwork and organization.',
  },
]

// ==================================================
// 2. VALIDATE AND NORMALIZE CONTENT
// ==================================================

function isObject(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
  )
}

function hasControlCharacters(value) {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0)
    return code <= 31 || code === 127
  })
}

function validImage(image) {
  if (
    typeof image !== 'string' ||
    image.length > 500 ||
    hasControlCharacters(image)
  ) {
    return false
  }

  return (
    image === '' ||
    /^\/api\/media\/[a-f0-9]{64}\.webp$/.test(image) ||
    /^\/image\/[^/\\?#%]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(
      image,
    )
  )
}

function normalizeExperiences(value) {
  if (!Array.isArray(value) || value.length > 30) {
    return null
  }

  const ids = new Set()
  const experiences = []

  const fields = [
    'id',
    'company',
    'role',
    'image',
    'dateLabel',
    'description',
  ]

  const textFields = [
    ['company', 150, true],
    ['role', 120, true],
    ['dateLabel', 100, false],
    ['description', 1000, false],
  ]

  for (const entry of value) {
    if (
      !isObject(entry) ||
      Object.keys(entry).some(
        (field) => !fields.includes(field),
      ) ||
      typeof entry.id !== 'string' ||
      !/^[a-z0-9][a-z0-9-]{0,63}$/.test(entry.id) ||
      ids.has(entry.id)
    ) {
      return null
    }

    ids.add(entry.id)

    const experience = {
      id: entry.id,
    }

    for (const [field, maximum, required] of textFields) {
      if (typeof entry[field] !== 'string') {
        return null
      }

      const text = entry[field].trim()

      if (
        text.length > maximum ||
        (required && text.length === 0)
      ) {
        return null
      }

      experience[field] = text
    }

    if (
      typeof entry.image !== 'string' ||
      entry.image.length > 500
    ) {
      return null
    }

    const image = entry.image.trim()

    if (!validImage(image)) {
      return null
    }

    experiences.push({
      id: experience.id,
      company: experience.company,
      role: experience.role,
      image,
      dateLabel: experience.dateLabel,
      description: experience.description,
    })
  }

  return experiences
}

function parseVersion(value) {
  if (
    typeof value !== 'string' ||
    value.length > 40
  ) {
    return null
  }

  const date = new Date(value)

  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString() !== value
  ) {
    return null
  }

  return date
}

// ==================================================
// 3. READ THE SAVED CONTENT
// ==================================================

async function loadExperiences(collection) {
  const document = await collection.findOne(
    { _id: documentId },
    {
      projection: {
        experiences: 1,
        updatedAt: 1,
      },
      maxTimeMS: 5000,
    },
  )

  if (!document) {
    return {
      experiences: defaultExperiences.map(
        (experience) => ({ ...experience }),
      ),
      updatedAt: null,
    }
  }

  const experiences = normalizeExperiences(
    document.experiences,
  )

  if (
    experiences === null ||
    !(document.updatedAt instanceof Date) ||
    !Number.isFinite(document.updatedAt.getTime())
  ) {
    throw new Error('Invalid saved experience content.')
  }

  return {
    experiences,
    updatedAt: document.updatedAt.toISOString(),
  }
}

// ==================================================
// 4. PRIVATE ADMIN ROUTES
// Mount after the existing admin authentication guard.
// ==================================================

function createAdminExperiencesRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('siteContent')

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  // GET /api/admin/experiences
  router.get('/', async (req, res) => {
    try {
      const result = await loadExperiences(collection)
      return res.json(result)
    } catch {
      console.error('Could not load admin work experience.')

      return res.status(503).json({
        message:
          'Work experience is temporarily unavailable. Please try again.',
      })
    }
  })

  // PUT /api/admin/experiences
  router.put('/', async (req, res) => {
    if (!req.is('application/json')) {
      return res.status(415).json({
        message: 'Please send the experience details as JSON.',
      })
    }

    const body = req.body

    if (
      !isObject(body) ||
      Object.keys(body).some(
        (field) =>
          !['experiences', 'expectedUpdatedAt'].includes(field),
      )
    ) {
      return res.status(400).json({
        message: 'Invalid work experience submission.',
      })
    }

    const experiences = normalizeExperiences(
      body.experiences,
    )

    if (experiences === null) {
      return res.status(400).json({
        message:
          'Check every company name, job title, logo path, and field length. A maximum of 30 entries is allowed.',
      })
    }

    const firstSave = body.expectedUpdatedAt === null

    const expectedVersion = firstSave
      ? null
      : parseVersion(body.expectedUpdatedAt)

    if (!firstSave && expectedVersion === null) {
      return res.status(400).json({
        message:
          'The saved version is missing or invalid. Refresh the experience list.',
      })
    }

    const updatedAt = new Date(
      Math.max(
        Date.now(),
        expectedVersion
          ? expectedVersion.getTime() + 1
          : 0,
      ),
    )

    try {
      if (firstSave) {
        await collection.insertOne({
          _id: documentId,
          experiences,
          updatedAt,
        })
      } else {
        const saved = await collection.findOneAndUpdate(
          {
            _id: documentId,
            updatedAt: expectedVersion,
          },
          {
            $set: {
              experiences,
              updatedAt,
            },
          },
          {
            returnDocument: 'after',
            includeResultMetadata: false,
          },
        )

        if (!saved) {
          return res.status(409).json({
            message:
              'Work experience changed in another session. Refresh the list before saving again.',
          })
        }
      }

      return res.json({
        saved: true,
        experiences,
        updatedAt: updatedAt.toISOString(),
      })
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message:
            'Work experience changed in another session. Refresh the list before saving again.',
        })
      }

      console.error('Could not save work experience.')

      return res.status(503).json({
        message:
          'The save could not be confirmed. Refresh the experience list to check.',
      })
    }
  })

  return router
}

// ==================================================
// 5. PUBLIC ROUTES
// ==================================================

function createPublicExperiencesRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('siteContent')

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  // GET /api/experiences
  router.get('/', async (req, res) => {
    try {
      const result = await loadExperiences(collection)

      return res.json({
        experiences: result.experiences,
      })
    } catch {
      console.error('Could not load public work experience.')

      return res.status(503).json({
        message:
          'Work experience is temporarily unavailable. Please try again.',
      })
    }
  })

  return router
}

module.exports = {
  createAdminExperiencesRouter,
  createPublicExperiencesRouter,
}