const express = require('express')

// Starting content from the current public Skills page.
const defaultSkillGroups = [
  {
    id: 'frontend-development',
    title: 'Frontend Development',
    technologies: [
      { name: 'HTML5', value: 90 },
      { name: 'CSS', value: 90 },
      { name: 'Bootstrap', value: 85 },
      { name: 'JavaScript', value: 85 },
      { name: 'React', value: 80 },
      { name: 'Next.js', value: 75 },
    ],
  },
  {
    id: 'backend-development',
    title: 'Backend Development',
    technologies: [
      { name: 'Node.js', value: 85 },
      { name: 'Express', value: 85 },
      { name: 'PHP', value: 85 },
      { name: 'Python', value: 80 },
      { name: 'Django', value: 80 },
    ],
  },
  {
    id: 'databases',
    title: 'Databases',
    technologies: [
      { name: 'MongoDB', value: 85 },
      { name: 'MySQL', value: 85 },
      { name: 'MongoDB Compass', value: 80 },
    ],
  },
  {
    id: 'cloud-ai',
    title: 'Cloud & AI',
    technologies: [
      { name: 'Cloud Fundamentals', value: 75 },
      { name: 'Generative AI', value: 80 },
      { name: 'AI-Assisted Development', value: 80 },
    ],
  },
  {
    id: 'development-workflow',
    title: 'Development Workflow',
    technologies: [
      { name: 'Git', value: 85 },
      { name: 'GitHub', value: 90 },
      { name: 'VS Code', value: 90 },
      { name: 'npm', value: 85 },
      { name: 'Vite', value: 80 },
    ],
  },
  {
    id: 'api-development-testing',
    title: 'API Development & Testing',
    technologies: [
      { name: 'REST APIs', value: 85 },
      { name: 'JSON', value: 90 },
      { name: 'CRUD', value: 85 },
      { name: 'API Testing', value: 80 },
    ],
  },
]

const groupIds = defaultSkillGroups.map(
  (group) => group.id,
)

function validTitle(value) {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= 100
  )
}

// Copy only approved fields.
// Percentages must be whole numbers from 0 to 100.
function normalizeTechnologies(value) {
  if (!Array.isArray(value) || value.length > 30) {
    return null
  }

  const names = new Set()
  const technologies = []

  for (const item of value) {
    if (
      !item ||
      typeof item !== 'object' ||
      Array.isArray(item) ||
      Object.keys(item).some(
        (key) => !['name', 'value'].includes(key),
      ) ||
      typeof item.name !== 'string' ||
      !item.name.trim() ||
      item.name.trim().length > 60 ||
      !Number.isInteger(item.value) ||
      item.value < 0 ||
      item.value > 100
    ) {
      return null
    }

    const name = item.name.trim()
    const normalizedName = name.toLowerCase()

    if (names.has(normalizedName)) {
      return null
    }

    names.add(normalizedName)

    technologies.push({
      name,
      value: item.value,
    })
  }

  return technologies
}

function publicGroup(group, record) {
  return {
    id: group.id,
    title: validTitle(record?.title)
      ? record.title.trim()
      : group.title,
    technologies:
      normalizeTechnologies(record?.technologies) ||
      group.technologies.map((item) => ({ ...item })),
  }
}

function adminGroup(group, record) {
  return {
    ...publicGroup(group, record),
    updatedAt: record?.updatedAt || null,
  }
}

async function loadGroups(collection, includeVersion) {
  const records = await collection
    .find(
      { _id: { $in: groupIds } },
      {
        projection: {
          title: 1,
          technologies: 1,
          ...(includeVersion ? { updatedAt: 1 } : {}),
        },
      },
    )
    .toArray()

  return defaultSkillGroups.map((group) => {
    const record = records.find(
      (item) => item._id === group.id,
    )

    return includeVersion
      ? adminGroup(group, record)
      : publicGroup(group, record)
  })
}

function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store')
  next()
}

// Mount AFTER the existing admin authentication guard.
function createAdminSkillsRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('skillGroups')

  router.use(noStore)

  // GET /api/admin/skills
  router.get('/', async (req, res) => {
    try {
      const skillGroups = await loadGroups(
        collection,
        true,
      )

      return res.json({ skillGroups })
    } catch {
      console.error('Could not load admin skills.')

      return res.status(503).json({
        message: 'Skills are temporarily unavailable.',
      })
    }
  })

  // PUT /api/admin/skills/:id
  router.put('/:id', async (req, res) => {
    const group = defaultSkillGroups.find(
      (item) => item.id === req.params.id,
    )

    if (!group) {
      return res.status(404).json({
        message: 'Skill category not found.',
      })
    }

    const body = req.body

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).some(
        (key) =>
          ![
            'title',
            'technologies',
            'expectedUpdatedAt',
          ].includes(key),
      ) ||
      !validTitle(body.title)
    ) {
      return res.status(400).json({
        message:
          'Enter a category title between 1 and 100 characters.',
      })
    }

    const technologies = normalizeTechnologies(
      body.technologies,
    )

    if (technologies === null) {
      return res.status(400).json({
        message:
          'Use up to 30 skills with unique names of 1–60 characters and whole-number percentages from 0 to 100.',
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
            'Refresh the skills list before saving.',
        })
      }

      version = new Date(body.expectedUpdatedAt)

      if (
        !Number.isFinite(version.getTime()) ||
        version.toISOString() !== body.expectedUpdatedAt
      ) {
        return res.status(400).json({
          message:
            'Refresh the skills list before saving.',
        })
      }
    }

    try {
      const changes = {
        title: body.title.trim(),
        technologies,
        updatedAt: new Date(
          version
            ? Math.max(Date.now(), version.getTime() + 1)
            : Date.now(),
        ),
      }

      let record

      if (version === null) {
        record = {
          _id: group.id,
          ...changes,
        }

        await collection.insertOne(record)
      } else {
        record = await collection.findOneAndUpdate(
          {
            _id: group.id,
            updatedAt: version,
          },
          {
            $set: changes,
          },
          {
            returnDocument: 'after',
            projection: {
              title: 1,
              technologies: 1,
              updatedAt: 1,
            },
          },
        )

        if (!record) {
          return res.status(409).json({
            message:
              'This category changed. Refresh the list before saving again.',
          })
        }
      }

      return res.json({
        saved: true,
        skillGroup: adminGroup(group, record),
      })
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message:
            'This category changed. Refresh the list before saving again.',
        })
      }

      console.error('Could not save skill category.')

      return res.status(503).json({
        message:
          'The save could not be confirmed. Refresh the skills list to check.',
      })
    }
  })

  return router
}

function createPublicSkillsRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('skillGroups')

  router.use(noStore)

  // GET /api/skills
  router.get('/', async (req, res) => {
    try {
      const skillGroups = await loadGroups(
        collection,
        false,
      )

      return res.json({ skillGroups })
    } catch {
      console.error('Could not load public skills.')

      return res.status(503).json({
        message: 'Skills are temporarily unavailable.',
      })
    }
  })

  return router
}

module.exports = {
  createAdminSkillsRouter,
  createPublicSkillsRouter,
}