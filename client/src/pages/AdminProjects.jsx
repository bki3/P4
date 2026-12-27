import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import ProjectEditor from './ProjectEditor.jsx'
import ProjectPublication from './ProjectPublication.jsx'
import { NewProjectForm, ProjectDelete } from './ProjectControls.jsx'
import './AdminProjects.css'
import './ProjectControls.css'

function Thumbnail({ src }) {
  const [broken, setBroken] = useState(false)

  return src && !broken ? (
    <img
      className="admin-project-thumb"
      src={src}
      alt=""
      loading="lazy"
      onError={() => setBroken(true)}
    />
  ) : (
    <span
      className="admin-project-thumb admin-project-no-image"
      aria-hidden="true"
    >
      <i className="bi bi-image"></i>
    </span>
  )
}

function updatedDate(value) {
  const date = new Date(value)

  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })
    : '—'
}

function AdminProjects({ onSessionExpired }) {
  const [state, setState] = useState({
    status: 'loading',
    projects: [],
  })
  const [attempt, setAttempt] = useState(0)
  const [editingId, setEditingId] = useState(null)
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [creating, setCreating] = useState(false)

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
            ['draft', 'published'].includes(project.status),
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
    setCreating(false)
    setNotice('')
    setState({ status: 'loading', projects: [] })
    setAttempt((value) => value + 1)
  }

  function updateProject(project) {
    setState((previous) => ({
      ...previous,
      projects: previous.projects.map((item) =>
        item.id === project.id
          ? { ...item, ...project }
          : item,
      ),
    }))

    setNotice(`Saved: ${project.title} (${project.status}).`)
  }

  function handleSaved(project) {
    updateProject(project)
    setEditingId(null)
  }

  function handleCreated(project) {
    setState((previous) => ({
      status: 'ready',
      projects: [...previous.projects.filter((item) => item.id !== project.id), project],
    }))
    setCreating(false)
    setSearch('')
    setFilter('all')
    setNotice(`Draft created: ${project.title}.`)
    setEditingId(project.id)
  }

  function handleDeleted(id) {
    setState((previous) => ({
      ...previous,
      projects: previous.projects.filter((project) => project.id !== id),
    }))
    setNotice(`Project #${id} deleted.`)
  }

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

  const query = search.trim().toLowerCase()

  const visible = state.projects.filter((project) =>
    (filter === 'all' || project.status === filter) &&
    `${project.id} ${project.title} ${project.category || ''}`
      .toLowerCase()
      .includes(query),
  )

  const publishedCount = state.projects.filter(
    (project) => project.status === 'published',
  ).length

  return (
    <div className="admin-workspace-note admin-projects-panel">
      <header className="admin-projects-heading">
        <div>
          <span className="admin-eyebrow">Content management</span>
          <h2 id="admin-projects-title">Project articles</h2>
          <p>Create, edit, publish, and manage your portfolio projects.</p>
        </div>

        <div className="admin-project-header-actions">
          <button
            className="admin-button admin-project-secondary"
            type="button"
            onClick={refresh}
            disabled={state.status === 'loading' || creating}
          >
            <i className="bi bi-arrow-clockwise" aria-hidden="true"></i>
            Refresh
          </button>
          <button
            className="admin-button"
            type="button"
            onClick={() => { setNotice(''); setCreating(true) }}
            disabled={state.status !== 'ready' || creating}
          >
            <i className="bi bi-plus-lg" aria-hidden="true"></i>
            New project
          </button>
        </div>
      </header>

      {creating && (
        <NewProjectForm
          onCreated={handleCreated}
          onCancel={() => { setCreating(false); refresh() }}
          onSessionExpired={onSessionExpired}
        />
      )}

      {notice && (
        <p className="admin-projects-notice" role="status">
          {notice}
        </p>
      )}

      {state.status === 'loading' && (
        <p role="status">Loading projects…</p>
      )}

      {state.status === 'error' && (
        <p className="admin-error" role="alert">
          Projects could not be loaded. Click Refresh to try again.
        </p>
      )}

      {state.status === 'ready' && (
        <div className="admin-projects-table-card">
          <div className="admin-projects-toolbar">
            <label className="admin-projects-search">
              <span className="admin-projects-sr-only">
                Search by title, category, or ID
              </span>

              <i className="bi bi-search" aria-hidden="true"></i>

              <input
                type="search"
                placeholder="Search project articles…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <label className="admin-projects-filter">
              <span className="admin-projects-sr-only">
                Filter by publication status
              </span>

              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </label>

            <p className="admin-projects-count" role="status">
              {publishedCount} published
              {' · '}
              {state.projects.length - publishedCount} drafts
            </p>
          </div>

          <div
            className="admin-projects-table-scroll"
            role="region"
            aria-label="Project articles table"
            tabIndex={0}
          >
            <table className="admin-project-table">
              <caption className="admin-projects-sr-only">
                Your project articles and publishing controls
              </caption>

              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Picture</th>
                  <th scope="col">Title</th>
                  <th scope="col">Category</th>
                  <th scope="col">Status</th>
                  <th scope="col">Updated</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>

              <tbody>
                {visible.map((project) => (
                  <tr key={project.id}>
                    <td className="admin-project-id">
                      #{project.id}
                    </td>

                    <td>
                      <Thumbnail
                        key={project.featuredImage || 'empty'}
                        src={project.featuredImage}
                      />
                    </td>

                    <th scope="row" className="admin-project-title">
                      <span>{project.title}</span>

                      {project.isPlaceholder && (
                        <small>Sample content</small>
                      )}
                    </th>

                    <td>
                      <span className="admin-project-category">
                        {project.category || 'Uncategorized'}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`admin-project-status is-${project.status}`}
                      >
                        {project.status}
                      </span>
                    </td>

                    <td className="admin-project-date">
                      {updatedDate(project.updatedAt)}
                    </td>

                    <td>
                      <div className="admin-project-row-actions">
                        <button
                          className="admin-project-icon-button"
                          type="button"
                          disabled={project.status !== 'draft'}
                          title={
                            project.status === 'draft'
                              ? 'Edit article'
                              : 'Return to draft before editing'
                          }
                          aria-label={`Edit ${project.title}`}
                          onClick={() => {
                            setNotice('')
                            setEditingId(project.id)
                          }}
                        >
                          <i
                            className="bi bi-pencil-square"
                            aria-hidden="true"
                          ></i>
                        </button>

                        {project.status === 'published' && (
                          <Link
                            className="admin-project-icon-button"
                            to={`/projects/${project.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="View public article"
                            aria-label={`View ${project.title} (opens in a new tab)`}
                          >
                            <i
                              className="bi bi-eye"
                              aria-hidden="true"
                            ></i>
                          </Link>
                        )}

                        <ProjectDelete
                          key={`delete:${project.id}:${project.updatedAt}`}
                          project={project}
                          onDeleted={handleDeleted}
                          onSessionExpired={onSessionExpired}
                        />

                        <ProjectPublication
                          key={`${project.id}:${project.updatedAt}`}
                          project={project}
                          onChanged={updateProject}
                          onSessionExpired={onSessionExpired}
                        />
                      </div>
                    </td>
                  </tr>
                ))}

                {visible.length === 0 && (
                  <tr>
                    <td colSpan={7} className="admin-projects-empty">
                      {state.projects.length === 0
                        ? 'No projects yet.'
                        : 'No projects match your search or filter.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="admin-projects-footer">
            Showing {visible.length} of {state.projects.length} loaded articles.
          </p>
        </div>
      )}
    </div>
  )
}

export default AdminProjects
