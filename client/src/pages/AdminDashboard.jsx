import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './AdminDashboard.css'

const dayMilliseconds = 24 * 60 * 60 * 1000

const numberFormat = new Intl.NumberFormat('en-US')

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

function displayDate(value) {
  return dateFormat.format(
    new Date(`${value}T00:00:00.000Z`),
  )
}

function validCount(value) {
  return Number.isSafeInteger(value) && value >= 0
}

function validContent(content) {
  const projects = content?.projects
  const resumes = content?.resumes

  return (
    validCount(projects?.total) &&
    validCount(projects?.published) &&
    validCount(projects?.drafts) &&
    projects.published + projects.drafts <= projects.total &&
    validCount(resumes?.total) &&
    validCount(resumes?.available) &&
    validCount(resumes?.missing) &&
    resumes.available + resumes.missing === resumes.total
  )
}

function validDashboard(data, days) {
  if (
    !data ||
    data.periodDays !== days ||
    data.timeZone !== 'America/New_York' ||
    !validCount(data.totals?.messages) ||
    !validCount(data.totals?.unread) ||
    !validCount(data.totals?.read) ||
    !validCount(data.periodTotal) ||
    !validContent(data.content) ||
    !Array.isArray(data.dailyMessages) ||
    data.dailyMessages.length !== days
  ) {
    return false
  }

  let previous = null
  let sum = 0

  for (const day of data.dailyMessages) {
    if (
      !day ||
      typeof day.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day.date) ||
      !validCount(day.count)
    ) {
      return false
    }

    const date = new Date(`${day.date}T00:00:00.000Z`)
    const timestamp = date.getTime()

    if (
      !Number.isFinite(timestamp) ||
      date.toISOString().slice(0, 10) !== day.date ||
      (
        previous !== null &&
        timestamp - previous !== dayMilliseconds
      )
    ) {
      return false
    }

    previous = timestamp
    sum += day.count
  }

  return (
    Number.isSafeInteger(sum) &&
    sum === data.periodTotal &&
    data.periodTotal <= data.totals.messages &&
    data.totals.unread + data.totals.read <=
      data.totals.messages
  )
}

// ==================================================
// 1. MESSAGE GRAPH
// ==================================================

function MessageChart({ days, total }) {
  const width = 760
  const height = 280
  const left = 48
  const right = 16
  const top = 20
  const bottom = 40

  const plotWidth = width - left - right
  const plotHeight = height - top - bottom

  const maximum = Math.max(
    0,
    ...days.map((day) => day.count),
  )

  const step = Math.max(1, Math.ceil(maximum / 4))
  const ceiling = step * 4
  const band = plotWidth / days.length
  const barWidth = Math.min(40, band * 0.64)

  const labelEvery =
    days.length > 7 ? Math.ceil(days.length / 6) : 1

  return (
    <div className="dashboard-chart-scroll">
      <svg
        className="dashboard-message-chart"
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        role="img"
        aria-label="Saved contact messages by day"
      >
        <title>Saved contact messages by day</title>

        <desc>
          {total} messages in this period. Exact daily counts
          are available in the table below.
        </desc>

        {[0, 1, 2, 3, 4].map((index) => {
          const count = index * step

          const y =
            top +
            plotHeight -
            (count / ceiling) * plotHeight

          return (
            <g key={count}>
              <line
                className="dashboard-chart-gridline"
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
              />

              <text
                className="dashboard-chart-label"
                x={left - 10}
                y={y + 4}
                textAnchor="end"
              >
                {numberFormat.format(count)}
              </text>
            </g>
          )
        })}

        {days.map((day, index) => {
          const x =
            left +
            band * index +
            (band - barWidth) / 2

          const barHeight =
            (day.count / ceiling) * plotHeight

          return (
            <g key={day.date}>
              <rect
                className="dashboard-chart-bar"
                x={x}
                y={top + plotHeight - barHeight}
                width={barWidth}
                height={barHeight}
                rx={4}
              >
                <title>
                  {displayDate(day.date)}:{' '}
                  {numberFormat.format(day.count)} messages
                </title>
              </rect>

              {(
                index % labelEvery === 0 ||
                index === days.length - 1
              ) && (
                <text
                  className="dashboard-chart-label"
                  x={left + band * (index + 0.5)}
                  y={height - 12}
                  textAnchor="middle"
                >
                  {displayDate(day.date)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ==================================================
// 2. WEBSITE CONTENT COUNTS
// ==================================================

function ContentOverview({ content }) {
  const cards = [
    {
      label: 'Published projects',
      value: content.projects.published,
      icon: 'bi-globe',
    },
    {
      label: 'Draft projects',
      value: content.projects.drafts,
      icon: 'bi-file-earmark-text',
    },
    {
      label: 'Available resumes',
      value: content.resumes.available,
      icon: 'bi-file-earmark-check',
    },
    {
      label: 'Resumes missing a PDF',
      value: content.resumes.missing,
      icon: 'bi-file-earmark-excel',
    },
  ]

  return (
    <section
      className="dashboard-content-overview"
      aria-labelledby="dashboard-content-title"
    >
      <div className="dashboard-chart-heading">
        <div>
          <h3 id="dashboard-content-title">
            Website content
          </h3>

          <p>
            Current totals, independent of the graph period.
          </p>
        </div>

        <span className="dashboard-chart-total">
          {numberFormat.format(content.projects.total)} projects
        </span>
      </div>

      <div className="dashboard-stat-grid">
        {cards.map((card) => (
          <article
            className="dashboard-stat-card"
            key={card.label}
          >
            <span className="dashboard-stat-icon">
              <i
                className={`bi ${card.icon}`}
                aria-hidden="true"
              ></i>
            </span>

            <p className="dashboard-stat-value">
              {numberFormat.format(card.value)}
            </p>

            <h3>{card.label}</h3>
          </article>
        ))}
      </div>

      <div className="dashboard-content-actions">
        <Link
          className="dashboard-content-link"
          to="/admin/projects"
        >
          Manage projects
        </Link>

        <Link
          className="dashboard-content-link"
          to="/admin/resumes"
        >
          Manage resumes
        </Link>
      </div>

      <p className="dashboard-chart-note">
        Available resumes have an uploaded PDF present on
        the server. Draft projects remain private until
        published.
      </p>
    </section>
  )
}

// ==================================================
// 3. DASHBOARD
// ==================================================

function AdminDashboard({ onSessionExpired }) {
  const [period, setPeriod] = useState(30)
  const [attempt, setAttempt] = useState(0)

  const [state, setState] = useState({
    status: 'loading',
    data: null,
    requestPeriod: 30,
  })

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch(
          `/api/admin/dashboard?days=${period}`,
          {
            credentials: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
          },
        )

        const result = await response.json().catch(() => null)

        if (!active) return

        if (response.status === 401) {
          onSessionExpired()
          return
        }

        if (
          !response.ok ||
          !validDashboard(result, period)
        ) {
          throw new Error(
            'Unable to load dashboard statistics.',
          )
        }

        setState({
          status: 'ready',
          data: result,
          requestPeriod: period,
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            data: null,
            requestPeriod: period,
          })
        }
      }
    }

    load()

    return () => {
      active = false
      controller.abort()
    }
  }, [period, attempt, onSessionExpired])

  function choosePeriod(value) {
    if (value === period) return

    setState({
      status: 'loading',
      data: null,
      requestPeriod: value,
    })

    setPeriod(value)
  }

  function refresh() {
    setState({
      status: 'loading',
      data: null,
      requestPeriod: period,
    })

    setAttempt((value) => value + 1)
  }

  const data = state.data

  const status =
    state.requestPeriod === period
      ? state.status
      : 'loading'

  return (
    <section
      className="dashboard-overview"
      aria-labelledby="dashboard-activity-title"
    >
      <div className="dashboard-overview-heading">
        <div>
          <h2 id="dashboard-activity-title">
            Message activity
          </h2>

          <p>
            See how often people contact you through
            your website.
          </p>
        </div>

        <div className="dashboard-overview-controls">
          <div
            className="dashboard-period-control"
            role="group"
            aria-label="Message graph period"
          >
            {[7, 30].map((days) => (
              <button
                key={days}
                type="button"
                aria-pressed={period === days}
                className={`dashboard-period-button ${
                  period === days ? 'is-active' : ''
                }`}
                onClick={() => choosePeriod(days)}
              >
                {days} days
              </button>
            ))}
          </div>

          <button
            className="admin-button"
            type="button"
            onClick={refresh}
            disabled={status === 'loading'}
          >
            Refresh
          </button>
        </div>
      </div>

      {status === 'loading' && (
        <p role="status">
          Loading dashboard statistics…
        </p>
      )}

      {status === 'error' && (
        <p className="admin-error" role="alert">
          Statistics could not be loaded. Click Refresh
          to try again.
        </p>
      )}

      {status === 'ready' && data && (
        <>
          <div className="dashboard-stat-grid">
            {[
              {
                label: 'Messages saved',
                value: data.totals.messages,
                icon: 'bi-envelope',
              },
              {
                label: 'Unread messages',
                value: data.totals.unread,
                icon: 'bi-envelope-exclamation',
              },
              {
                label: 'Read messages',
                value: data.totals.read,
                icon: 'bi-envelope-open',
              },
              {
                label: `Last ${period} days`,
                value: data.periodTotal,
                icon: 'bi-bar-chart',
              },
            ].map((card) => (
              <article
                className="dashboard-stat-card"
                key={card.label}
              >
                <span className="dashboard-stat-icon">
                  <i
                    className={`bi ${card.icon}`}
                    aria-hidden="true"
                  ></i>
                </span>

                <p className="dashboard-stat-value">
                  {numberFormat.format(card.value)}
                </p>

                <h3>{card.label}</h3>
              </article>
            ))}
          </div>

          <figure className="dashboard-chart-card">
            <figcaption className="dashboard-chart-heading">
              <div>
                <h3>Contact messages by day</h3>

                <p>
                  {displayDate(data.dailyMessages[0].date)}
                  {' – '}
                  {displayDate(
                    data.dailyMessages[
                      data.dailyMessages.length - 1
                    ].date,
                  )}
                </p>
              </div>

              <span className="dashboard-chart-total">
                {numberFormat.format(data.periodTotal)} messages
              </span>
            </figcaption>

            <MessageChart
              days={data.dailyMessages}
              total={data.periodTotal}
            />

            {data.periodTotal === 0 && (
              <p className="dashboard-chart-empty">
                No saved messages were received during
                this period.
              </p>
            )}

            <p className="dashboard-chart-note">
              Daily counts use New York time. Today is
              still in progress. Deleted messages are
              excluded.
            </p>
          </figure>

          <details className="dashboard-daily-details">
            <summary>View daily counts</summary>

            <div className="dashboard-table-scroll">
              <table className="dashboard-daily-table">
                <caption>
                  Saved contact messages for the selected period
                </caption>

                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Messages</th>
                  </tr>
                </thead>

                <tbody>
                  {data.dailyMessages.map((day) => (
                    <tr key={day.date}>
                      <th scope="row">
                        <time dateTime={day.date}>
                          {day.date}
                        </time>
                      </th>

                      <td>
                        {numberFormat.format(day.count)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          <ContentOverview content={data.content} />
        </>
      )}
    </section>
  )
}

export default AdminDashboard