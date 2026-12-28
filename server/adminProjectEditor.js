const express = require('express')

// Mount this router AFTER the admin login guard.
function createProjectEditorRouter({ database }) {
  const router = express.Router()
  const projects = database.collection('projects')

  const projection = {
    _id: 0,
    id: 1,
    title: 1,
    subtitle: 1,
    category: 1,
    projectGroup: 1,
    tags: 1,
    date: 1,
    readTime: 1,
    featuredImage: 1,
    imageAlt: 1,
    overview: 1,
    features: 1,
    technologies: 1,
    detailedContent: 1,
    links: 1,
    status: 1,
    isPlaceholder: 1,
    updatedAt: 1,
  }

  const allowedGroups = ['school', 'personal', 'other']

  function validateGroup(value) {
    if (!allowedGroups.includes(value)) {
      throw new Error(
        'Project group must be school, personal, or other.',
      )
    }

    return value
  }

  // Supply a group for older records without changing saved data on reads.
  function withProjectGroup(project) {
    if (allowedGroups.includes(project.projectGroup)) {
      return project
    }

    let projectGroup = 'other'

    if ([2, 3, 4, 7].includes(project.id)) {
      projectGroup = 'school'
    } else if ([1, 5, 6, 8].includes(project.id)) {
      projectGroup = 'personal'
    }

    return { ...project, projectGroup }
  }

  function projectId(value) {
    const id = Number(value)

    return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(id)
      ? id
      : null
  }

  function object(value, label) {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value)
    ) {
      throw new Error(`${label} must be an object.`)
    }

    return value
  }

  function text(value, label, maxLength, required = false) {
    if (typeof value !== 'string') {
      throw new Error(`${label} must be text.`)
    }

    const clean = value.trim()

    if ((required && !clean) || clean.length > maxLength) {
      throw new Error(
        `${label} must ${required ? 'contain text and ' : ''}be at most ${maxLength} characters.`,
      )
    }

    return clean
  }

  function list(value, label, maxItems, maxLength) {
    if (!Array.isArray(value) || value.length > maxItems) {
      throw new Error(
        `${label} must be a list of at most ${maxItems} items.`,
      )
    }

    return value.map((item) =>
      text(item, label, maxLength, true),
    )
  }

  function address(value, label) {
    const clean = text(value, label, 2000)

    if (!clean) return ''

    if (
      /^\/(?!\/)/.test(clean) &&
      !/[\\\s\u0000-\u001f]/.test(clean)
    ) {
      return clean
    }

    try {
      const url = new URL(clean)

      if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        /[\\\s\u0000-\u001f]/.test(clean)
      ) {
        throw new Error()
      }

      return clean
    } catch {
      throw new Error(
        `${label} must be an HTTP(S) URL or a path starting with /. `,
      )
    }
  }

  // Validate every editable field before saving.
  function validate(body) {
    object(body, 'Project')

    const allowed = [
      'title',
      'subtitle',
      'category',
      'projectGroup',
      'tags',
      'date',
      'readTime',
      'featuredImage',
      'imageAlt',
      'overview',
      'features',
      'technologies',
      'detailedContent',
      'links',
      'isPlaceholder',
      'expectedUpdatedAt',
    ]

    if (Object.keys(body).some((key) => !allowed.includes(key))) {
      throw new Error(
        'The request contains an unsupported field.',
      )
    }

    const expectedUpdatedAt = text(
      body.expectedUpdatedAt,
      'Saved version',
      40,
      true,
    )

    const version = new Date(expectedUpdatedAt)

    if (
      !Number.isFinite(version.getTime()) ||
      version.toISOString() !== expectedUpdatedAt
    ) {
      throw new Error('Reload the project before saving.')
    }

    const development = object(
      body.detailedContent,
      'Development process',
    )

    const links = object(body.links, 'Project links')

    if (typeof body.isPlaceholder !== 'boolean') {
      throw new Error('Sample content must be true or false.')
    }

    if (
      !Array.isArray(body.technologies) ||
      body.technologies.length > 20
    ) {
      throw new Error('Use at most 20 technologies.')
    }

    const technologies = body.technologies.map((item) => {
      object(item, 'Technology')

      const icon = text(item.icon, 'Technology icon', 80)
      const color = text(item.color, 'Technology color', 80)

      if (icon && !/^bi-[a-z0-9-]+$/.test(icon)) {
        throw new Error(
          'Use a Bootstrap icon name such as bi-code-square.',
        )
      }

      if (color && !/^text-[a-z0-9-]+$/.test(color)) {
        throw new Error(
          'Use a color class such as text-info, or leave it empty.',
        )
      }

      return {
        name: text(item.name, 'Technology name', 100, true),
        description: text(
          item.description,
          'Technology description',
          500,
        ),
        icon,
        color,
      }
    })

    return {
      version,
      changes: {
        title: text(body.title, 'Title', 150, true),
        subtitle: text(body.subtitle, 'Subtitle', 500),
        category: text(body.category, 'Category', 100, true),

        // Older editor requests can omit the group.
        // Omitting it preserves the currently saved value.
        ...(body.projectGroup === undefined
          ? {}
          : {
              projectGroup: validateGroup(body.projectGroup),
            }),

        tags: list(body.tags, 'Tags', 20, 60),
        date: text(body.date, 'Display date', 80),
        readTime: text(body.readTime, 'Reading time', 40),
        featuredImage: address(body.featuredImage, 'Image'),
        imageAlt: text(body.imageAlt, 'Image description', 300),
        overview: list(
          body.overview,
          'Overview paragraphs',
          20,
          3000,
        ),
        features: list(body.features, 'Features', 30, 500),
        technologies,
        detailedContent: {
          planning: text(
            development.planning,
            'Planning and design',
            8000,
          ),
          implementation: text(
            development.implementation,
            'Implementation',
            8000,
          ),
          challenges: text(
            development.challenges,
            'Challenges and solutions',
            8000,
          ),
          results: text(
            development.results,
            'Results and impact',
            8000,
          ),
        },
        links: {
          live: address(links.live, 'Live website'),
          github: address(links.github, 'GitHub link'),
          download: address(links.download, 'Download link'),
        },
        isPlaceholder: body.isPlaceholder,
      },
    }
  }

  // ==================================================
  // CREATE A PROJECT
  // POST /api/admin/projects
  // ==================================================

  router.post('/', async (req, res) => {
    let title
    let category
    let projectGroup

    try {
      const body = object(req.body, 'New project')

      if (
        Object.keys(body).some(
          (key) =>
            !['title', 'category', 'projectGroup'].includes(key),
        )
      ) {
        throw new Error(
          'Send only a title, category, and optional projectGroup for a new project.',
        )
      }

      title = text(body.title, 'Title', 150, true)
      category = text(body.category, 'Category', 100, true)

      projectGroup = validateGroup(
        body.projectGroup === undefined
          ? 'other'
          : body.projectGroup,
      )
    } catch (error) {
      return res.status(400).json({
        message: error.message,
      })
    }

    try {
      await projects.createIndex({ id: 1 }, { unique: true })

      const latest = await projects.findOne(
        {},
        {
          sort: { id: -1 },
          projection: { _id: 0, id: 1 },
        },
      )

      const highestId = latest?.id ?? 0

      if (!Number.isSafeInteger(highestId) || highestId < 0) {
        throw new Error('Invalid project ID sequence.')
      }

      // Retain the counter after deletion so new IDs are not reused.
      const counters = database.collection('cmsCounters')
      const counterKey = { _id: 'projectId' }

      try {
        await counters.updateOne(
          counterKey,
          { $max: { value: highestId } },
          { upsert: true },
        )
      } catch (error) {
        if (error.code !== 11000) throw error

        await counters.updateOne(
          counterKey,
          { $max: { value: highestId } },
        )
      }

      const sequence = await counters.findOneAndUpdate(
        {
          ...counterKey,
          value: { $lt: Number.MAX_SAFE_INTEGER },
        },
        { $inc: { value: 1 } },
        { returnDocument: 'after' },
      )

      if (!sequence || !Number.isSafeInteger(sequence.value)) {
        throw new Error('No project ID available.')
      }

      const lastInOrder = await projects.findOne(
        {},
        {
          sort: { sortOrder: -1 },
          projection: { _id: 0, sortOrder: 1 },
        },
      )

      const sortOrder = Number.isSafeInteger(lastInOrder?.sortOrder)
        ? lastInOrder.sortOrder + 1
        : 0

      const now = new Date()

      const project = {
        id: sequence.value,
        title,
        subtitle: '',
        category,
        projectGroup,
        tags: [],
        date: '',
        readTime: '',
        featuredImage: '',
        imageAlt: '',
        overview: [],
        features: [],
        technologies: [],
        detailedContent: {
          planning: '',
          implementation: '',
          challenges: '',
          results: '',
        },
        links: {
          live: '',
          github: '',
          download: '',
        },
        status: 'draft',
        isPlaceholder: false,
        sortOrder,
        createdAt: now,
        updatedAt: now,
      }

      await projects.insertOne(project)

      const result = {}

      for (const [key, include] of Object.entries(projection)) {
        if (include === 1) {
          result[key] = project[key]
        }
      }

      return res.status(201).json({
        created: true,
        project: result,
      })
    } catch {
      console.error('Could not create project draft.')

      return res.status(503).json({
        message:
          'Creation could not be confirmed. Refresh the project list before trying again.',
      })
    }
  })

  // ==================================================
  // DELETE A PROJECT
  // DELETE /api/admin/projects/:id
  // ==================================================

  router.delete('/:id', async (req, res) => {
    const id = projectId(req.params.id)

    if (id === null) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      })
    }

    let version

    try {
      const body = object(req.body, 'Delete request')

      if (
        Object.keys(body).some(
          (key) => key !== 'expectedUpdatedAt',
        )
      ) {
        throw new Error(
          'Send only the saved version when deleting.',
        )
      }

      const expectedUpdatedAt = text(
        body.expectedUpdatedAt,
        'Saved version',
        40,
        true,
      )

      version = new Date(expectedUpdatedAt)

      if (
        !Number.isFinite(version.getTime()) ||
        version.toISOString() !== expectedUpdatedAt
      ) {
        throw new Error(
          'Refresh the project list before deleting.',
        )
      }
    } catch (error) {
      return res.status(400).json({
        message: error.message,
      })
    }

    try {
      const result = await projects.deleteOne({
        id,
        updatedAt: version,
      })

      if (result.deletedCount === 1) {
        return res.json({
          deleted: true,
          id,
        })
      }

      const existing = await projects.findOne(
        { id },
        { projection: { _id: 0, id: 1 } },
      )

      if (!existing) {
        return res.status(404).json({
          message: 'Project not found.',
        })
      }

      return res.status(409).json({
        message:
          'The project changed. Refresh the list before deleting it.',
      })
    } catch {
      console.error('Could not delete project.')

      return res.status(503).json({
        message:
          'Deletion could not be confirmed. Refresh the project list to check.',
      })
    }
  })

  // ==================================================
  // LOAD THE COMPLETE ARTICLE
  // GET /api/admin/projects/:id
  // ==================================================

  router.get('/:id', async (req, res) => {
    const id = projectId(req.params.id)

    if (id === null) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      })
    }

    try {
      const project = await projects.findOne(
        { id },
        { projection },
      )

      if (!project) {
        return res.status(404).json({
          message: 'Project not found.',
        })
      }

      return res.json({
        project: withProjectGroup(project),
      })
    } catch {
      console.error('Could not load project editor.')

      return res.status(503).json({
        message:
          'The project could not be loaded. Please try again.',
      })
    }
  })

  // ==================================================
  // SAVE A DRAFT
  // PUT /api/admin/projects/:id
  // ==================================================

  router.put('/:id', async (req, res) => {
    const id = projectId(req.params.id)

    if (id === null) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      })
    }

    let validated

    try {
      validated = validate(req.body)
    } catch (error) {
      return res.status(400).json({
        message: error.message,
      })
    }

    try {
      const project = await projects.findOneAndUpdate(
        {
          id,
          status: 'draft',
          updatedAt: validated.version,
        },
        {
          $set: {
            ...validated.changes,
            updatedAt: new Date(),
          },
        },
        {
          returnDocument: 'after',
          projection,
        },
      )

      if (!project) {
        const existing = await projects.findOne(
          { id },
          { projection: { status: 1 } },
        )

        if (!existing) {
          return res.status(404).json({
            message: 'Project not found.',
          })
        }

        return res.status(409).json({
          message:
            existing.status !== 'draft'
              ? 'Only draft projects can be edited at this stage.'
              : 'This project changed after you opened it. Reopen the editor before saving again.',
        })
      }

      return res.json({
        saved: true,
        project: withProjectGroup(project),
      })
    } catch {
      console.error('Could not save project draft.')

      return res.status(503).json({
        message:
          'The save could not be confirmed. Reopen the project to check before trying again.',
      })
    }
  })

  // ==================================================
  // PUBLISH OR RETURN TO DRAFT
  // PATCH /api/admin/projects/:id/status
  // ==================================================

  router.patch('/:id/status', async (req, res) => {
    const id = projectId(req.params.id)

    if (id === null) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      })
    }

    const body = req.body

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).some(
        (key) => !['status', 'expectedUpdatedAt'].includes(key),
      ) ||
      !['draft', 'published'].includes(body.status) ||
      typeof body.expectedUpdatedAt !== 'string'
    ) {
      return res.status(400).json({
        message: 'Send a valid status and saved version.',
      })
    }

    const version = new Date(body.expectedUpdatedAt)

    if (
      !Number.isFinite(version.getTime()) ||
      version.toISOString() !== body.expectedUpdatedAt
    ) {
      return res.status(400).json({
        message: 'Refresh the project list before trying again.',
      })
    }

    try {
      const current = await projects.findOne(
        { id },
        { projection },
      )

      if (!current) {
        return res.status(404).json({
          message: 'Project not found.',
        })
      }

      if (!['draft', 'published'].includes(current.status)) {
        return res.status(409).json({
          message: 'This project has an unsupported status.',
        })
      }

      if (
        !(current.updatedAt instanceof Date) ||
        current.updatedAt.getTime() !== version.getTime()
      ) {
        return res.status(409).json({
          message:
            'The project changed. Refresh the project list before trying again.',
        })
      }

      let changes = {}

      if (body.status === 'published') {
        if (current.isPlaceholder !== false) {
          return res.status(400).json({
            message:
              'Replace the sample content, uncheck the sample content box in the editor, and save the draft before publishing.',
          })
        }

        const article = {}

        for (const key of Object.keys(projection)) {
          if (!['_id', 'id', 'status', 'updatedAt'].includes(key)) {
            article[key] = current[key]
          }
        }

        try {
          changes = validate({
            ...article,
            projectGroup: withProjectGroup(current).projectGroup,
            expectedUpdatedAt: body.expectedUpdatedAt,
          }).changes

          if (changes.overview.length === 0) {
            return res.status(400).json({
              message: 'Add a project overview before publishing.',
            })
          }
        } catch (error) {
          return res.status(400).json({
            message: error.message,
          })
        }
      }

      const project = await projects.findOneAndUpdate(
        {
          id,
          status: current.status,
          updatedAt: version,
        },
        {
          $set: {
            ...changes,
            status: body.status,
            updatedAt: new Date(),
          },
        },
        {
          returnDocument: 'after',
          projection,
        },
      )

      if (!project) {
        return res.status(409).json({
          message:
            'The project changed. Refresh the project list before trying again.',
        })
      }

      return res.json({
        saved: true,
        project: withProjectGroup(project),
      })
    } catch {
      console.error('Could not change project publication status.')

      return res.status(503).json({
        message:
          'The status change could not be confirmed. Refresh the project list to check.',
      })
    }
  })

  return router
}

module.exports = createProjectEditorRouter