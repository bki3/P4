import { useEffect, useRef, useState } from 'react'
import './AdminServices.css'

const serviceIds = [
  'web-development',
  'data-databases',
  'it-support',
]

function validService(service) {
  if (
    !service ||
    !serviceIds.includes(service.id) ||
    typeof service.title !== 'string' ||
    !service.title.trim() ||
    service.title.length > 100 ||
    typeof service.description !== 'string' ||
    !service.description.trim() ||
    service.description.length > 500 ||
    typeof service.icon !== 'string' ||
    !/^bi-[a-z0-9-]+$/.test(service.icon)
  ) {
    return false
  }

  if (service.updatedAt === null) return true
  if (typeof service.updatedAt !== 'string') return false

  const date = new Date(service.updatedAt)

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString() === service.updatedAt
  )
}

function ServiceCard({
  service,
  onSaved,
  onBusyChange,
  onSessionExpired,
}) {
  const [title, setTitle] = useState(service.title)
  const [description, setDescription] = useState(
    service.description,
  )

  const [busy, setBusy] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [error, setError] = useState('')

  const submitting = useRef(false)

  const changed =
    title.trim() !== service.title ||
    description.trim() !== service.description

  async function handleSubmit(event) {
    event.preventDefault()

    if (submitting.current || blocked || !changed) return

    const savedTitle = title.trim()
    const savedDescription = description.trim()

    if (
      !savedTitle ||
      savedTitle.length > 100 ||
      !savedDescription ||
      savedDescription.length > 500
    ) {
      setError(
        'Enter a title of 1–100 characters and a description of 1–500 characters.',
      )
      return
    }

    submitting.current = true
    setBusy(true)
    setError('')
    onBusyChange(service.id, true)

    let saved

    try {
      const response = await fetch(
        `/api/admin/services/${service.id}`,
        {
          method: 'PUT',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify({
            title: savedTitle,
            description: savedDescription,
            expectedUpdatedAt: service.updatedAt,
          }),
        },
      )

      const result = await response.json().catch(() => null)

      if (response.status === 401) {
        onSessionExpired()
        return
      }

      if (
        !response.ok ||
        result?.saved !== true ||
        !validService(result.service) ||
        result.service.updatedAt === null ||
        result.service.id !== service.id ||
        result.service.title !== savedTitle ||
        result.service.description !== savedDescription
      ) {
        throw new Error(
          result?.message ||
            'The save could not be confirmed.',
        )
      }

      saved = result.service
    } catch (failure) {
      setBlocked(true)

      setError(
        failure instanceof TypeError
          ? 'The save could not be confirmed. Refresh services to check the saved version.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setBusy(false)
      onBusyChange(service.id, false)
    }

    if (saved) {
      onSaved(saved)
    }
  }

  return (
    <article
      className="admin-service-card"
      aria-busy={busy}
    >
      <header className="admin-service-card-heading">
        <span className="admin-service-icon">
          <i
            className={`bi ${service.icon}`}
            aria-hidden="true"
          ></i>
        </span>

        <h3>{service.title}</h3>
      </header>

      <form
        className="admin-service-form"
        onSubmit={handleSubmit}
      >
        <label htmlFor={`service-title-${service.id}`}>
          Service title
        </label>

        <input
          id={`service-title-${service.id}`}
          type="text"
          value={title}
          maxLength={100}
          required
          disabled={busy || blocked}
          onChange={(event) => {
            setTitle(event.target.value)
            setError('')
          }}
        />

        <label
          htmlFor={`service-description-${service.id}`}
        >
          Description
        </label>

        <textarea
          id={`service-description-${service.id}`}
          value={description}
          rows={5}
          maxLength={500}
          required
          disabled={busy || blocked}
          aria-describedby={`service-count-${service.id}`}
          onChange={(event) => {
            setDescription(event.target.value)
            setError('')
          }}
        />

        <p
          className="admin-service-count"
          id={`service-count-${service.id}`}
        >
          {description.length}/500 characters
        </p>

        <button
          className="admin-button"
          type="submit"
          disabled={
            busy ||
            blocked ||
            !changed ||
            !title.trim() ||
            !description.trim()
          }
        >
          {busy ? 'Saving…' : 'Save details'}
        </button>
      </form>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {blocked && (
        <p className="admin-service-help">
          Click Refresh services before trying again.
        </p>
      )}
    </article>
  )
}

function AdminServices({ onSessionExpired }) {
  const [state, setState] = useState({
    status: 'loading',
    services: [],
  })

  const [attempt, setAttempt] = useState(0)
  const [busyIds, setBusyIds] = useState([])
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch(
          '/api/admin/services',
          {
            credentials: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
          },
        )

        const result = await response
          .json()
          .catch(() => null)

        if (!active) return

        if (response.status === 401) {
          onSessionExpired()
          return
        }

        if (
          !response.ok ||
          !Array.isArray(result?.services) ||
          result.services.length !== serviceIds.length ||
          !result.services.every(validService) ||
          new Set(
            result.services.map((item) => item.id),
          ).size !== serviceIds.length
        ) {
          throw new Error('Unable to load services.')
        }

        setState({
          status: 'ready',
          services: serviceIds.map((id) =>
            result.services.find(
              (service) => service.id === id,
            ),
          ),
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            services: [],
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

  function handleSaved(service) {
    setState((previous) => ({
      ...previous,
      services: previous.services.map((item) =>
        item.id === service.id ? service : item,
      ),
    }))

    setNotice(`Updated: ${service.title}.`)
  }

  function handleBusyChange(id, busy) {
    setBusyIds((previous) =>
      busy
        ? [...new Set([...previous, id])]
        : previous.filter((item) => item !== id),
    )
  }

  function refresh() {
    if (busyIds.length > 0) return

    setNotice('')

    setState({
      status: 'loading',
      services: [],
    })

    setAttempt((value) => value + 1)
  }

  return (
    <section
      className="admin-workspace-note admin-services-panel"
      aria-labelledby="admin-services-title"
    >
      <div className="admin-dashboard-heading">
        <div>
          <h2 id="admin-services-title">Services</h2>

          <p>
            Edit the titles and descriptions in “How I Can
            Help.” Saved changes appear when visitors load
            the Services page.
          </p>
        </div>

        <button
          className="admin-button"
          type="button"
          onClick={refresh}
          disabled={
            state.status === 'loading' ||
            busyIds.length > 0
          }
        >
          Refresh services
        </button>
      </div>

      {notice && (
        <p
          className="admin-services-notice"
          role="status"
        >
          {notice}
        </p>
      )}

      {state.status === 'loading' && (
        <p role="status">Loading services…</p>
      )}

      {state.status === 'error' && (
        <p className="admin-error" role="alert">
          Services could not be loaded. Click Refresh
          services to try again.
        </p>
      )}

      {state.status === 'ready' && (
        <div className="admin-services-grid">
          {state.services.map((service) => (
            <ServiceCard
              key={`${service.id}:${service.updatedAt}`}
              service={service}
              onSaved={handleSaved}
              onBusyChange={handleBusyChange}
              onSessionExpired={onSessionExpired}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default AdminServices