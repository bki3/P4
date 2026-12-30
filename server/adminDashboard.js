const express = require('express')
const path = require('node:path')
const { stat } = require('node:fs/promises')

const resumeIds = [
  'data-engineer',
  'backend-developer',
  'it-support',
]

const uploadDirectory = path.join(
  __dirname,
  'storage',
  'project-uploads',
)

const pdfPath = /^\/api\/media\/([a-f0-9]{64}\.pdf)$/

async function resumeFileExists(record) {
  const match =
    typeof record?.file === 'string'
      ? record.file.match(pdfPath)
      : null

  if (!match) return false

  try {
    const info = await stat(
      path.join(uploadDirectory, match[1]),
    )

    return (
      info.isFile() &&
      info.size > 0 &&
      info.size <= 10 * 1024 * 1024
    )
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code)) {
      return false
    }

    throw error
  }
}

async function loadContentOverview(database) {
  const [projectCounts, resumeRecords] = await Promise.all([
    database
      .collection('projects')
      .aggregate(
        [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              published: {
                $sum: {
                  $cond: [
                    { $eq: ['$status', 'published'] },
                    1,
                    0,
                  ],
                },
              },
              drafts: {
                $sum: {
                  $cond: [
                    { $eq: ['$status', 'draft'] },
                    1,
                    0,
                  ],
                },
              },
            },
          },
        ],
        { maxTimeMS: 5000 },
      )
      .toArray(),

    database
      .collection('resumes')
      .find(
        { _id: { $in: resumeIds } },
        {
          projection: { file: 1 },
          maxTimeMS: 5000,
        },
      )
      .toArray(),
  ])

  const projects = projectCounts[0] || {
    total: 0,
    published: 0,
    drafts: 0,
  }

  // Include all three resume slots, even before their first save.
  const availability = await Promise.all(
    resumeIds.map((id) =>
      resumeFileExists(
        resumeRecords.find((record) => record._id === id),
      ),
    ),
  )

  const available = availability.filter(Boolean).length

  return {
    projects: {
      total: projects.total,
      published: projects.published,
      drafts: projects.drafts,
    },
    resumes: {
      total: resumeIds.length,
      available,
      missing: resumeIds.length - available,
    },
  }
}

// Use one consistent timezone for daily message totals.
const timeZone = 'America/New_York'
const dayMilliseconds = 24 * 60 * 60 * 1000

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function localDateKey(date) {
  const parts = dateFormatter.formatToParts(date)

  const part = (type) =>
    parts.find((item) => item.type === type).value

  return `${part('year')}-${part('month')}-${part('day')}`
}

function buildDateKeys(now, days) {
  const today = new Date(
    `${localDateKey(now)}T00:00:00.000Z`,
  )

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(
      today.getTime() -
        (days - 1 - index) * dayMilliseconds,
    )

    return date.toISOString().slice(0, 10)
  })
}

// Mount after the existing admin authentication guard.
function createAdminDashboardRouter({ database }) {
  const router = express.Router()
  const messages = database.collection('contactMessages')

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  // GET /api/admin/dashboard?days=7
  // Also supports days=30.
  router.get('/', async (req, res) => {
    const requestedDays = req.query.days

    if (
      requestedDays !== undefined &&
      !['7', '30'].includes(requestedDays)
    ) {
      return res.status(400).json({
        message: 'Choose a 7-day or 30-day period.',
      })
    }

    const periodDays = requestedDays === '30' ? 30 : 7
    const now = new Date()
    const dates = buildDateKeys(now, periodDays)

    // Read a wider UTC range, then filter local dates.
    const earliest = new Date(
      new Date(
        `${dates[0]}T00:00:00.000Z`,
      ).getTime() - dayMilliseconds,
    )

    try {
      const [result] = await messages
        .aggregate(
          [
            {
              $facet: {
                counts: [
                  {
                    $group: {
                      _id: null,
                      messages: { $sum: 1 },
                      unread: {
                        $sum: {
                          $cond: [
                            { $eq: ['$status', 'unread'] },
                            1,
                            0,
                          ],
                        },
                      },
                      read: {
                        $sum: {
                          $cond: [
                            { $eq: ['$status', 'read'] },
                            1,
                            0,
                          ],
                        },
                      },
                    },
                  },
                ],

                history: [
                  {
                    $match: {
                      createdAt: {
                        $type: 'date',
                        $gte: earliest,
                        $lte: now,
                      },
                    },
                  },
                  {
                    $project: {
                      date: {
                        $dateToString: {
                          format: '%Y-%m-%d',
                          date: '$createdAt',
                          timezone: timeZone,
                        },
                      },
                    },
                  },
                  {
                    $match: {
                      date: {
                        $gte: dates[0],
                        $lte: dates[dates.length - 1],
                      },
                    },
                  },
                  {
                    $group: {
                      _id: '$date',
                      count: { $sum: 1 },
                    },
                  },
                ],
              },
            },
          ],
          { maxTimeMS: 5000 },
        )
        .toArray()

      const totals = result.counts[0] || {
        messages: 0,
        unread: 0,
        read: 0,
      }

      const history = new Map(
        result.history.map((item) => [
          item._id,
          item.count,
        ]),
      )

      // Include days without messages.
      const dailyMessages = dates.map((date) => ({
        date,
        count: history.get(date) || 0,
      }))

      const content = await loadContentOverview(database)

      return res.json({
        periodDays,
        timeZone,
        totals: {
          messages: totals.messages,
          unread: totals.unread,
          read: totals.read,
        },
        periodTotal: dailyMessages.reduce(
          (total, day) => total + day.count,
          0,
        ),
        dailyMessages,
        content,
        generatedAt: now.toISOString(),
      })
    } catch {
      console.error('Could not load dashboard statistics.')

      return res.status(503).json({
        message:
          'Dashboard statistics are temporarily unavailable.',
      })
    }
  })

  return router
}

module.exports = createAdminDashboardRouter