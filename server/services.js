const express = require('express')

// Stable IDs identify cards even after their titles change.
const defaultServices = [
  {
    id: 'web-development',
    title: 'Web & Backend Development',
    icon: 'bi-code-slash',
    description:
      'Building responsive websites, server logic, and database-connected applications using React, Node.js, PHP, and Django.',
  },
  {
    id: 'data-databases',
    title: 'Data & Databases',
    icon: 'bi-database',
    description:
      'Organizing application data, working with MongoDB and MySQL, and developing skills in data preparation and reporting.',
  },
  {
    id: 'it-support',
    title: 'IT Support',
    icon: 'bi-pc-display',
    description:
      'Helping troubleshoot software, connectivity, and everyday computer problems with clear communication and practical solutions.',
  },
]

const serviceIds = defaultServices.map(
  (service) => service.id,
)

function validText(value, maximum) {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= maximum
  )
}

function publicService(service, record) {
  return {
    id: service.id,
    title: validText(record?.title, 100)
      ? record.title.trim()
      : service.title,
    icon: service.icon,
    description: validText(record?.description, 500)
      ? record.description.trim()
      : service.description,
  }
}

function adminService(service, record) {
  return {
    ...publicService(service, record),
    updatedAt: record?.updatedAt || null,
  }
}

async function loadServices(collection, includeVersion) {
  const records = await collection
    .find(
      { _id: { $in: serviceIds } },
      {
        projection: {
          title: 1,
          description: 1,
          ...(includeVersion ? { updatedAt: 1 } : {}),
        },
      },
    )
    .toArray()

  return defaultServices.map((service) => {
    const record = records.find(
      (item) => item._id === service.id,
    )

    return includeVersion
      ? adminService(service, record)
      : publicService(service, record)
  })
}

function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store')
  next()
}

// Mount AFTER the existing admin authentication guard.
function createAdminServicesRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('services')

  router.use(noStore)

  // GET /api/admin/services
  // Defaults appear without creating database records.
  router.get('/', async (req, res) => {
    try {
      const services = await loadServices(collection, true)

      return res.json({ services })
    } catch {
      console.error('Could not load admin services.')

      return res.status(503).json({
        message: 'Services are temporarily unavailable.',
      })
    }
  })

  // PUT /api/admin/services/:id
  router.put('/:id', async (req, res) => {
    const service = defaultServices.find(
      (item) => item.id === req.params.id,
    )

    if (!service) {
      return res.status(404).json({
        message: 'Service not found.',
      })
    }

    const body = req.body

    const allowedFields = [
      'title',
      'description',
      'expectedUpdatedAt',
    ]

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).some(
        (key) => !allowedFields.includes(key),
      ) ||
      !validText(body.title, 100) ||
      !validText(body.description, 500)
    ) {
      return res.status(400).json({
        message:
          'Enter a title of 1–100 characters and a description of 1–500 characters.',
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
            'Refresh the service list before saving.',
        })
      }

      version = new Date(body.expectedUpdatedAt)

      if (
        !Number.isFinite(version.getTime()) ||
        version.toISOString() !== body.expectedUpdatedAt
      ) {
        return res.status(400).json({
          message:
            'Refresh the service list before saving.',
        })
      }
    }

    try {
      const changes = {
        title: body.title.trim(),
        description: body.description.trim(),
        updatedAt: new Date(
          version
            ? Math.max(Date.now(), version.getTime() + 1)
            : Date.now(),
        ),
      }

      let record

      if (version === null) {
        record = {
          _id: service.id,
          ...changes,
        }

        await collection.insertOne(record)
      } else {
        record = await collection.findOneAndUpdate(
          {
            _id: service.id,
            updatedAt: version,
          },
          {
            $set: changes,
          },
          {
            returnDocument: 'after',
            projection: {
              title: 1,
              description: 1,
              updatedAt: 1,
            },
          },
        )

        if (!record) {
          return res.status(409).json({
            message:
              'This service changed. Refresh the list before saving again.',
          })
        }
      }

      return res.json({
        saved: true,
        service: adminService(service, record),
      })
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message:
            'This service changed. Refresh the list before saving again.',
        })
      }

      console.error('Could not save service.')

      return res.status(503).json({
        message:
          'The save could not be confirmed. Refresh the service list to check.',
      })
    }
  })

  return router
}

function createPublicServicesRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('services')

  router.use(noStore)

  // GET /api/services
  router.get('/', async (req, res) => {
    try {
      const services = await loadServices(
        collection,
        false,
      )

      return res.json({ services })
    } catch {
      console.error('Could not load public services.')

      return res.status(503).json({
        message: 'Services are temporarily unavailable.',
      })
    }
  })

  return router
}

module.exports = {
  createAdminServicesRouter,
  createPublicServicesRouter,
}