import { useEffect, useRef, useState } from 'react'
import './AdminResumes.css'

const resumeIds = [
  'data-engineer',
  'backend-developer',
  'it-support',
]

const pdfPath = /^\/api\/media\/[a-f0-9]{64}\.pdf$/

function validResume(value) {
  if (
    !value ||
    !resumeIds.includes(value.id) ||
    typeof value.title !== 'string' ||
    typeof value.description !== 'string' ||
    typeof value.icon !== 'string' ||
    typeof value.file !== 'string' ||
    (value.file !== '' && !pdfPath.test(value.file))
  ) {
    return false
  }

  if (value.updatedAt === null) {
    return value.file === ''
  }

  if (typeof value.updatedAt !== 'string') {
    return false
  }

  const date = new Date(value.updatedAt)

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString() === value.updatedAt
  )
}

function ResumeCard({
  resume,
  onChanged,
  onBusyChange,
  onSessionExpired,
}) {
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState(resume.title)
  const [description, setDescription] = useState(
    resume.description,
  )
  const [phase, setPhase] = useState('')
  const [error, setError] = useState('')
  const [blocked, setBlocked] = useState(false)

  const input = useRef(null)
  const submitting = useRef(false)
  const uploadedURL = useRef('')

  const busy = phase !== ''

  async function savePath(
    path,
    savedTitle,
    savedDescription,
  ) {
    try {
      const response = await fetch(
        `/api/admin/resumes/${resume.id}`,
        {
          method: 'PUT',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify({
            file: path,
            title: savedTitle,
            description: savedDescription,
            expectedUpdatedAt: resume.updatedAt,
          }),
        },
      )

      const result = await response.json().catch(() => null)

      if (response.status === 401) {
        onSessionExpired()
        return null
      }

      if (
        !response.ok ||
        result?.saved !== true ||
        !validResume(result.resume) ||
        result.resume.id !== resume.id ||
        result.resume.file !== path ||
        result.resume.title !== savedTitle ||
        result.resume.description !== savedDescription
      ) {
        throw new Error(
          result?.message ||
            'The save could not be confirmed.',
        )
      }

      return result.resume
    } catch (failure) {
      setBlocked(true)
      throw failure
    }
  }

  function choose(event) {
    const selected = event.target.files?.[0]

    uploadedURL.current = ''
    setFile(null)
    setError('')

    if (!selected) return

    if (
      !/\.pdf$/i.test(selected.name) ||
      selected.size === 0 ||
      selected.size > 10 * 1024 * 1024
    ) {
      event.target.value = ''
      setError('Choose a PDF document up to 10 MB.')
      return
    }

    setFile(selected)
  }

  async function perform(action) {
    if (submitting.current || blocked) return

    const savedTitle =
      action === 'remove' ? resume.title : title.trim()

    const savedDescription =
      action === 'remove'
        ? resume.description
        : description.trim()

    if (!savedTitle || savedTitle.length > 100) {
      setError(
        'Enter a job title between 1 and 100 characters.',
      )
      return
    }

    if (
      !savedDescription ||
      savedDescription.length > 500
    ) {
      setError(
        'Enter a description between 1 and 500 characters.',
      )
      return
    }

    if (action === 'upload' && !file) {
      setError('Choose a PDF first.')
      return
    }

    if (
      action === 'remove' &&
      !window.confirm(
        `Remove the ${resume.title} resume from your website?`,
      )
    ) {
      return
    }

    submitting.current = true

    setPhase(
      action === 'upload'
        ? 'uploading'
        : action === 'details'
          ? 'details'
          : 'removing',
    )

    setError('')
    onBusyChange(resume.id, true)

    let saved

    try {
      if (action === 'upload') {
        if (!uploadedURL.current) {
          const body = new FormData()
          body.append('file', file)

          const response = await fetch(
            '/api/admin/uploads/document',
            {
              method: 'POST',
              credentials: 'same-origin',
              headers: {
                'X-Admin-Request': '1',
              },
              body,
            },
          )

          const result = await response
            .json()
            .catch(() => null)

          if (response.status === 401) {
            onSessionExpired()
            return
          }

          if (
            !response.ok ||
            result?.uploaded !== true ||
            result.kind !== 'document' ||
            typeof result.url !== 'string' ||
            !pdfPath.test(result.url)
          ) {
            throw new Error(
              result?.message ||
                'The PDF upload could not be confirmed. Try again.',
            )
          }

          uploadedURL.current = result.url
        }

        setPhase('saving')

        saved = await savePath(
          uploadedURL.current,
          savedTitle,
          savedDescription,
        )
      } else {
        saved = await savePath(
          action === 'details' ? resume.file : '',
          savedTitle,
          savedDescription,
        )
      }
    } catch (failure) {
      setError(
        failure instanceof TypeError
          ? 'The operation could not be confirmed. Refresh resumes to check the saved version.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setPhase('')
      onBusyChange(resume.id, false)
    }

    if (saved) {
      setFile(null)
      uploadedURL.current = ''

      if (input.current) {
        input.current.value = ''
      }

      onChanged(saved)
    }
  }

  return (
    <article
      className="admin-resume-card"
      aria-busy={busy}
    >
      <div className="admin-resume-card-heading">
        <div className="admin-resume-identity">
          <span className="admin-resume-icon">
            <i
              className={`bi ${resume.icon}`}
              aria-hidden="true"
            ></i>
          </span>

          <h3>{resume.title}</h3>
        </div>

        <span
          className={`admin-resume-badge ${
            resume.file ? 'is-ready' : ''
          }`}
        >
          {resume.file ? 'PDF available' : 'No PDF yet'}
        </span>
      </div>

      <p>{resume.description}</p>

      <form
        className="admin-resume-title-form"
        onSubmit={(event) => {
          event.preventDefault()
          perform('details')
        }}
      >
        <label htmlFor={`resume-title-${resume.id}`}>
          Job title
        </label>

        <input
          id={`resume-title-${resume.id}`}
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
          htmlFor={`resume-description-${resume.id}`}
        >
          Description
        </label>

        <textarea
          id={`resume-description-${resume.id}`}
          value={description}
          rows={4}
          maxLength={500}
          required
          disabled={busy || blocked}
          aria-describedby={`resume-description-count-${resume.id}`}
          onChange={(event) => {
            setDescription(event.target.value)
            setError('')
          }}
        />

        <p
          className="admin-resume-description-count"
          id={`resume-description-count-${resume.id}`}
        >
          {description.length}/500 characters
        </p>

        <button
          className="admin-button admin-resume-save-title"
          type="submit"
          disabled={
            busy ||
            blocked ||
            !title.trim() ||
            !description.trim() ||
            (
              title.trim() === resume.title &&
              description.trim() === resume.description
            )
          }
        >
          {phase === 'details'
            ? 'Saving details…'
            : 'Save details'}
        </button>
      </form>

      {resume.file && (
        <div className="admin-resume-public-links">
          <a
            href={`/api/resumes/${resume.id}/view`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View current PDF
          </a>

          <a
            href={`/api/resumes/${resume.id}/download`}
            download
          >
            Download
          </a>
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault()
          perform('upload')
        }}
      >
        <fieldset disabled={busy || blocked}>
          <label
            className="admin-resume-picker"
            htmlFor={`resume-file-${resume.id}`}
          >
            <span>
              {resume.file
                ? 'Choose a replacement PDF'
                : 'Choose a resume PDF'}
            </span>

            <input
              ref={input}
              id={`resume-file-${resume.id}`}
              type="file"
              accept=".pdf"
              onChange={choose}
              required
            />
          </label>

          <p className="admin-resume-file-note">
            {file
              ? `${file.name} · ${(
                  file.size /
                  1024 /
                  1024
                ).toFixed(2)} MB`
              : 'PDF only · Maximum 10 MB'}
          </p>

          <div className="admin-resume-actions">
            <button
              className="admin-button"
              type="submit"
              disabled={!file || busy || blocked}
            >
              {phase === 'uploading'
                ? 'Uploading…'
                : phase === 'saving'
                  ? 'Saving…'
                  : 'Upload and save'}
            </button>

            {resume.file && (
              <button
                className="admin-button admin-resume-remove"
                type="button"
                onClick={() => perform('remove')}
                disabled={busy || blocked}
              >
                {phase === 'removing'
                  ? 'Removing…'
                  : 'Remove from website'}
              </button>
            )}
          </div>
        </fieldset>
      </form>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {blocked && (
        <p className="admin-resume-file-note">
          Click Refresh resumes before trying again.
        </p>
      )}
    </article>
  )
}

export default function AdminResumes({
  onSessionExpired,
}) {
  const [state, setState] = useState({
    status: 'loading',
    resumes: [],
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
          '/api/admin/resumes',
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
          !Array.isArray(result?.resumes) ||
          result.resumes.length !== 3 ||
          !result.resumes.every(validResume) ||
          new Set(
            result.resumes.map((item) => item.id),
          ).size !== 3
        ) {
          throw new Error('Unable to load resumes.')
        }

        setState({
          status: 'ready',
          resumes: result.resumes,
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            resumes: [],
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

  function changed(resume) {
    setState((previous) => ({
      ...previous,
      resumes: previous.resumes.map((item) =>
        item.id === resume.id ? resume : item,
      ),
    }))

    setNotice(`Updated: ${resume.title} resume.`)
  }

  function busyChanged(id, busy) {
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
      resumes: [],
    })

    setAttempt((value) => value + 1)
  }

  return (
    <section
      className="admin-workspace-note admin-resumes-panel"
      aria-labelledby="admin-resumes-title"
    >
      <div className="admin-dashboard-heading">
        <div>
          <h2 id="admin-resumes-title">Resumes</h2>

          <p>
            Edit each job title and description, then save
            the details. Upload a PDF whenever you are ready.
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
          Refresh resumes
        </button>
      </div>

      {notice && (
        <p
          className="admin-resumes-notice"
          role="status"
        >
          {notice}
        </p>
      )}

      {state.status === 'loading' && (
        <p role="status">Loading resumes…</p>
      )}

      {state.status === 'error' && (
        <p className="admin-error" role="alert">
          Resumes could not be loaded. Click Refresh
          resumes to try again.
        </p>
      )}

      {state.status === 'ready' && (
        <div className="admin-resumes-grid">
          {state.resumes.map((resume) => (
            <ResumeCard
              key={`${resume.id}:${resume.updatedAt}`}
              resume={resume}
              onChanged={changed}
              onBusyChange={busyChanged}
              onSessionExpired={onSessionExpired}
            />
          ))}
        </div>
      )}
    </section>
  )
}