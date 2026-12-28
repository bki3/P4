const express = require('express')
const path = require('node:path')
const { stat } = require('node:fs/promises')

// Stable IDs keep existing PDF links working.
const resumeRoles = [
  {
    id: 'data-engineer',
    title: 'Junior Data Engineer',
    icon: 'bi-database',
    description:
      'Focused on databases, data preparation, Python, and information systems.',
  },
  {
    id: 'backend-developer',
    title: 'Backend Developer',
    icon: 'bi-server',
    description:
      'Focused on server-side development, REST APIs, and database integration.',
  },
  {
    id: 'it-support',
    title: 'IT Support',
    icon: 'bi-headset',
    description:
      'Focused on troubleshooting, technical assistance, and communication.',
  },
]

const uploadDirectory = path.join(
  __dirname,
  'storage',
  'project-uploads',
)

const pdfPath = /^\/api\/media\/([a-f0-9]{64}\.pdf)$/
const roleIds = resumeRoles.map((role) => role.id)

function roleFor(id) {
  return resumeRoles.find((role) => role.id === id)
}

function displayTitle(role, record) {
  return typeof record?.title === 'string' &&
    record.title.trim().length > 0 &&
    record.title.trim().length <= 100
    ? record.title.trim()
    : role.title
}

function displayDescription(role, record) {
  return typeof record?.description === 'string' &&
    record.description.trim().length > 0 &&
    record.description.trim().length <= 500
    ? record.description.trim()
    : role.description
}

function adminResume(role, record) {
  return {
    ...role,
    title: displayTitle(role, record),
    description: displayDescription(role, record),
    file:
      typeof record?.file === 'string' &&
      pdfPath.test(record.file)
        ? record.file
        : '',
    updatedAt: record?.updatedAt || null,
  }
}

// Mount after the existing admin authentication guard.
function createAdminResumesRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('resumes')

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  // GET /api/admin/resumes
  router.get('/', async (req, res) => {
    try {
      const records = await collection
        .find(
          { _id: { $in: roleIds } },
          {
            projection: {
              title: 1,
              description: 1,
              file: 1,
              updatedAt: 1,
            },
          },
        )
        .toArray()

      return res.json({
        resumes: resumeRoles.map((role) =>
          adminResume(
            role,
            records.find(
              (record) => record._id === role.id,
            ),
          ),
        ),
      })
    } catch {
      console.error('Could not load admin resumes.')

      return res.status(503).json({
        message: 'Resumes are temporarily unavailable.',
      })
    }
  })

  // PUT /api/admin/resumes/:id
  router.put('/:id', async (req, res) => {
    const role = roleFor(req.params.id)

    if (!role) {
      return res.status(404).json({
        message: 'Resume not found.',
      })
    }

    const body = req.body

    const allowedFields = [
      'file',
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
      typeof body.file !== 'string' ||
      (body.file !== '' && !pdfPath.test(body.file))
    ) {
      return res.status(400).json({
        message:
          'Choose an uploaded PDF or an empty file value.',
      })
    }

    const hasTitle = Object.prototype.hasOwnProperty.call(
      body,
      'title',
    )

    const hasDescription =
      Object.prototype.hasOwnProperty.call(
        body,
        'description',
      )

    if (
      hasTitle &&
      (
        typeof body.title !== 'string' ||
        !body.title.trim() ||
        body.title.trim().length > 100
      )
    ) {
      return res.status(400).json({
        message:
          'Enter a job title between 1 and 100 characters.',
      })
    }

    if (
      hasDescription &&
      (
        typeof body.description !== 'string' ||
        !body.description.trim() ||
        body.description.trim().length > 500
      )
    ) {
      return res.status(400).json({
        message:
          'Enter a description between 1 and 500 characters.',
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
            'Refresh the resume list before saving.',
        })
      }

      version = new Date(body.expectedUpdatedAt)

      if (
        !Number.isFinite(version.getTime()) ||
        version.toISOString() !== body.expectedUpdatedAt
      ) {
        return res.status(400).json({
          message:
            'Refresh the resume list before saving.',
        })
      }
    }

    if (body.file) {
      try {
        const filename = body.file.match(pdfPath)[1]

        const info = await stat(
          path.join(uploadDirectory, filename),
        )

        if (
          !info.isFile() ||
          info.size === 0 ||
          info.size > 10 * 1024 * 1024
        ) {
          return res.status(400).json({
            message:
              'Upload a PDF under 10 MB before saving.',
          })
        }
      } catch (error) {
        if (error.code === 'ENOENT') {
          return res.status(400).json({
            message:
              'The PDF was not found. Upload it again.',
          })
        }

        console.error('Could not check resume file.')

        return res.status(503).json({
          message:
            'The uploaded PDF could not be checked. Try again later.',
        })
      }
    }

    try {
      const updatedAt = new Date(
        version
          ? Math.max(Date.now(), version.getTime() + 1)
          : Date.now(),
      )

      let record

      if (version === null) {
        record = {
          _id: role.id,
          title: hasTitle
            ? body.title.trim()
            : role.title,
          description: hasDescription
            ? body.description.trim()
            : role.description,
          file: body.file,
          updatedAt,
        }

        await collection.insertOne(record)
      } else {
        record = await collection.findOneAndUpdate(
          {
            _id: role.id,
            updatedAt: version,
          },
          {
            $set: {
              file: body.file,
              updatedAt,
              ...(hasTitle
                ? { title: body.title.trim() }
                : {}),
              ...(hasDescription
                ? {
                    description:
                      body.description.trim(),
                  }
                : {}),
            },
          },
          {
            returnDocument: 'after',
            projection: {
              title: 1,
              description: 1,
              file: 1,
              updatedAt: 1,
            },
          },
        )

        if (!record) {
          return res.status(409).json({
            message:
              'This resume changed. Refresh the list before saving again.',
          })
        }
      }

      return res.json({
        saved: true,
        resume: adminResume(role, record),
      })
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message:
            'This resume changed. Refresh the list before saving again.',
        })
      }

      console.error('Could not save resume.')

      return res.status(503).json({
        message:
          'The save could not be confirmed. Refresh the resume list to check.',
      })
    }
  })

  return router
}

function createPublicResumesRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('resumes')

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  // GET /api/resumes
  router.get('/', async (req, res) => {
    try {
      const records = await collection
        .find(
          { _id: { $in: roleIds } },
          {
            projection: {
              title: 1,
              description: 1,
              file: 1,
            },
          },
        )
        .toArray()

      return res.json({
        resumes: resumeRoles.map((role) => {
          const record = records.find(
            (item) => item._id === role.id,
          )

          const available =
            typeof record?.file === 'string' &&
            pdfPath.test(record.file)

          return {
            ...role,
            title: displayTitle(role, record),
            description:
              displayDescription(role, record),
            available,
            viewUrl: available
              ? `/api/resumes/${role.id}/view`
              : '',
            downloadUrl: available
              ? `/api/resumes/${role.id}/download`
              : '',
          }
        }),
      })
    } catch {
      console.error('Could not load public resumes.')

      return res.status(503).json({
        message: 'Resumes are temporarily unavailable.',
      })
    }
  })

  async function servePDF(req, res, next) {
    const role = roleFor(req.params.id)

    if (!role) {
      return res.status(404).json({
        message: 'Resume not found.',
      })
    }

    try {
      const record = await collection.findOne(
        { _id: role.id },
        { projection: { file: 1 } },
      )

      const match =
        typeof record?.file === 'string' &&
        record.file.match(pdfPath)

      if (!match) {
        return res.status(404).json({
          message: 'Resume not available.',
        })
      }

      const filename = `bi-irie-${role.id}.pdf`

      const disposition = req.path.endsWith('/download')
        ? 'attachment'
        : 'inline'

      res.set('X-Content-Type-Options', 'nosniff')

      res.set(
        'Content-Security-Policy',
        "default-src 'none'; sandbox",
      )

      res.set(
        'Content-Disposition',
        `${disposition}; filename="${filename}"`,
      )

      res.type('application/pdf')

      return res.sendFile(
        match[1],
        {
          root: uploadDirectory,
          dotfiles: 'deny',
        },
        (error) => {
          if (!error) return
          if (res.headersSent) return next(error)

          if (
            error.code === 'ENOENT' ||
            error.status === 404
          ) {
            res.removeHeader('Content-Disposition')

            return res.status(404).json({
              message: 'Resume file not found.',
            })
          }

          next(error)
        },
      )
    } catch {
      console.error('Could not load resume PDF.')

      return res.status(503).json({
        message: 'The resume is temporarily unavailable.',
      })
    }
  }

  router.get('/:id/view', servePDF)
  router.get('/:id/download', servePDF)

  return router
}

module.exports = {
  createAdminResumesRouter,
  createPublicResumesRouter,
}