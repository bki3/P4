const express = require('express')

const documentId = 'about-mentors'

const defaultMentors = [
  {
    id: 'mark-chiusano',
    name: 'Mark Chiusano',
    role: 'Instructor',
    school: 'NJIT',
    image: '/image/Mark Chiusano.jpg',
    profileUrl: 'https://people.njit.edu/profile/chiusano',
  },
]

const mentorFields = [
  'id',
  'name',
  'role',
  'school',
  'image',
  'profileUrl',
]

function validText(value, maximum) {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= maximum
  )
}

function validImage(value) {
  if (
    typeof value !== 'string' ||
    value.length > 500
  ) {
    return false
  }

  const image = value.trim()

  if (image === '') return true

  // Images from the existing image uploader.
  if (/^\/api\/media\/[a-f0-9]{64}\.webp$/.test(image)) {
    return true
  }

  // Existing files in client/public/image.
  return /^\/image\/[^/\\?#%\u0000-\u001f\u007f]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(image)
}

function validProfile(value) {
  if (
    typeof value !== 'string' ||
    value.length > 1000
  ) {
    return false
  }

  const link = value.trim()

  if (link === '') return true

  if (
    !/^https:\/\//i.test(link) ||
    /[\s\\\u0000-\u001f\u007f]/.test(link)
  ) {
    return false
  }

  try {
    const url = new URL(link)

    return (
      url.protocol === 'https:' &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

function validMentor(mentor) {
  return Boolean(
    mentor &&
    typeof mentor === 'object' &&
    !Array.isArray(mentor) &&
    Object.keys(mentor).every(
      (key) => mentorFields.includes(key),
    ) &&
    typeof mentor.id === 'string' &&
    /^[a-z0-9][a-z0-9-]{0,63}$/.test(mentor.id) &&
    validText(mentor.name, 100) &&
    validText(mentor.role, 80) &&
    validText(mentor.school, 120) &&
    validImage(mentor.image) &&
    validProfile(mentor.profileUrl),
  )
}

function validMentors(mentors) {
  return (
    Array.isArray(mentors) &&
    mentors.length <= 30 &&
    mentors.every(validMentor) &&
    new Set(
      mentors.map((mentor) => mentor.id),
    ).size === mentors.length
  )
}

function normalizeMentors(mentors) {
  return mentors.map((mentor) => ({
    id: mentor.id,
    name: mentor.name.trim(),
    role: mentor.role.trim(),
    school: mentor.school.trim(),
    image: mentor.image.trim(),
    profileUrl: mentor.profileUrl.trim(),
  }))
}

function mentorsFromRecord(record) {
  if (!record) {
    return normalizeMentors(defaultMentors)
  }

  if (!validMentors(record.mentors)) {
    throw new Error('Invalid saved mentor content.')
  }

  // A deliberately saved empty list remains empty.
  return normalizeMentors(record.mentors)
}

function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store')
  next()
}

// Mount after the existing admin authentication guard.
function createAdminMentorsRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('siteContent')

  router.use(noStore)

  // GET /api/admin/mentors
  router.get('/', async (req, res) => {
    try {
      const record = await collection.findOne(
        { _id: documentId },
        {
          projection: {
            mentors: 1,
            updatedAt: 1,
          },
          maxTimeMS: 5000,
        },
      )

      return res.json({
        mentors: mentorsFromRecord(record),
        updatedAt: record?.updatedAt || null,
      })
    } catch {
      console.error('Could not load admin mentors.')

      return res.status(503).json({
        message: 'Mentors are temporarily unavailable.',
      })
    }
  })

  // PUT /api/admin/mentors
  // Save the complete list in its displayed order.
  router.put('/', async (req, res) => {
    const body = req.body

    const allowedFields = [
      'mentors',
      'expectedUpdatedAt',
    ]

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).some(
        (key) => !allowedFields.includes(key),
      ) ||
      !validMentors(body.mentors)
    ) {
      return res.status(400).json({
        message:
          'Check the mentor details. Use unique IDs, valid image paths, and HTTPS profile links. Up to 30 mentors are allowed.',
      })
    }

    let version = null

    if (body.expectedUpdatedAt !== null) {
      if (
        typeof body.expectedUpdatedAt !== 'string' ||
        body.expectedUpdatedAt.length > 40
      ) {
        return res.status(400).json({
          message:
            'Refresh the mentor editor before saving.',
        })
      }

      version = new Date(body.expectedUpdatedAt)

      if (
        !Number.isFinite(version.getTime()) ||
        version.toISOString() !== body.expectedUpdatedAt
      ) {
        return res.status(400).json({
          message:
            'Refresh the mentor editor before saving.',
        })
      }
    }

    try {
      const changes = {
        mentors: normalizeMentors(body.mentors),
        updatedAt: new Date(
          version
            ? Math.max(Date.now(), version.getTime() + 1)
            : Date.now(),
        ),
      }

      let record

      if (version === null) {
        record = {
          _id: documentId,
          ...changes,
        }

        await collection.insertOne(record)
      } else {
        record = await collection.findOneAndUpdate(
          {
            _id: documentId,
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
              'The mentor list changed. Refresh the editor before saving again.',
          })
        }
      }

      return res.json({
        saved: true,
        mentors: mentorsFromRecord(record),
        updatedAt: record.updatedAt,
      })
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message:
            'The mentor list changed. Refresh the editor before saving again.',
        })
      }

      console.error('Could not save mentors.')

      return res.status(503).json({
        message:
          'The save could not be confirmed. Refresh the mentor editor to check.',
      })
    }
  })

  return router
}

function createPublicMentorsRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('siteContent')

  router.use(noStore)

  // GET /api/mentors
  router.get('/', async (req, res) => {
    try {
      const record = await collection.findOne(
        { _id: documentId },
        {
          projection: {
            mentors: 1,
          },
          maxTimeMS: 5000,
        },
      )

      return res.json({
        mentors: mentorsFromRecord(record),
      })
    } catch {
      console.error('Could not load public mentors.')

      return res.status(503).json({
        message: 'Mentors are temporarily unavailable.',
      })
    }
  })

  return router
}

module.exports = {
  createAdminMentorsRouter,
  createPublicMentorsRouter,
}