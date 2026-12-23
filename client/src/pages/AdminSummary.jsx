import { useEffect, useState } from 'react'

const cards = [
  {
    key: 'totalMessages',
    label: 'Total messages',
    icon: 'bi-envelope',
  },
  {
    key: 'unreadMessages',
    label: 'Unread messages',
    icon: 'bi-envelope-exclamation',
  },
  {
    key: 'readMessages',
    label: 'Read messages',
    icon: 'bi-envelope-open',
  },
]

function AdminSummary({ onSessionExpired }) {
  const [summary, setSummary] = useState({
    status: 'loading',
    counts: null,
  })

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadSummary() {
      try {
        const response = await fetch('/api/admin/summary', {
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        })

        const result = await response.json().catch(() => null)

        if (!active) return

        if (response.status === 401) {
          onSessionExpired()
          return
        }

        const validCounts = cards.every(({ key }) =>
          Number.isSafeInteger(result?.[key]) && result[key] >= 0,
        )

        if (!response.ok || !validCounts) {
          throw new Error('Unable to load dashboard counts.')
        }

        setSummary({
          status: 'ready',
          counts: result,
        })
      } catch {
        if (active) {
          setSummary({
            status: 'error',
            counts: null,
          })
        }
      }
    }

    loadSummary()

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt, onSessionExpired])

  function refresh() {
    setSummary({
      status: 'loading',
      counts: null,
    })

    setAttempt((value) => value + 1)
  }

  return (
    <div
      className="admin-summary"
      aria-labelledby="admin-summary-title"
    >
      <div className="admin-dashboard-heading">
        <h2 id="admin-summary-title">Message overview</h2>

        <button
          className="admin-button"
          type="button"
          onClick={refresh}
          disabled={summary.status === 'loading'}
        >
          Refresh counts
        </button>
      </div>

      {summary.status === 'loading' && (
        <p role="status">Loading dashboard counts…</p>
      )}

      {summary.status === 'error' && (
        <p className="admin-error" role="alert">
          Counts could not be loaded. Click Refresh counts to try again.
        </p>
      )}

      {summary.status === 'ready' && (
        <div className="admin-summary-grid">
          {cards.map((card) => (
            <div className="admin-summary-card" key={card.key}>
              <i
                className={`bi ${card.icon}`}
                aria-hidden="true"
              ></i>

              <p className="admin-summary-value">
                {summary.counts[card.key].toLocaleString()}
              </p>

              <p className="admin-summary-label">
                {card.label}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AdminSummary