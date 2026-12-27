import { useRef, useState } from 'react'

export function NewProjectForm({ onCreated, onCancel, onSessionExpired }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [uncertain, setUncertain] = useState(false)
  const submitting = useRef(false)

  async function createProject(event) {
    event.preventDefault()
    if (submitting.current || uncertain) return

    const data = new FormData(event.currentTarget)
    const title = String(data.get('title') || '').trim()
    const category = String(data.get('category') || '').trim()
    if (!title || !category) {
      setError('Enter a title and category.')
      return
    }

    submitting.current = true
    setBusy(true)
    setError('')
    let created

    try {
      const response = await fetch('/api/admin/projects', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Request': '1',
        },
        body: JSON.stringify({ title, category }),
      })
      const result = await response.json().catch(() => null)

      if (response.status === 401) {
        onSessionExpired()
        return
      }

      if (!response.ok) {
        if (response.status >= 500) setUncertain(true)
        throw new Error(result?.message || 'The draft could not be created.')
      }

      if (
        result?.created !== true ||
        !Number.isSafeInteger(result.project?.id) ||
        result.project.id < 1 ||
        result.project.status !== 'draft' ||
        typeof result.project.title !== 'string' ||
        typeof result.project.updatedAt !== 'string'
      ) {
        setUncertain(true)
        throw new Error('Creation could not be confirmed. Refresh the project list before trying again.')
      }

      created = result.project
    } catch (failure) {
      if (failure instanceof TypeError) setUncertain(true)
      setError(failure instanceof TypeError
        ? 'Creation could not be confirmed. Refresh the project list before trying again.'
        : failure.message)
    } finally {
      submitting.current = false
      setBusy(false)
    }

    if (created) onCreated(created)
  }

  return (
    <section className="admin-project-create" aria-labelledby="new-project-title">
      <h3 id="new-project-title">New project</h3>
      <p>Create a draft, then add the article details in the editor.</p>
      <form onSubmit={createProject} aria-busy={busy}>
        <fieldset disabled={busy}>
          <div className="admin-project-create-fields">
            <label htmlFor="new-project-name">
              Project title
              <input id="new-project-name" name="title" type="text"
                maxLength={150} placeholder="For example, Advertising Sales Analysis" required />
            </label>
            <label htmlFor="new-project-category">
              Category
              <input id="new-project-category" name="category" type="text"
                maxLength={100} placeholder="For example, Data Analysis" required />
            </label>
          </div>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <div className="admin-project-header-actions">
            <button className="admin-button" type="submit" disabled={busy || uncertain}>
              <i className="bi bi-plus-lg" aria-hidden="true"></i>
              {busy ? 'Creating…' : 'Create draft'}
            </button>
            <button className="admin-button admin-project-secondary" type="button" onClick={onCancel}>
              {uncertain ? 'Close and check list' : 'Cancel'}
            </button>
          </div>
        </fieldset>
      </form>
    </section>
  )
}

export function ProjectDelete({ project, onDeleted, onSessionExpired }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  async function deleteProject() {
    if (submitting.current) return

    const warning = project.status === 'published'
      ? '\nThis also removes the article from your public website.'
      : ''
    if (!window.confirm(`Permanently delete "${project.title}"?${warning}\nThis cannot be undone.`)) return

    submitting.current = true
    setBusy(true)
    setError('')
    let deleted = false

    try {
      const response = await fetch(`/api/admin/projects/${encodeURIComponent(project.id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Request': '1',
        },
        body: JSON.stringify({ expectedUpdatedAt: project.updatedAt }),
      })
      const result = await response.json().catch(() => null)
      if (response.status === 401) {
        onSessionExpired()
        return
      }
      if (!response.ok || result?.deleted !== true || result.id !== project.id) {
        throw new Error(result?.message || 'Deletion could not be confirmed. Refresh the project list to check.')
      }
      deleted = true
    } catch (failure) {
      setError(failure instanceof TypeError
        ? 'Deletion could not be confirmed. Refresh the project list to check.'
        : failure.message)
    } finally {
      submitting.current = false
      setBusy(false)
    }

    if (deleted) onDeleted(project.id)
  }

  return (
    <div className="admin-project-delete-control">
      <button className="admin-project-icon-button is-danger" type="button"
        onClick={deleteProject} disabled={busy}
        title={busy ? 'Deleting…' : 'Delete project'}
        aria-label={busy ? `Deleting ${project.title}` : `Delete ${project.title}`}>
        <i className={`bi ${busy ? 'bi-hourglass-split' : 'bi-trash3'}`} aria-hidden="true"></i>
      </button>
      {error && <p className="admin-error" role="alert">{error}</p>}
    </div>
  )
}
