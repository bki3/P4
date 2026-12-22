import { useRef, useState } from 'react'

export default function MessageStatus({ id, status, onSessionExpired }) {
  const [currentStatus, setCurrentStatus] = useState(status || 'unread')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  async function changeStatus() {
    if (submitting.current) return

    const nextStatus = currentStatus === 'read' ? 'unread' : 'read'

    submitting.current = true
    setBusy(true)
    setError('')

    try {
      const response = await fetch(
        `/api/admin/messages/${encodeURIComponent(id)}/status`,
        {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify({ status: nextStatus }),
        },
      )

      const result = await response.json().catch(() => null)

      if (response.status === 401) {
        onSessionExpired()
        return
      }

      if (
        !response.ok ||
        result?.id !== id ||
        result?.status !== nextStatus
      ) {
        throw new Error(
          result?.message || 'The status could not be saved.',
        )
      }

      setCurrentStatus(result.status)
    } catch (failure) {
      setError(
        failure instanceof TypeError
          ? 'Unable to reach the server. Please try again.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <div className="admin-message-status">
      <p role="status">
        <strong>Status:</strong> {currentStatus}
      </p>

      <button
        className="admin-button"
        type="button"
        onClick={changeStatus}
        disabled={busy}
      >
        {busy
          ? 'Saving…'
          : currentStatus === 'read'
            ? 'Mark as unread'
            : 'Mark as read'}
      </button>

      {error && (
        <p className="admin-error" role="alert">{error}</p>
      )}
    </div>
  )
}