import { useRef, useState } from 'react'

function MessageDelete({
  id,
  subject,
  onDeleted,
  onSessionExpired,
  compact = false,
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  async function handleDelete() {
    if (submitting.current) return

    const confirmed = window.confirm(
      `Permanently delete "${subject || 'this message'}"? This cannot be undone.`,
    )

    if (!confirmed) return

    submitting.current = true
    setBusy(true)
    setError('')

    try {
      const response = await fetch(
        `/api/admin/messages/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify({}),
        },
      )

      const result = await response.json().catch(() => null)

      if (response.status === 401) {
        onSessionExpired()
        return
      }

      if (
        !response.ok ||
        result?.deleted !== true ||
        result?.id !== id
      ) {
        throw new Error(
          result?.message || 'The message could not be deleted.',
        )
      }
    } catch (failure) {
      setError(
        failure instanceof TypeError
          ? 'Unable to reach the server. Refresh the inbox to check whether the message was deleted.'
          : failure.message,
      )
      return
    } finally {
      submitting.current = false
      setBusy(false)
    }

    onDeleted(id)
  }

  return (
    <div className="admin-message-delete">
      <button
        className={
          compact
            ? 'admin-message-icon-button is-danger'
            : 'admin-button admin-button-danger'
        }
        type="button"
        onClick={handleDelete}
        disabled={busy}
        title={busy ? 'Deleting…' : 'Delete message'}
        aria-label={`Delete message: ${subject || 'Untitled'}`}
      >
        {compact ? (
          <i
            className={`bi ${
              busy ? 'bi-hourglass-split' : 'bi-trash'
            }`}
            aria-hidden="true"
          ></i>
        ) : busy ? (
          'Deleting…'
        ) : (
          'Delete message'
        )}
      </button>

      {error && (
        <p className="admin-error" role="alert">{error}</p>
      )}
    </div>
  )
}

export default MessageDelete