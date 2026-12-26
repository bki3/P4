import { useRef, useState } from 'react'

function ProjectPublication({
  project,
  onChanged,
  onSessionExpired,
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  const published = project.status === 'published'

  async function changeStatus() {
    if (submitting.current) return

    setError('')

    if (!published && project.isPlaceholder !== false) {
      setError(
        'Replace the sample content, uncheck the sample content box in the editor, and save the draft first.',
      )
      return
    }

    const nextStatus = published ? 'draft' : 'published'

    const question = published
      ? `Return "${project.title}" to draft? It will be removed from the public API until you publish it again.`
      : `Publish "${project.title}"? Its saved content will become available through the public API.`

    if (!window.confirm(question)) return

    submitting.current = true
    setBusy(true)

    let updatedProject

    try {
      const response = await fetch(
        `/api/admin/projects/${project.id}/status`,
        {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify({
            status: nextStatus,
            expectedUpdatedAt: project.updatedAt,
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
        result.project?.id !== project.id ||
        result.project.status !== nextStatus
      ) {
        throw new Error(
          result?.message ||
            'The status change could not be confirmed. Refresh the project list to check.',
        )
      }

      updatedProject = result.project
    } catch (failure) {
      setError(
        failure instanceof TypeError
          ? 'The status change could not be confirmed. Refresh the project list to check before trying again.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setBusy(false)
    }

    if (updatedProject) {
      onChanged(updatedProject)
    }
  }

  return (
    <div>
      <button
        className={`admin-button${published ? ' admin-button-danger' : ''}`}
        type="button"
        disabled={busy}
        onClick={changeStatus}
      >
        {busy
          ? 'Updating…'
          : published
            ? 'Return to draft'
            : 'Publish article'}
      </button>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default ProjectPublication