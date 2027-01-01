import { useEffect, useId, useRef, useState } from 'react'
import './AdminExperiences.css'

const textFields = [
  ['company', 'Company name', 150, true],
  ['role', 'Job title', 120, true],
  ['dateLabel', 'Dates (optional)', 100, false],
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

  return (
    !hasControlCharacters(image) &&
    (
      image === '' ||
      /^\/api\/media\/[a-f0-9]{64}\.webp$/.test(image) ||
      /^\/image\/[^/\\?#%]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(
        image,
      )
    )
  )
}

function validExperiences(experiences) {
  if (
    !Array.isArray(experiences) ||
    experiences.length > 30
  ) {
    return false
  }

  const ids = new Set()

  return experiences.every((experience) => {
    if (
      !experience ||
      typeof experience.id !== 'string' ||
      !/^[a-z0-9][a-z0-9-]{0,63}$/.test(experience.id) ||
      ids.has(experience.id)
    ) {
      return false
    }

    ids.add(experience.id)

    return (
      textFields.every(
        ([name, , maximum, required]) =>
          typeof experience[name] === 'string' &&
          experience[name].trim().length <= maximum &&
          (!required || experience[name].trim().length > 0),
      ) &&
      typeof experience.description === 'string' &&
      experience.description.trim().length <= 1000 &&
      validImage(experience.image)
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

function cleanExperiences(experiences) {
  return experiences.map((experience) => ({
    id: experience.id,
    company: experience.company.trim(),
    role: experience.role.trim(),
    image: experience.image.trim(),
    dateLabel: experience.dateLabel.trim(),
    description: experience.description.trim(),
  }))
}

// ==================================================
// 2. COMPANY LOGO UPLOAD
// ==================================================

function CompanyLogo({
  experience,
  disabled,
  onUploaded,
  onBusyChange,
  onSessionExpired,
}) {
  const inputId = useId()
  const active = useRef(true)
  const submitting = useRef(false)
  const controller = useRef(null)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [failedURL, setFailedURL] = useState(null)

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

    if (!file || disabled || submitting.current) return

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
        throw new Error('Upload not confirmed.')
      }

      onUploaded(result.url)
      setNotice('Logo uploaded. Save experience to apply it.')
    } catch {
      if (active.current) {
        setError(
          'The logo upload could not be confirmed. Please try again.',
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

  const image = validImage(experience.image)
    ? experience.image.trim()
    : ''

  return (
    <div className="admin-experience-logo" aria-busy={busy}>
      <div className="admin-experience-logo-preview">
        {image && image !== failedURL ? (
          <img
            src={image}
            alt={
              experience.company.trim()
                ? `${experience.company.trim()} logo`
                : 'Company logo'
            }
            onError={() => setFailedURL(image)}
          />
        ) : (
          <i
            className="bi bi-building"
            aria-hidden="true"
          ></i>
        )}
      </div>

      <div className="admin-experience-logo-controls">
        <label htmlFor={inputId}>Upload company logo</label>

        <input
          id={inputId}
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          disabled={disabled || busy}
          onChange={upload}
        />

        <p>JPG, PNG, or WebP · Maximum 5 MB.</p>

        {image && (
          <button
            className="admin-experiences-secondary"
            type="button"
            disabled={disabled || busy}
            onClick={() => {
              onUploaded('')
              setError('')
              setNotice(
                'Logo removed from this draft. Save experience to apply it.',
              )
            }}
          >
            Remove logo
          </button>
        )}

        {busy && (
          <p role="status">Uploading logo…</p>
        )}

        {notice && (
          <p className="admin-experiences-success" role="status">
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
            Logo preview unavailable. Check the path
            or upload a new image.
          </p>
        )}
      </div>
    </div>
  )
}

// ==================================================
// 3. WORK EXPERIENCE MANAGEMENT
// ==================================================

function AdminExperiences({ onSessionExpired }) {
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)

  const [draft, setDraft] = useState([])
  const [savedList, setSavedList] = useState([])
  const [version, setVersion] = useState(null)
  const [selectedId, setSelectedId] = useState(null)

  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const active = useRef(true)
  const submitting = useRef(false)
  const saveController = useRef(null)

  useEffect(() => {
    active.current = true

    return () => {
      active.current = false
      saveController.current?.abort()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let current = true

    async function load() {
      try {
        const response = await fetch(
          '/api/admin/experiences',
          {
            credentials: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
          },
        )

        const result = await response.json().catch(() => null)

        if (!current) return

        if (response.status === 401) {
          onSessionExpired()
          return
        }

        if (
          !response.ok ||
          !validExperiences(result?.experiences) ||
          !validVersion(result?.updatedAt)
        ) {
          throw new Error('Unable to load experience.')
        }

        const experiences = cleanExperiences(
          result.experiences,
        )

        setDraft(experiences)
        setSavedList(experiences)
        setVersion(result.updatedAt)
        setSelectedId(experiences[0]?.id || null)
        setBlocked(false)
        setStatus('ready')
      } catch {
        if (current) {
          setStatus('error')
        }
      }
    }

    load()

    return () => {
      current = false
      controller.abort()
    }
  }, [attempt, onSessionExpired])

  const index = draft.findIndex(
    (experience) => experience.id === selectedId,
  )

  const selected = draft[index]
  const locked = busy || uploading || blocked

  const changed =
    JSON.stringify(draft) !== JSON.stringify(savedList)

  function change(name, value) {
    setDraft((previous) =>
      previous.map((experience) =>
        experience.id === selectedId
          ? { ...experience, [name]: value }
          : experience,
      ),
    )

    setFeedback(null)
  }

  function refresh() {
    if (busy || uploading) return

    setStatus('loading')
    setFeedback(null)
    setAttempt((value) => value + 1)
  }

  function add() {
    if (locked || draft.length >= 30) return

    const experience = {
      id: crypto.randomUUID(),
      company: '',
      role: '',
      image: '',
      dateLabel: '',
      description: '',
    }

    setDraft((previous) => [...previous, experience])
    setSelectedId(experience.id)
    setFeedback(null)
  }

  function remove() {
    if (locked || !selected) return

    const next = draft.filter(
      (experience) => experience.id !== selectedId,
    )

    setDraft(next)
    setSelectedId(
      next[Math.min(index, next.length - 1)]?.id || null,
    )
    setFeedback(null)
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
    setFeedback(null)
  }

  async function save(event) {
    event.preventDefault()

    if (submitting.current || locked || !changed) return

    if (!validExperiences(draft)) {
      setFeedback({
        type: 'error',
        message:
          'Complete every company name and job title. Check logo paths and field lengths.',
      })
      return
    }

    const experiences = cleanExperiences(draft)

    submitting.current = true
    setBusy(true)
    setFeedback(null)

    saveController.current = new AbortController()

    try {
      const response = await fetch(
        '/api/admin/experiences',
        {
          method: 'PUT',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          signal: saveController.current.signal,
          body: JSON.stringify({
            experiences,
            expectedUpdatedAt: version,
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
              : 'Check the experience details and try again.',
        })
        return
      }

      if (response.status === 409) {
        setBlocked(true)
        setFeedback({
          type: 'error',
          message:
            'Work experience changed in another session. Click Refresh experience before saving again.',
        })
        return
      }

      if (
        !response.ok ||
        result?.saved !== true ||
        !validExperiences(result.experiences) ||
        !validVersion(result.updatedAt) ||
        result.updatedAt === null ||
        (
          version !== null &&
          new Date(result.updatedAt).getTime() <=
            new Date(version).getTime()
        ) ||
        JSON.stringify(cleanExperiences(result.experiences)) !==
          JSON.stringify(experiences)
      ) {
        throw new Error('Save not confirmed.')
      }

      const confirmed = cleanExperiences(
        result.experiences,
      )

      setDraft(confirmed)
      setSavedList(confirmed)
      setVersion(result.updatedAt)
      setFeedback({
        type: 'success',
        message: 'Work experience saved.',
      })
    } catch {
      if (active.current) {
        setBlocked(true)
        setFeedback({
          type: 'error',
          message:
            'The save could not be confirmed. Click Refresh experience to check before saving again.',
        })
      }
    } finally {
      submitting.current = false

      if (active.current) {
        setBusy(false)
      }
    }
  }

  return (
    <section
      className="admin-experiences"
      aria-labelledby="admin-experiences-title"
    >
      <header className="admin-experiences-heading">
        <div>
          <h2 id="admin-experiences-title">
            Work experience
          </h2>
          <p>
            Select a company to edit its details and logo.
            Save before refreshing or leaving this page.
          </p>
        </div>

        <button
          className="admin-button"
          type="button"
          onClick={refresh}
          disabled={
            busy || uploading || status === 'loading'
          }
        >
          Refresh experience
        </button>
      </header>

      {status === 'loading' && (
        <p role="status">Loading work experience…</p>
      )}

      {status === 'error' && (
        <p className="admin-error" role="alert">
          Work experience could not be loaded.
          Click Refresh experience to try again.
        </p>
      )}

      {status === 'ready' && (
        <form
          onSubmit={save}
          aria-busy={busy || uploading}
        >
          <div className="admin-experiences-layout">
            <aside className="admin-experiences-list-panel">
              <div className="admin-experiences-list-heading">
                <h3>Companies</h3>
                <span>{draft.length}/30</span>
              </div>

              <div
                className="admin-experiences-choices"
                role="group"
                aria-label="Choose a company"
              >
                {draft.map((experience, position) => (
                  <button
                    key={experience.id}
                    className={`admin-experience-choice${
                      experience.id === selectedId
                        ? ' is-active'
                        : ''
                    }`}
                    type="button"
                    aria-pressed={
                      experience.id === selectedId
                    }
                    disabled={locked}
                    onClick={() =>
                      setSelectedId(experience.id)
                    }
                  >
                    <span
                      className="admin-experience-choice-number"
                      aria-hidden="true"
                    >
                      {String(position + 1).padStart(2, '0')}
                    </span>

                    <span>
                      {experience.company.trim() ||
                        'New company'}
                    </span>
                  </button>
                ))}
              </div>

              <button
                className="admin-experiences-secondary"
                type="button"
                onClick={add}
                disabled={locked || draft.length >= 30}
              >
                <i
                  className="bi bi-plus-lg"
                  aria-hidden="true"
                ></i>
                Add experience
              </button>
            </aside>

            {selected ? (
              <section
                className="admin-experience-editor"
                aria-labelledby="admin-experience-editor-title"
              >
                <header className="admin-experience-editor-heading">
                  <h3 id="admin-experience-editor-title">
                    {selected.company.trim() ||
                      'New company'}
                  </h3>

                  <div className="admin-experience-order-actions">
                    <button
                      className="admin-experiences-secondary"
                      type="button"
                      onClick={() => move(-1)}
                      disabled={locked || index === 0}
                    >
                      Move up
                    </button>

                    <button
                      className="admin-experiences-secondary"
                      type="button"
                      onClick={() => move(1)}
                      disabled={
                        locked ||
                        index === draft.length - 1
                      }
                    >
                      Move down
                    </button>

                    <button
                      className="admin-experiences-remove"
                      type="button"
                      onClick={remove}
                      disabled={locked}
                    >
                      Remove experience
                    </button>
                  </div>
                </header>

                <fieldset
                  className="admin-experience-fields"
                  disabled={locked}
                >
                  <legend className="visually-hidden">
                    Experience details
                  </legend>

                  {textFields.map(
                    ([name, label, maximum, required]) => (
                      <div
                        className="admin-experience-field"
                        key={name}
                      >
                        <label
                          htmlFor={`experience-${selected.id}-${name}`}
                        >
                          {label}
                        </label>

                        <input
                          id={`experience-${selected.id}-${name}`}
                          type="text"
                          value={selected[name]}
                          maxLength={maximum}
                          required={required}
                          placeholder={
                            name === 'dateLabel'
                              ? 'For example: September 2023 – Present'
                              : undefined
                          }
                          onChange={(event) =>
                            change(name, event.target.value)
                          }
                        />
                      </div>
                    ),
                  )}

                  <div className="admin-experience-field admin-experience-field-wide">
                    <label
                      htmlFor={`experience-${selected.id}-description`}
                    >
                      Description (optional)
                    </label>

                    <textarea
                      id={`experience-${selected.id}-description`}
                      value={selected.description}
                      maxLength={1000}
                      rows={4}
                      onChange={(event) =>
                        change(
                          'description',
                          event.target.value,
                        )
                      }
                    />

                    <p className="admin-experience-character-count">
                      {selected.description.length}/1000
                      {' '}characters
                    </p>
                  </div>
                </fieldset>

                <CompanyLogo
                  key={selected.id}
                  experience={selected}
                  disabled={busy || blocked}
                  onUploaded={(url) =>
                    change('image', url)
                  }
                  onBusyChange={setUploading}
                  onSessionExpired={onSessionExpired}
                />

                <details className="admin-experience-logo-path">
                  <summary>
                    Use an existing logo path
                  </summary>

                  <label
                    htmlFor={`experience-${selected.id}-image`}
                  >
                    Logo path (optional)
                  </label>

                  <input
                    id={`experience-${selected.id}-image`}
                    type="text"
                    value={selected.image}
                    maxLength={500}
                    disabled={locked}
                    onChange={(event) =>
                      change('image', event.target.value)
                    }
                  />

                  <p>
                    Use an existing /image/ file or an
                    uploaded image. Leave empty to show
                    the building icon.
                  </p>
                </details>
              </section>
            ) : (
              <div className="admin-experiences-empty">
                <h3>No work experience in this list</h3>
                <p>
                  Choose Add experience to create an entry.
                </p>
              </div>
            )}
          </div>

          {feedback && (
            <p
              className={`admin-experiences-feedback ${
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

          <footer className="admin-experiences-save-row">
            <p>
              Changes, removals, and logo updates are
              applied when you save the list.
            </p>

            <button
              className="admin-button"
              type="submit"
              disabled={locked || !changed}
            >
              {busy ? 'Saving…' : 'Save experience'}
            </button>
          </footer>
        </form>
      )}
    </section>
  )
}

export default AdminExperiences