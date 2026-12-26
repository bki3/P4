import { Fragment, useEffect, useState } from 'react'

import MessageStatus from './MessageStatus.jsx'
import MessageDelete from './MessageDelete.jsx'
import './AdminProjects.css'
import './AdminMessages.css'

function receivedDate(value) {
  const date = new Date(value)

  return Number.isFinite(date.getTime())
    ? date.toLocaleString()
    : '—'
}

function AdminMessages({ onSessionExpired }) {
  const [inbox, setInbox] = useState({
    status: 'loading',
    messages: [],
  })
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [openedId, setOpenedId] = useState(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch('/api/admin/messages', {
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

        if (!response.ok || !Array.isArray(result?.messages)) {
          throw new Error('Unable to load messages.')
        }

        setInbox({
          status: 'ready',
          messages: result.messages,
        })
      } catch {
        if (active) {
          setInbox({
            status: 'error',
            messages: [],
          })
        }
      }
    }

    load()

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt, onSessionExpired])

  function refresh() {
    setNotice('')
    setOpenedId(null)
    setInbox({ status: 'loading', messages: [] })
    setAttempt((value) => value + 1)
  }

  function statusChanged(updated) {
    setInbox((previous) => ({
      ...previous,
      messages: previous.messages.map((message) =>
        message.id === updated.id
          ? { ...message, status: updated.status }
          : message,
      ),
    }))

    setNotice(`Message marked as ${updated.status}.`)
  }

  function deleted(id) {
    setInbox((previous) => ({
      ...previous,
      messages: previous.messages.filter(
        (message) => message.id !== id,
      ),
    }))

    setOpenedId((previous) => previous === id ? null : previous)
    setNotice('Message deleted.')
  }

  const query = search.trim().toLowerCase()

  const visible = inbox.messages.filter((message) =>
    (filter === 'all' || message.status === filter) &&
    `${message.name} ${message.email} ${message.subject}`
      .toLowerCase()
      .includes(query),
  )

  const unread = inbox.messages.filter(
    (message) => message.status === 'unread',
  ).length

  return (
    <div className="admin-inbox admin-workspace-note admin-messages-panel">
      <header className="admin-projects-heading">
        <div>
          <span className="admin-eyebrow">Inbox</span>
          <h2 id="admin-messages-title">Contact messages</h2>
          <p>Search and manage your 50 newest messages.</p>
        </div>

        <button
          className="admin-button"
          type="button"
          onClick={refresh}
          disabled={inbox.status === 'loading'}
        >
          <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
          Refresh
        </button>
      </header>

      {notice && (
        <p className="admin-projects-notice" role="status">
          {notice}
        </p>
      )}

      {inbox.status === 'loading' && (
        <p role="status">Loading messages…</p>
      )}

      {inbox.status === 'error' && (
        <p className="admin-error" role="alert">
          Messages could not be loaded. Click Refresh to try again.
        </p>
      )}

      {inbox.status === 'ready' && (
        <div className="admin-projects-table-card">
          <div className="admin-projects-toolbar">
            <label className="admin-projects-search">
              <span className="admin-projects-sr-only">
                Search sender, email, or subject
              </span>

              <i className="bi bi-search" aria-hidden="true"></i>

              <input
                type="search"
                placeholder="Search messages…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <label className="admin-projects-filter">
              <span className="admin-projects-sr-only">
                Filter message status
              </span>

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="all">All messages</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
              </select>
            </label>

            <p className="admin-projects-count" role="status">
              {unread} unread in loaded messages
            </p>
          </div>

          <div
            className="admin-projects-table-scroll"
            role="region"
            aria-label="Contact messages table"
            tabIndex={0}
          >
            <table className="admin-project-table admin-messages-table">
              <caption className="admin-projects-sr-only">
                Your newest contact messages and actions
              </caption>

              <thead>
                <tr>
                  <th scope="col">Sender</th>
                  <th scope="col">Subject</th>
                  <th scope="col">Status</th>
                  <th scope="col">Received</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>

              <tbody>
                {visible.map((message) => (
                  <Fragment key={message.id}>
                    <tr
                      className={
                        message.status === 'unread'
                          ? 'admin-message-unread-row'
                          : ''
                      }
                    >
                      <th scope="row" className="admin-message-sender">
                        <strong>{message.name}</strong>
                        <span>{message.email}</span>
                      </th>

                      <td className="admin-message-subject">
                        {message.subject}
                      </td>

                      <td>
                        <span
                          className={`admin-project-status ${
                            message.status === 'unread'
                              ? 'is-draft'
                              : 'is-published'
                          }`}
                        >
                          {message.status}
                        </span>
                      </td>

                      <td className="admin-message-received">
                        {receivedDate(message.createdAt)}
                      </td>

                      <td>
                        <div className="admin-message-row-actions">
                          <button
                            className="admin-message-icon-button"
                            type="button"
                            title={
                              openedId === message.id
                                ? 'Close message'
                                : 'Open message'
                            }
                            aria-label={`${
                              openedId === message.id ? 'Close' : 'Open'
                            } message: ${message.subject}`}
                            aria-expanded={openedId === message.id}
                            aria-controls={
                              openedId === message.id
                                ? `message-body-${message.id}`
                                : undefined
                            }
                            onClick={() =>
                              setOpenedId((previous) =>
                                previous === message.id ? null : message.id,
                              )
                            }
                          >
                            <i
                              className={`bi ${
                                openedId === message.id
                                  ? 'bi-x-lg'
                                  : 'bi-eye'
                              }`}
                              aria-hidden="true"
                            ></i>
                          </button>

                          <MessageStatus
                            id={message.id}
                            status={message.status}
                            compact
                            onChanged={statusChanged}
                            onSessionExpired={onSessionExpired}
                          />

                          <MessageDelete
                            id={message.id}
                            subject={message.subject}
                            compact
                            onDeleted={deleted}
                            onSessionExpired={onSessionExpired}
                          />
                        </div>
                      </td>
                    </tr>

                    {openedId === message.id && (
                      <tr className="admin-message-reader-row">
                        <td colSpan={5}>
                          <article
                            className="admin-message-reader"
                            id={`message-body-${message.id}`}
                          >
                            <h3>{message.subject}</h3>

                            <p className="admin-message-reader-meta">
                              From {message.name} · {message.email}
                            </p>

                            <p className="admin-message-reader-text">
                              {message.message}
                            </p>
                          </article>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}

                {visible.length === 0 && (
                  <tr>
                    <td colSpan={5} className="admin-projects-empty">
                      {inbox.messages.length === 0
                        ? 'No contact messages yet.'
                        : 'No messages match your search or filter.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="admin-projects-footer">
            Showing {visible.length} of {inbox.messages.length} loaded
            messages. Refresh to load the newest 50.
          </p>
        </div>
      )}
    </div>
  )
}

export default AdminMessages