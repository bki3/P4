const express = require('express')

// Preserve the original grouping for records without a saved group.
function publicProject(project) {
  const allowedGroups = ['school', 'personal', 'other']
  let projectGroup = project.projectGroup

  if (!allowedGroups.includes(projectGroup)) {
    if ([2, 3, 4, 7].includes(project.id)) {
      projectGroup = 'school'
    } else if ([1, 5, 6, 8].includes(project.id)) {
      projectGroup = 'personal'
    } else {
      projectGroup = 'other'
    }
  }

  return { ...project, projectGroup }
}

function createPublicProjectsRouter({ database }) {
  const router = express.Router()
  const collection = database.collection('projects')

  // Fields used by the project cards.
  const previewFields = {
    _id: 0,
    id: 1,
    title: 1,
    subtitle: 1,
    category: 1,
    projectGroup: 1,
    featuredImage: 1,
    imageAlt: 1,
    isPlaceholder: 1,
  }

  // Additional fields used by the complete article.
  const articleFields = {
    ...previewFields,
    tags: 1,
    date: 1,
    readTime: 1,
    overview: 1,
    features: 1,
    technologies: 1,
    detailedContent: 1,
    links: 1,
  }

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  // GET /api/projects
  router.get('/', async (req, res) => {
    try {
      const projects = await collection
        .find(
          { status: 'published' },
          { projection: previewFields },
        )
        .sort({ sortOrder: 1, id: 1 })
        .limit(100)
        .toArray()

      return res.json({
        projects: projects.map(publicProject),
      })
    } catch {
      console.error('Could not load public project list.')

      return res.status(503).json({
        message:
          'Projects are temporarily unavailable. Please try again.',
      })
    }
  })

  // GET /api/projects/:id
  router.get('/:id', async (req, res) => {
    const rawId = req.params.id
    const id = Number(rawId)

    if (
      !/^[1-9]\d*$/.test(rawId) ||
      !Number.isSafeInteger(id)
    ) {
      return res.status(404).json({
        message: 'Project not found.',
      })
    }

    try {
      const project = await collection.findOne(
        { id, status: 'published' },
        { projection: articleFields },
      )

      // Draft articles remain private.
      if (!project) {
        return res.status(404).json({
          message: 'Project not found.',
        })
      }

      return res.json({
        project: publicProject(project),
      })
    } catch {
      console.error('Could not load public project article.')

      return res.status(503).json({
        message:
          'This project is temporarily unavailable. Please try again.',
      })
    }
  })

  return router
}

module.exports = createPublicProjectsRouter