import { useEffect, useId, useRef, useState } from 'react'
import './AdminMentors.css'

const mentorFields = [
  ['name', 'Full name', 100, true],
  ['role', 'Role or title', 80, true],
  ['school', 'School / organization', 120, true],
  ['profileUrl', 'Profile link (optional)', 1000, false],
]

// ==================================================
// 1. VALIDATION
// ==================================================

function hasControlCharacters(value) {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0)
    return code <= 31 || code === 127
  })
}

function validImage(value) {
  if (
    typeof value !== 'string' ||
    value.length > 500
  ) {
    return false
  }

  const image = value.trim()

  if (hasControlCharacters(image)) return false

  return (
    image === '' ||
    /^\/api\/media\/[a-f0-9]{64}\.webp$/.test(image) ||
    /^\/image\/[^/\\?#%]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(
      image,
    )
  )
}

function validProfile(value) {
  if (
    typeof value !== 'string' ||
    value.length > 1000
  ) {
    return false
  }

  const link = value.trim()

  if (!link) return true

  if (
    hasControlCharacters(link) ||
    !/^https:\/\//i.test(link) ||
    /[\s\\]/.test(link)
  ) {
    return false
  }

  try {
    const url = new URL(link)

    return (
      url.protocol === 'https:' &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

function validMentors(mentors) {
  if (!Array.isArray(mentors) || mentors.length > 30) {
    return false
  }

  const ids = new Set()

  return mentors.every((mentor) => {
    if (
      !mentor ||
      typeof mentor.id !== 'string' ||
      !/^[a-z0-9][a-z0-9-]{0,63}$/.test(mentor.id) ||
      ids.has(mentor.id)
    ) {
      return false
    }

    ids.add(mentor.id)

    return (
      mentorFields.every(
        ([name, , maximum, required]) =>
          typeof mentor[name] === 'string' &&
          mentor[name].trim().length <= maximum &&
          (!required || mentor[name].trim().length > 0),
      ) &&
      validImage(mentor.image) &&
      validProfile(mentor.profileUrl)
    )
  })
}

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

function cleanMentors(mentors) {
  return mentors.map((mentor) => ({
    id: mentor.id,
    name: mentor.name.trim(),
    role: mentor.role.trim(),
    school: mentor.school.trim(),
    image: mentor.image.trim(),
    profileUrl: mentor.profileUrl.trim(),
  }))
}

// ==================================================
// 2. MENTOR PHOTO UPLOAD
// ==================================================

function MentorPhoto({
  mentor,
  disabled,
  onUploaded,
  onBusyChange,
  onSessionExpired,
}) {
  const inputId = useId()

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [failedURL, setFailedURL] = useState('')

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

  async function upload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file || submitting.current || disabled) return

    setError('')
    setNotice('')

    if (
      !/\.(jpe?g|png|webp)$/i.test(file.name) ||
      file.size === 0 ||
      file.size > 5 * 1024 * 1024
    ) {
      setError(
        'Choose a JPG, PNG, or WebP image up to 5 MB.',
      )
      return
    }

    submitting.current = true
    setBusy(true)
    onBusyChange(true)

    controller.current = new AbortController()

    const body = new FormData()
    body.append('file', file)

    try {
      const response = await fetch(
        '/api/admin/uploads/image',
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'X-Admin-Request': '1',
          },
          body,
          signal: controller.current.signal,
        },
      )

      const result = await response.json().catch(() => null)

      if (!active.current) return

      if (response.status === 401) {
        onSessionExpired()
        return
      }

      if (
        !response.ok ||
        result?.uploaded !== true ||
        result.kind !== 'image' ||
        typeof result.url !== 'string' ||
        !/^\/api\/media\/[a-f0-9]{64}\.webp$/.test(
          result.url,
        )
      ) {
        throw new Error('Photo upload failed.')
      }

      onUploaded(result.url)

      setNotice(
        'Photo uploaded. Save mentors to apply it.',
      )
    } catch {
      if (active.current) {
        setError(
          'The photo upload could not be confirmed. Please try again.',
        )
      }
    } finally {
      submitting.current = false

      if (active.current) {
        setBusy(false)
        onBusyChange(false)
      }
    }
  }

  const image = validImage(mentor.image)
    ? mentor.image.trim()
    : ''

  return (
    <div
      className="admin-mentor-photo"
      aria-busy={busy}
    >
      <div className="admin-mentor-photo-preview">
        {image && image !== failedURL ? (
          <img
            src={image}
            alt={
              mentor.name.trim()
                ? `Photo of ${mentor.name.trim()}`
                : 'Mentor photo'
            }
            onError={() => setFailedURL(image)}
          />
        ) : (
          <i
            className="bi bi-person"
            aria-hidden="true"
          ></i>
        )}
      </div>

      <div className="admin-mentor-photo-controls">
        <label htmlFor={inputId}>
          Upload mentor photo
        </label>

        <input
          id={inputId}
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          disabled={disabled || busy}
          onChange={upload}
        />

        <p>
          JPG, PNG, or WebP · Maximum 5 MB.
          The upload starts when you choose a file.
        </p>

        {image && (
          <button
            className="admin-mentors-secondary"
            type="button"
            disabled={disabled || busy}
            onClick={() => {
              onUploaded('')
              setError('')
              setNotice(
                'Photo removed from this draft. Save mentors to apply it.',
              )
            }}
          >
            Remove photo
          </button>
        )}

        {busy && (
          <p role="status">Uploading photo…</p>
        )}

        {notice && (
          <p
            className="admin-mentors-success"
            role="status"
          >
            {notice}
          </p>
        )}

        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}

        {image && image === failedURL && (
          <p className="admin-error">
            Photo preview unavailable. Check the path
            or upload a new photo.
          </p>
        )}
      </div>
    </div>
  )
}

// ==================================================
// 3. EDIT THE MENTOR LIST
// ==================================================

function MentorsForm({
  initialMentors,
  version,
  onSaved,
  onSessionExpired,
  onBusyChange,
}) {
  const [draft, setDraft] = useState(() =>
    initialMentors.map((mentor) => ({ ...mentor })),
  )

  const [selectedId, setSelectedId] = useState(
    initialMentors[0]?.id || null,
  )

  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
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

  const index = draft.findIndex(
    (mentor) => mentor.id === selectedId,
  )

  const selected = draft[index]
  const locked = busy || uploading || blocked

  const changed =
    JSON.stringify(draft) !== JSON.stringify(initialMentors)

  function clearFeedback() {
    setFeedback({
      type: '',
      message: '',
    })
  }

  function change(name, value) {
    setDraft((previous) =>
      previous.map((mentor) =>
        mentor.id === selectedId
          ? { ...mentor, [name]: value }
          : mentor,
      ),
    )

    clearFeedback()
  }

  function add() {
    if (locked || draft.length >= 30) return

    const mentor = {
      id: crypto.randomUUID(),
      name: '',
      role: 'Instructor',
      school: '',
      image: '',
      profileUrl: '',
    }

    setDraft((previous) => [...previous, mentor])
    setSelectedId(mentor.id)
    clearFeedback()
  }

  function remove() {
    if (locked || !selected) return

    const next = draft.filter(
      (mentor) => mentor.id !== selectedId,
    )

    setDraft(next)

    setSelectedId(
      next[Math.min(index, next.length - 1)]?.id || null,
    )

    clearFeedback()
  }

  function move(direction) {
    const destination = index + direction

    if (
      locked ||
      index < 0 ||
      destination < 0 ||
      destination >= draft.length
    ) {
      return
    }

    const next = [...draft]
    const moved = next[index]

    next[index] = next[destination]
    next[destination] = moved

    setDraft(next)
    clearFeedback()
  }

  function photoBusy(value) {
    setUploading(value)
    onBusyChange(value)
  }

  async function save(event) {
    event.preventDefault()

    if (submitting.current || locked || !changed) {
      return
    }

    if (!validMentors(draft)) {
      setFeedback({
        type: 'error',
        message:
          'Complete the name, role, and school for every mentor. Check photo paths and HTTPS profile links.',
      })
      return
    }

    const mentors = cleanMentors(draft)

    submitting.current = true
    setBusy(true)
    onBusyChange(true)
    clearFeedback()

    controller.current = new AbortController()

    try {
      const response = await fetch('/api/admin/mentors', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Request': '1',
        },
        signal: controller.current.signal,
        body: JSON.stringify({
          mentors,
          expectedUpdatedAt: version,
        }),
      })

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
              : 'Check the mentor details and try again.',
        })
        return
      }

      if (response.status === 409) {
        setBlocked(true)

        setFeedback({
          type: 'error',
          message:
            'The mentor list changed in another session. Click Refresh mentors before saving again.',
        })
        return
      }

      if (
        !response.ok ||
        result?.saved !== true ||
        !validMentors(result.mentors) ||
        !validVersion(result.updatedAt) ||
        result.updatedAt === null ||
        (
          version !== null &&
          new Date(result.updatedAt).getTime() <=
            new Date(version).getTime()
        ) ||
        JSON.stringify(cleanMentors(result.mentors)) !==
          JSON.stringify(mentors)
      ) {
        throw new Error('Save not confirmed.')
      }

      setDraft(result.mentors)

      onSaved({
        mentors: result.mentors,
        updatedAt: result.updatedAt,
      })

      setFeedback({
        type: 'success',
        message: 'Mentors saved.',
      })
    } catch {
      if (active.current) {
        setBlocked(true)

        setFeedback({
          type: 'error',
          message:
            'The save could not be confirmed. Click Refresh mentors to check before saving again.',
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
    <form
      className="admin-mentors-form"
      onSubmit={save}
      aria-busy={busy || uploading}
    >
      <div className="admin-mentors-layout">
        <aside className="admin-mentors-list-panel">
          <div className="admin-mentors-list-heading">
            <h3>Mentors</h3>
            <span>{draft.length}/30</span>
          </div>

          <div
            className="admin-mentors-choices"
            role="group"
            aria-label="Choose a mentor"
          >
            {draft.map((mentor, position) => (
              <button
                type="button"
                key={mentor.id}
                className={`admin-mentor-choice${
                  mentor.id === selectedId
                    ? ' is-active'
                    : ''
                }`}
                aria-pressed={mentor.id === selectedId}
                disabled={locked}
                onClick={() => setSelectedId(mentor.id)}
              >
                <span
                  className="admin-mentor-choice-number"
                  aria-hidden="true"
                >
                  {String(position + 1).padStart(2, '0')}
                </span>

                <span>
                  {mentor.name.trim() || 'New mentor'}
                </span>
              </button>
            ))}
          </div>

          <button
            className="admin-mentors-secondary"
            type="button"
            onClick={add}
            disabled={locked || draft.length >= 30}
          >
            <i
              className="bi bi-plus-lg"
              aria-hidden="true"
            ></i>
            Add mentor
          </button>
        </aside>

        {selected ? (
          <section
            className="admin-mentor-editor"
            aria-labelledby="admin-mentor-editor-title"
          >
            <header className="admin-mentor-editor-heading">
              <h3 id="admin-mentor-editor-title">
                {selected.name.trim() || 'New mentor'}
              </h3>

              <div className="admin-mentor-order-actions">
                <button
                  className="admin-mentors-secondary"
                  type="button"
                  onClick={() => move(-1)}
                  disabled={locked || index === 0}
                >
                  Move up
                </button>

                <button
                  className="admin-mentors-secondary"
                  type="button"
                  onClick={() => move(1)}
                  disabled={
                    locked || index === draft.length - 1
                  }
                >
                  Move down
                </button>

                <button
                  className="admin-mentors-remove"
                  type="button"
                  onClick={remove}
                  disabled={locked}
                >
                  Remove mentor
                </button>
              </div>
            </header>

            <fieldset
              className="admin-mentor-fields"
              disabled={locked}
            >
              <legend className="admin-mentors-form-legend">
                Mentor details
              </legend>

              {mentorFields.map(
                ([name, label, maximum, required]) => (
                  <div
                    className="admin-mentor-field"
                    key={name}
                  >
                    <label
                      htmlFor={`mentor-${selected.id}-${name}`}
                    >
                      {label}
                    </label>

                    <input
                      id={`mentor-${selected.id}-${name}`}
                      name={name}
                      type={
                        name === 'profileUrl'
                          ? 'url'
                          : 'text'
                      }
                      value={selected[name]}
                      maxLength={maximum}
                      required={required}
                      placeholder={
                        name === 'profileUrl'
                          ? 'https://'
                          : undefined
                      }
                      onChange={(event) =>
                        change(name, event.target.value)
                      }
                    />
                  </div>
                ),
              )}
            </fieldset>

            <MentorPhoto
              key={selected.id}
              mentor={selected}
              disabled={busy || blocked}
              onUploaded={(url) => change('image', url)}
              onBusyChange={photoBusy}
              onSessionExpired={onSessionExpired}
            />

            <details className="admin-mentor-photo-path">
              <summary>
                Use an existing photo path
              </summary>

              <label htmlFor={`mentor-${selected.id}-image`}>
                Photo path (optional)
              </label>

              <input
                id={`mentor-${selected.id}-image`}
                type="text"
                value={selected.image}
                maxLength={500}
                disabled={locked}
                onChange={(event) =>
                  change('image', event.target.value)
                }
              />

              <p>
                Use an existing /image/ file or an uploaded
                image. Leave empty to show the person icon.
              </p>
            </details>
          </section>
        ) : (
          <div className="admin-mentors-empty">
            <h3>No mentors in this list</h3>
            <p>Choose Add mentor to create an entry.</p>
          </div>
        )}
      </div>

      {feedback.message && (
        <p
          className={`admin-mentors-feedback ${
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

      <footer className="admin-mentors-save-row">
        <p>
          Changes, including removals and photo updates,
          are applied when you save the list.
        </p>

        <button
          className="admin-button"
          type="submit"
          disabled={locked || !changed}
        >
          {busy ? 'Saving…' : 'Save mentors'}
        </button>
      </footer>
    </form>
  )
}

// ==================================================
// 4. LOAD THE SAVED LIST
// ==================================================

function AdminMentors({ onSessionExpired }) {
  const [state, setState] = useState({
    status: 'loading',
    mentors: [],
    updatedAt: null,
  })

  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch('/api/admin/mentors', {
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

        if (
          !response.ok ||
          !validMentors(result?.mentors) ||
          !validVersion(result?.updatedAt)
        ) {
          throw new Error('Unable to load mentors.')
        }

        setState({
          status: 'ready',
          mentors: result.mentors,
          updatedAt: result.updatedAt,
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            mentors: [],
            updatedAt: null,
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
    if (busy) return

    setState({
      status: 'loading',
      mentors: [],
      updatedAt: null,
    })

    setAttempt((value) => value + 1)
  }

  function handleSaved(result) {
    setState({
      status: 'ready',
      ...result,
    })
  }

  return (
    <section
      className="admin-mentors"
      aria-labelledby="admin-mentors-title"
    >
      <header className="admin-mentors-heading">
        <div>
          <h2 id="admin-mentors-title">
            Mentor management
          </h2>

          <p>
            Select a mentor to edit. Save the list before
            refreshing or leaving this page.
          </p>
        </div>

        <button
          className="admin-button"
          type="button"
          onClick={refresh}
          disabled={busy || state.status === 'loading'}
        >
          Refresh mentors
        </button>
      </header>

      {state.status === 'loading' && (
        <p role="status">Loading mentors…</p>
      )}

      {state.status === 'error' && (
        <p className="admin-error" role="alert">
          Mentors could not be loaded. Click
          Refresh mentors to try again.
        </p>
      )}

      {state.status === 'ready' && (
        <MentorsForm
          key={attempt}
          initialMentors={state.mentors}
          version={state.updatedAt}
          onSaved={handleSaved}
          onSessionExpired={onSessionExpired}
          onBusyChange={setBusy}
        />
      )}
    </section>
  )
}

export default AdminMentors