import { useEffect, useRef, useState } from 'react'
import './AdminAbout.css'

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

function validStory(story) {
  return Boolean(
    story &&
    typeof story.title === 'string' &&
    story.title.trim().length > 0 &&
    story.title.length <= 120 &&
    Array.isArray(story.paragraphs) &&
    story.paragraphs.length >= 1 &&
    story.paragraphs.length <= 10 &&
    story.paragraphs.every(
      (paragraph) =>
        typeof paragraph === 'string' &&
        paragraph.trim().length > 0 &&
        paragraph.length <= 2000,
    ) &&
    validVersion(story.updatedAt),
  )
}

// ==================================================
// 1. STORY EDITOR
// ==================================================

function StoryEditor({
  story,
  onSaved,
  onSessionExpired,
  onBusyChange,
}) {
  const [title, setTitle] = useState(story.title)

  const [paragraphs, setParagraphs] = useState(() =>
    story.paragraphs.map((value, index) => ({
      key: index,
      value,
    })),
  )

  const nextKey = useRef(story.paragraphs.length)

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

  const changed =
    title !== story.title ||
    paragraphs.length !== story.paragraphs.length ||
    paragraphs.some(
      (paragraph, index) =>
        paragraph.value !== story.paragraphs[index],
    )

  function clearFeedback() {
    setFeedback({
      type: '',
      message: '',
    })
  }

  function changeParagraph(key, value) {
    setParagraphs((previous) =>
      previous.map((paragraph) =>
        paragraph.key === key
          ? { ...paragraph, value }
          : paragraph,
      ),
    )

    clearFeedback()
  }

  function addParagraph() {
    if (
      busy ||
      blocked ||
      paragraphs.length >= 10
    ) {
      return
    }

    const key = nextKey.current++

    setParagraphs((previous) => [
      ...previous,
      { key, value: '' },
    ])

    clearFeedback()
  }

  function removeParagraph(key) {
    if (
      busy ||
      blocked ||
      paragraphs.length <= 1
    ) {
      return
    }

    setParagraphs((previous) =>
      previous.filter(
        (paragraph) => paragraph.key !== key,
      ),
    )

    clearFeedback()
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

    const changes = {
      title: title.trim(),
      paragraphs: paragraphs.map(
        (paragraph) => paragraph.value.trim(),
      ),
    }

    if (
      !validStory({
        ...changes,
        updatedAt: story.updatedAt,
      })
    ) {
      setFeedback({
        type: 'error',
        message:
          'Enter a title and complete each paragraph within its length limit.',
      })

      return
    }

    submitting.current = true
    setBusy(true)
    onBusyChange(true)
    clearFeedback()

    controller.current = new AbortController()

    try {
      const response = await fetch('/api/admin/about', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Request': '1',
        },
        signal: controller.current.signal,
        body: JSON.stringify({
          ...changes,
          expectedUpdatedAt: story.updatedAt,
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
              : 'Check your title and paragraphs, then try again.',
        })

        return
      }

      if (response.status === 409) {
        setBlocked(true)

        setFeedback({
          type: 'error',
          message:
            'This story changed in another session. Click Refresh story before editing again.',
        })

        return
      }

      const saved = result?.story

      if (
        !response.ok ||
        result?.saved !== true ||
        !validStory(saved) ||
        saved.updatedAt === null ||
        saved.title !== changes.title ||
        saved.paragraphs.length !== changes.paragraphs.length ||
        !saved.paragraphs.every(
          (value, index) =>
            value === changes.paragraphs[index],
        ) ||
        (
          story.updatedAt !== null &&
          new Date(saved.updatedAt).getTime() <=
            new Date(story.updatedAt).getTime()
        )
      ) {
        throw new Error('Save not confirmed.')
      }

      setTitle(saved.title)

      setParagraphs((previous) =>
        previous.map((paragraph, index) => ({
          ...paragraph,
          value: saved.paragraphs[index],
        })),
      )

      onSaved(saved)

      setFeedback({
        type: 'success',
        message: 'Your story has been saved.',
      })
    } catch {
      if (active.current) {
        setBlocked(true)

        setFeedback({
          type: 'error',
          message:
            'The save could not be confirmed. Click Refresh story to check before saving again.',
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
    <article className="admin-about-editor">
      <header className="admin-about-editor-heading">
        <span
          className="admin-about-icon"
          aria-hidden="true"
        >
          <i className="bi bi-person-lines-fill"></i>
        </span>

        <div>
          <h3>Personal introduction</h3>

          <p>
            Each paragraph appears as a separate block
            on your About page.
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        aria-busy={busy}
      >
        <fieldset
          className="admin-about-fields"
          disabled={busy || blocked}
        >
          <legend className="admin-about-form-legend">
            Story details
          </legend>

          <div className="admin-about-field">
            <label htmlFor="about-story-title-input">
              Story title
            </label>

            <input
              id="about-story-title-input"
              name="title"
              type="text"
              value={title}
              maxLength={120}
              required
              onChange={(event) => {
                setTitle(event.target.value)
                clearFeedback()
              }}
            />
          </div>

          <div className="admin-about-paragraph-list">
            {paragraphs.map((paragraph, index) => {
              const id =
                `about-story-paragraph-${paragraph.key}`

              return (
                <div
                  className="admin-about-paragraph"
                  key={paragraph.key}
                >
                  <div className="admin-about-paragraph-heading">
                    <label htmlFor={id}>
                      Paragraph {index + 1}
                    </label>

                    <button
                      className="admin-about-remove-button"
                      type="button"
                      disabled={paragraphs.length <= 1}
                      onClick={() =>
                        removeParagraph(paragraph.key)
                      }
                      aria-label={`Remove paragraph ${index + 1}`}
                    >
                      <i
                        className="bi bi-trash"
                        aria-hidden="true"
                      ></i>

                      Remove
                    </button>
                  </div>

                  <textarea
                    id={id}
                    name={`paragraph-${paragraph.key}`}
                    value={paragraph.value}
                    rows={4}
                    maxLength={2000}
                    required
                    aria-describedby={`${id}-count`}
                    onChange={(event) =>
                      changeParagraph(
                        paragraph.key,
                        event.target.value,
                      )
                    }
                  />

                  <span
                    className="admin-about-character-count"
                    id={`${id}-count`}
                  >
                    {paragraph.value.length}/2000 characters
                  </span>
                </div>
              )
            })}
          </div>

          <div className="admin-about-add-row">
            <button
              className="admin-about-add-button"
              type="button"
              onClick={addParagraph}
              disabled={paragraphs.length >= 10}
            >
              <i
                className="bi bi-plus-lg"
                aria-hidden="true"
              ></i>

              Add paragraph
            </button>

            <span>
              {paragraphs.length}/10 paragraphs
            </span>
          </div>
        </fieldset>

        {feedback.message && (
          <p
            className={`admin-about-feedback ${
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

        <footer className="admin-about-save-row">
          <p>
            Save your changes before refreshing
            or leaving this page.
          </p>

          <button
            className="admin-button"
            type="submit"
            disabled={busy || blocked || !changed}
          >
            {busy ? 'Saving…' : 'Save story'}
          </button>
        </footer>
      </form>
    </article>
  )
}

// ==================================================
// 2. LOAD THE SAVED STORY
// ==================================================

function AdminAbout({ onSessionExpired }) {
  const [state, setState] = useState({
    status: 'loading',
    story: null,
  })

  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch('/api/admin/about', {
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
          !validStory(result?.story)
        ) {
          throw new Error('Unable to load story.')
        }

        setState({
          status: 'ready',
          story: result.story,
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            story: null,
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
      story: null,
    })

    setAttempt((value) => value + 1)
  }

  function handleSaved(story) {
    setState({
      status: 'ready',
      story,
    })
  }

  return (
    <section
      className="admin-about"
      aria-labelledby="admin-about-title"
    >
      <header className="admin-about-heading">
        <div>
          <h2 id="admin-about-title">My story</h2>

          <p>
            Edit your introduction, add paragraphs,
            and save your updated story.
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
          Refresh story
        </button>
      </header>

      {state.status === 'loading' && (
        <p role="status">Loading your story…</p>
      )}

      {state.status === 'error' && (
        <p className="admin-error" role="alert">
          Your story could not be loaded. Click
          Refresh story to try again.
        </p>
      )}

      {state.status === 'ready' && state.story && (
        <StoryEditor
          key={attempt}
          story={state.story}
          onSaved={handleSaved}
          onSessionExpired={onSessionExpired}
          onBusyChange={setSaving}
        />
      )}
    </section>
  )
}

export default AdminAbout