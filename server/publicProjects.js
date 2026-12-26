const express = require('express')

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

      return res.json({ projects })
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

      return res.json({ project })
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