import { useEffect, useState } from 'react'

import ProjectEditor from './ProjectEditor.jsx'
import ProjectPublication from './ProjectPublication.jsx'

function AdminProjects({ onSessionExpired }) {
  const [state, setState] = useState({
    status: 'loading',
    projects: [],
  })

  const [attempt, setAttempt] = useState(0)
  const [editingId, setEditingId] = useState(null)
  const [notice, setNotice] = useState('')

  // Load the private project list.
  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadProjects() {
      try {
        const response = await fetch('/api/admin/projects', {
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
          !Array.isArray(result?.projects) ||
          !result.projects.every((project) =>
            project &&
            Number.isSafeInteger(project.id) &&
            project.id > 0 &&
            typeof project.title === 'string' &&
            typeof project.status === 'string',
          )
        ) {
          throw new Error('Unable to load projects.')
        }

        setState({
          status: 'ready',
          projects: result.projects,
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            projects: [],
          })
        }
      }
    }

    loadProjects()

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt, onSessionExpired])

  function refresh() {
    setNotice('')

    setState({
      status: 'loading',
      projects: [],
    })

    setAttempt((value) => value + 1)
  }

  // Handle both article saves and publication changes.
  function handleSaved(project) {
    setState((previous) => ({
      ...previous,
      projects: previous.projects.map((item) =>
        item.id === project.id
          ? { ...item, ...project }
          : item,
      ),
    }))

    setNotice(`Saved: ${project.title} (${project.status}).`)
    setEditingId(null)
  }

  // Open the complete article editor.
  if (editingId !== null) {
    return (
      <div className="admin-workspace-note">
        <ProjectEditor
          key={editingId}
          id={editingId}
          onSaved={handleSaved}
          onCancel={() => setEditingId(null)}
          onSessionExpired={onSessionExpired}
        />
      </div>
    )
  }

  return (
    <div className="admin-workspace-note">
      <div className="admin-dashboard-heading">
        <h2 id="admin-projects-title">Projects</h2>

        <button
          className="admin-button"
          type="button"
          onClick={refresh}
          disabled={state.status === 'loading'}
        >
          Refresh projects
        </button>
      </div>

      <p>
        Expand a project to edit its draft or change its publication status.
      </p>

      {notice && (
        <p role="status" aria-live="polite">
          {notice}
        </p>
      )}

      {state.status === 'loading' && (
        <p role="status">Loading projects…</p>
      )}

      {state.status === 'error' && (
        <p className="admin-error" role="alert">
          Projects could not be loaded. Click Refresh projects to try again.
        </p>
      )}

      {state.status === 'ready' && (
        <>
          <p>{state.projects.length} projects loaded.</p>

          {state.projects.length === 0 && (
            <p>No projects yet.</p>
          )}

          {state.projects.map((project) => (
            <details className="admin-message" key={project.id}>
              <summary>
                <strong>{project.title}</strong>
                {' — '}{project.status}
              </summary>

              <div className="admin-message-meta">
                <p>
                  <strong>ID:</strong> {project.id}
                </p>

                <p>
                  <strong>Category:</strong> {project.category}
                </p>

                <p>
                  <strong>Status:</strong> {project.status}
                </p>

                {project.isPlaceholder && (
                  <p>Sample content</p>
                )}
              </div>

              <p className="admin-message-text">
                {project.subtitle}
              </p>

              <div className="admin-message-actions">
                {project.status === 'draft' && (
                  <button
                    className="admin-button"
                    type="button"
                    aria-label={`Edit article: ${project.title}`}
                    onClick={() => {
                      setNotice('')
                      setEditingId(project.id)
                    }}
                  >
                    Edit article
                  </button>
                )}

                <ProjectPublication
                  key={`${project.id}:${project.updatedAt}`}
                  project={project}
                  onChanged={handleSaved}
                  onSessionExpired={onSessionExpired}
                />
              </div>

              {project.status === 'published' && (
                <p>
                  Return this article to draft before editing it.
                </p>
              )}
            </details>
          ))}
        </>
      )}
    </div>
  )
}

export default AdminProjects