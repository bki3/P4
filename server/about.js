const express = require('express')

const documentId = 'about-story'

const defaultStory = {
  title: 'Getting to Know Me',
  paragraphs: [
    'I’m Bi Irie, originally from Ivory Coast, a husband and father with a passion for learning and technology. My background includes Bioanthropology at the University of Abidjan and a technical degree in Quality Control.',

    'After moving to the United States, I continued my education at Essex County College, earning an Associate of Science in Computer Information Systems in May 2023. I’m now studying Information Systems at NJIT with an Information Technology minor, with an expected graduation in April 2027.',

    'I’m interested in backend development, data engineering, and IT support. I enjoy understanding how systems work and building practical solutions that help people.',
  ],
}

function validStory(value) {
  return Boolean(
    value &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    value.title.trim().length <= 120 &&
    Array.isArray(value.paragraphs) &&
    value.paragraphs.length >= 1 &&
    value.paragraphs.length <= 10 &&
    value.paragraphs.every(
      (paragraph) =>
        typeof paragraph === 'string' &&
        paragraph.trim().length > 0 &&
        paragraph.trim().length <= 2000,
    ),
  )
}

function publicStory(record) {
  const source = validStory(record)
    ? record
    : defaultStory

  return {
    title: source.title.trim(),
    paragraphs: source.paragraphs.map(
      (paragraph) => paragraph.trim(),
    ),
  }
}

function adminStory(record) {
  return {
    ...publicStory(record),
    updatedAt: record?.updatedAt || null,
  }
}

function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store')
  next()
}

// Mount after the existing admin authentication guard.
function createAdminAboutRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('siteContent')

  router.use(noStore)

  // GET /api/admin/about
  router.get('/', async (req, res) => {
    try {
      const record = await collection.findOne(
        { _id: documentId },
        {
          projection: {
            title: 1,
            paragraphs: 1,
            updatedAt: 1,
          },
          maxTimeMS: 5000,
        },
      )

      return res.json({
        story: adminStory(record),
      })
    } catch {
      console.error('Could not load admin About story.')

      return res.status(503).json({
        message: 'About content is temporarily unavailable.',
      })
    }
  })

  // PUT /api/admin/about
  router.put('/', async (req, res) => {
    const body = req.body

    const allowedFields = [
      'title',
      'paragraphs',
      'expectedUpdatedAt',
    ]

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).some(
        (key) => !allowedFields.includes(key),
      ) ||
      !validStory(body)
    ) {
      return res.status(400).json({
        message:
          'Enter a title of 1–120 characters and 1–10 paragraphs of 1–2000 characters each.',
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
            'Refresh the About editor before saving.',
        })
      }

      version = new Date(body.expectedUpdatedAt)

      if (
        !Number.isFinite(version.getTime()) ||
        version.toISOString() !== body.expectedUpdatedAt
      ) {
        return res.status(400).json({
          message:
            'Refresh the About editor before saving.',
        })
      }
    }

    try {
      const changes = {
        title: body.title.trim(),
        paragraphs: body.paragraphs.map(
          (paragraph) => paragraph.trim(),
        ),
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
              'This story changed. Refresh the editor before saving again.',
          })
        }
      }

      return res.json({
        saved: true,
        story: adminStory(record),
      })
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message:
            'This story changed. Refresh the editor before saving again.',
        })
      }

      console.error('Could not save About story.')

      return res.status(503).json({
        message:
          'The save could not be confirmed. Refresh the About editor to check.',
      })
    }
  })

  return router
}

function createPublicAboutRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('siteContent')

  router.use(noStore)

  // GET /api/about
  router.get('/', async (req, res) => {
    try {
      const record = await collection.findOne(
        { _id: documentId },
        {
          projection: {
            title: 1,
            paragraphs: 1,
          },
          maxTimeMS: 5000,
        },
      )

      return res.json({
        story: publicStory(record),
      })
    } catch {
      console.error('Could not load public About story.')

      return res.status(503).json({
        message: 'About content is temporarily unavailable.',
      })
    }
  })

  return router
}

module.exports = {
  createAdminAboutRouter,
  createPublicAboutRouter,
}