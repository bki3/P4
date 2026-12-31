const express = require('express')

// Stable IDs keep each entry linked to its saved changes.
const defaultEducation = [
  {
    id: 'njit',
    school: 'New Jersey Institute of Technology',
    major: 'Information Systems',
    minor: 'Information Technology',
    qualification: '',
    dateLabel: 'Exp. graduation',
    date: 'April 2027',
    description:
      'Studying Information Systems with an IT minor.',
  },
  {
    id: 'essex-county-college',
    school: 'Essex County College',
    major: 'Information Systems',
    minor: '',
    qualification: 'Associate of Science',
    dateLabel: 'Graduated',
    date: 'May 2023',
    description:
      'Built a foundation in computing and information systems.',
  },
  {
    id: 'felix-houphouet-boigny',
    school: 'Université Félix Houphouët-Boigny',
    major: 'Bioanthropology',
    minor: '',
    qualification: 'Bachelor’s degree',
    dateLabel: 'Graduated',
    date: 'Dec 2014',
    description:
      'Studied human behavior and the environment.',
  },
]

// Field name, maximum length, and whether it is required.
const fieldRules = [
  ['school', 150, true],
  ['major', 120, true],
  ['minor', 120, false],
  ['qualification', 120, false],
  ['dateLabel', 40, true],
  ['date', 80, true],
  ['description', 500, true],
]

const educationIds = defaultEducation.map(
  (entry) => entry.id,
)

function validText(value, maximum, required) {
  return (
    typeof value === 'string' &&
    value.trim().length <= maximum &&
    (!required || value.trim().length > 0)
  )
}

function publicEntry(entry, record) {
  const result = { id: entry.id }

  for (const [name, maximum, required] of fieldRules) {
    result[name] = validText(
      record?.[name],
      maximum,
      required,
    )
      ? record[name].trim()
      : entry[name]
  }

  return result
}

function adminEntry(entry, record) {
  return {
    ...publicEntry(entry, record),
    updatedAt: record?.updatedAt || null,
  }
}

async function loadEducation(collection, includeVersion) {
  const projection = Object.fromEntries(
    fieldRules.map(([name]) => [name, 1]),
  )

  if (includeVersion) projection.updatedAt = 1

  const records = await collection
    .find(
      { _id: { $in: educationIds } },
      { projection, maxTimeMS: 5000 },
    )
    .toArray()

  return defaultEducation.map((entry) => {
    const record = records.find(
      (item) => item._id === entry.id,
    )

    return includeVersion
      ? adminEntry(entry, record)
      : publicEntry(entry, record)
  })
}

function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store')
  next()
}

// Mount after the existing admin authentication guard.
function createAdminEducationRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('education')

  router.use(noStore)

  // GET /api/admin/education
  router.get('/', async (req, res) => {
    try {
      const education = await loadEducation(
        collection,
        true,
      )

      return res.json({ education })
    } catch {
      console.error('Could not load admin education.')

      return res.status(503).json({
        message: 'Education is temporarily unavailable.',
      })
    }
  })

  // PUT /api/admin/education/:id
  router.put('/:id', async (req, res) => {
    const entry = defaultEducation.find(
      (item) => item.id === req.params.id,
    )

    if (!entry) {
      return res.status(404).json({
        message: 'Education entry not found.',
      })
    }

    const body = req.body

    const allowedFields = [
      ...fieldRules.map(([name]) => name),
      'expectedUpdatedAt',
    ]

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).some(
        (key) => !allowedFields.includes(key),
      )
    ) {
      return res.status(400).json({
        message: 'Invalid education details.',
      })
    }

    const changes = {}

    for (const [name, maximum, required] of fieldRules) {
      if (!validText(body[name], maximum, required)) {
        return res.status(400).json({
          message:
            `Check ${name}: ` +
            `${required ? '1' : '0'}–${maximum} characters.`,
        })
      }

      changes[name] = body[name].trim()
    }

    let version = null

    if (body.expectedUpdatedAt !== null) {
      if (
        typeof body.expectedUpdatedAt !== 'string' ||
        body.expectedUpdatedAt.length > 40
      ) {
        return res.status(400).json({
          message:
            'Refresh the education list before saving.',
        })
      }

      version = new Date(body.expectedUpdatedAt)

      if (
        !Number.isFinite(version.getTime()) ||
        version.toISOString() !== body.expectedUpdatedAt
      ) {
        return res.status(400).json({
          message:
            'Refresh the education list before saving.',
        })
      }
    }

    try {
      changes.updatedAt = new Date(
        version
          ? Math.max(Date.now(), version.getTime() + 1)
          : Date.now(),
      )

      let record

      if (version === null) {
        record = {
          _id: entry.id,
          ...changes,
        }

        await collection.insertOne(record)
      } else {
        record = await collection.findOneAndUpdate(
          {
            _id: entry.id,
            updatedAt: version,
          },
          {
            $set: changes,
          },
          {
            returnDocument: 'after',
          },
        )

        if (!record) {
          return res.status(409).json({
            message:
              'This entry changed. Refresh the list before saving again.',
          })
        }
      }

      return res.json({
        saved: true,
        education: adminEntry(entry, record),
      })
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message:
            'This entry changed. Refresh the list before saving again.',
        })
      }

      console.error('Could not save education.')

      return res.status(503).json({
        message:
          'The save could not be confirmed. Refresh the education list to check.',
      })
    }
  })

  return router
}

function createPublicEducationRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('education')

  router.use(noStore)

  // GET /api/education
  router.get('/', async (req, res) => {
    try {
      const education = await loadEducation(
        collection,
        false,
      )

      return res.json({ education })
    } catch {
      console.error('Could not load public education.')

      return res.status(503).json({
        message: 'Education is temporarily unavailable.',
      })
    }
  })

  return router
}

module.exports = {
  createAdminEducationRouter,
  createPublicEducationRouter,
}