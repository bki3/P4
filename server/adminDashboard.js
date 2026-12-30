const express = require('express')

// Use a consistent timezone for daily totals.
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

// Generate consecutive calendar dates, including today.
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

// Mount AFTER the existing admin authentication guard.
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

      // Include days with no messages.
      const dailyMessages = dates.map((date) => ({
        date,
        count: history.get(date) || 0,
      }))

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
        generatedAt: now.toISOString(),
      })
    } catch {
      console.error(
        'Could not load dashboard message statistics.',
      )

      return res.status(503).json({
        message:
          'Dashboard statistics are temporarily unavailable.',
      })
    }
  })

  return router
}

module.exports = createAdminDashboardRouter