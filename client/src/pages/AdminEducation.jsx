import { useEffect, useRef, useState } from 'react'
import './AdminEducation.css'

const educationIds = [
  'njit',
  'essex-county-college',
  'felix-houphouet-boigny',
]

const fields = [
  {
    name: 'school',
    label: 'School name',
    maximum: 150,
    required: true,
    wide: true,
  },
  {
    name: 'major',
    label: 'Major / field of study',
    maximum: 120,
    required: true,
  },
  {
    name: 'minor',
    label: 'Minor (optional)',
    maximum: 120,
    required: false,
  },
  {
    name: 'qualification',
    label: 'Degree / qualification (optional)',
    maximum: 120,
    required: false,
  },
  {
    name: 'dateLabel',
    label: 'Date label',
    maximum: 40,
    required: true,
  },
  {
    name: 'date',
    label: 'Display date',
    maximum: 80,
    required: true,
  },
  {
    name: 'description',
    label: 'Description',
    maximum: 500,
    required: true,
    wide: true,
  },
]

function validVersion(value) {
  if (value === null) return true

  if (
    typeof value !== 'string' ||
    value.length > 40
  ) {
    return false
  }

  const date = new Date(value)

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString() === value
  )
}

function validEntry(entry) {
  return Boolean(
    entry &&
    educationIds.includes(entry.id) &&
    validVersion(entry.updatedAt) &&
    fields.every(({ name, maximum, required }) =>
      typeof entry[name] === 'string' &&
      entry[name].length <= maximum &&
      (!required || entry[name].trim().length > 0),
    ),
  )
}

function entryFields(entry) {
  return Object.fromEntries(
    fields.map(({ name }) => [name, entry[name]]),
  )
}

// ==================================================
// 1. EDIT THE SELECTED SCHOOL
// ==================================================

function EducationEditor({
  record,
  onSaved,
  onSessionExpired,
  onBusyChange,
}) {
  const [draft, setDraft] = useState(
    () => entryFields(record),
  )

  const [busy, setBusy] = useState(false)
  const [blocked, setBlocked] = useState(false)

  const [feedback, setFeedback] = useState({
    type: '',
    message: '',
  })

  const submitting = useRef(false)
  const active = useRef(true)
  const controller = useRef(null)

  useEffect(() => {
    active.current = true

    return () => {
      active.current = false
      controller.current?.abort()
    }
  }, [])

  const changed = fields.some(
    ({ name }) => draft[name] !== record[name],
  )

  function updateField(name, value) {
    setDraft((previous) => ({
      ...previous,
      [name]: value,
    }))

    setFeedback({
      type: '',
      message: '',
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (
      submitting.current ||
      blocked ||
      !changed
    ) {
      return
    }

    const changes = Object.fromEntries(
      fields.map(({ name }) => [
        name,
        draft[name].trim(),
      ]),
    )

    if (
      !fields.every(({ name, maximum, required }) =>
        changes[name].length <= maximum &&
        (!required || changes[name].length > 0),
      )
    ) {
      setFeedback({
        type: 'error',
        message:
          'Complete the required fields within their length limits.',
      })

      return
    }

    submitting.current = true
    setBusy(true)
    onBusyChange(true)

    setFeedback({
      type: '',
      message: '',
    })

    controller.current = new AbortController()

    try {
      const response = await fetch(
        `/api/admin/education/${record.id}`,
        {
          method: 'PUT',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          signal: controller.current.signal,
          body: JSON.stringify({
            ...changes,
            expectedUpdatedAt: record.updatedAt,
          }),
        },
      )

      const result = await response.json().catch(() => null)

      if (!active.current) return

      if (response.status === 401) {
        onSessionExpired()
        return
      }

      if (response.status === 400) {
        setFeedback({
          type: 'error',
          message:
            typeof result?.message === 'string'
              ? result.message
              : 'Check your education details and try again.',
        })

        return
      }

      if (response.status === 409) {
        setBlocked(true)

        setFeedback({
          type: 'error',
          message:
            'This entry changed in another session. Click Refresh education before editing again.',
        })

        return
      }

      const saved = result?.education

      if (
        !response.ok ||
        result?.saved !== true ||
        !validEntry(saved) ||
        saved.id !== record.id ||
        saved.updatedAt === null ||
        (
          record.updatedAt !== null &&
          new Date(saved.updatedAt).getTime() <=
            new Date(record.updatedAt).getTime()
        ) ||
        !fields.every(
          ({ name }) => saved[name] === changes[name],
        )
      ) {
        throw new Error('Save not confirmed.')
      }

      setDraft(entryFields(saved))
      onSaved(saved)

      setFeedback({
        type: 'success',
        message: 'Education details saved.',
      })
    } catch {
      if (active.current) {
        setBlocked(true)

        setFeedback({
          type: 'error',
          message:
            'The save could not be confirmed. Click Refresh education to check before saving again.',
        })
      }
    } finally {
      submitting.current = false

      if (active.current) {
        setBusy(false)
        onBusyChange(false)
      }
    }
  }

  return (
    <article className="admin-education-editor">
      <header className="admin-education-editor-heading">
        <span
          className="admin-education-icon"
          aria-hidden="true"
        >
          <i className="bi bi-mortarboard"></i>
        </span>

        <div>
          <h3>{record.school}</h3>
          <p>
            Update this entry on your public Skills page.
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        aria-busy={busy}
      >
        <fieldset
          className="admin-education-fields"
          disabled={busy || blocked}
        >
          <legend className="admin-education-form-legend">
            Education details
          </legend>

          {fields.map((field) => {
            const id =
              `education-${record.id}-${field.name}`

            return (
              <div
                className={`admin-education-field${
                  field.wide ? ' is-wide' : ''
                }`}
                key={field.name}
              >
                <label htmlFor={id}>
                  {field.label}
                </label>

                {field.name === 'description' ? (
                  <>
                    <textarea
                      id={id}
                      name={field.name}
                      value={draft[field.name]}
                      rows={4}
                      maxLength={field.maximum}
                      required={field.required}
                      aria-describedby={`${id}-count`}
                      onChange={(event) =>
                        updateField(
                          field.name,
                          event.target.value,
                        )
                      }
                    />

                    <span
                      className="admin-education-character-count"
                      id={`${id}-count`}
                    >
                      {draft.description.length}/
                      {field.maximum} characters
                    </span>
                  </>
                ) : (
                  <input
                    id={id}
                    name={field.name}
                    type="text"
                    value={draft[field.name]}
                    maxLength={field.maximum}
                    required={field.required}
                    onChange={(event) =>
                      updateField(
                        field.name,
                        event.target.value,
                      )
                    }
                  />
                )}
              </div>
            )
          })}
        </fieldset>

        {feedback.message && (
          <p
            className={`admin-education-feedback ${
              feedback.type === 'error'
                ? 'is-error'
                : 'is-success'
            }`}
            role={
              feedback.type === 'error'
                ? 'alert'
                : 'status'
            }
          >
            {feedback.message}
          </p>
        )}

        <footer className="admin-education-save-row">
          <p>
            Saving updates the public entry immediately.
          </p>

          <button
            className="admin-button"
            type="submit"
            disabled={busy || blocked || !changed}
          >
            {busy ? 'Saving…' : 'Save education'}
          </button>
        </footer>
      </form>
    </article>
  )
}

// ==================================================
// 2. LOAD EDUCATION AND CHOOSE A SCHOOL
// ==================================================

function AdminEducation({ onSessionExpired }) {
  const [state, setState] = useState({
    status: 'loading',
    education: [],
  })

  const [attempt, setAttempt] = useState(0)

  const [selectedId, setSelectedId] = useState(
    educationIds[0],
  )

  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch(
          '/api/admin/education',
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
          !Array.isArray(result?.education) ||
          result.education.length !== educationIds.length ||
          !result.education.every(validEntry) ||
          new Set(
            result.education.map((entry) => entry.id),
          ).size !== educationIds.length
        ) {
          throw new Error('Unable to load education.')
        }

        setState({
          status: 'ready',
          education: educationIds.map((id) =>
            result.education.find(
              (entry) => entry.id === id,
            ),
          ),
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            education: [],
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
    if (saving) return

    setState({
      status: 'loading',
      education: [],
    })

    setAttempt((value) => value + 1)
  }

  function handleSaved(entry) {
    setState((previous) => ({
      ...previous,
      education: previous.education.map((item) =>
        item.id === entry.id ? entry : item,
      ),
    }))
  }

  const selected = state.education.find(
    (entry) => entry.id === selectedId,
  )

  return (
    <section
      className="admin-education"
      aria-labelledby="admin-education-title"
    >
      <header className="admin-education-heading">
        <div>
          <h2 id="admin-education-title">
            Education entries
          </h2>

          <p>
            Select a school to update its details.
            Save changes before switching schools
            or refreshing.
          </p>
        </div>

        <button
          className="admin-button"
          type="button"
          onClick={refresh}
          disabled={
            saving || state.status === 'loading'
          }
        >
          Refresh education
        </button>
      </header>

      {state.status === 'loading' && (
        <p role="status">Loading education…</p>
      )}

      {state.status === 'error' && (
        <p className="admin-error" role="alert">
          Education could not be loaded. Click
          Refresh education to try again.
        </p>
      )}

      {state.status === 'ready' && selected && (
        <>
          <div
            className="admin-education-school-list"
            role="group"
            aria-label="Choose a school"
          >
            {state.education.map((entry, index) => (
              <button
                className={`admin-education-school${
                  entry.id === selectedId
                    ? ' is-active'
                    : ''
                }`}
                type="button"
                key={entry.id}
                aria-pressed={entry.id === selectedId}
                disabled={saving}
                onClick={() => setSelectedId(entry.id)}
              >
                <span
                  className="admin-education-school-number"
                  aria-hidden="true"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>

                <span>{entry.school}</span>
              </button>
            ))}
          </div>

          <EducationEditor
            key={`${selected.id}-${attempt}`}
            record={selected}
            onSaved={handleSaved}
            onSessionExpired={onSessionExpired}
            onBusyChange={setSaving}
          />
        </>
      )}
    </section>
  )
}

export default AdminEducation