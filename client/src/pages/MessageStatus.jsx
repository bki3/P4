import { useRef, useState } from 'react'

function MessageStatus({
  id,
  status,
  onSessionExpired,
  onChanged,
  compact = true,
}) {
  const [currentStatus, setCurrentStatus] = useState(
    status || 'unread',
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  const label =
    currentStatus === 'read'
      ? 'Mark as unread'
      : 'Mark as read'

  async function changeStatus() {
    if (submitting.current) return

    const nextStatus =
      currentStatus === 'read' ? 'unread' : 'read'

    submitting.current = true
    setBusy(true)
    setError('')

    let updated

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
        result.status !== nextStatus
      ) {
        throw new Error(
          result?.message || 'The status could not be saved.',
        )
      }

      setCurrentStatus(result.status)
      updated = result
    } catch (failure) {
      setError(
        failure instanceof TypeError
          ? 'The status change could not be confirmed. Refresh the inbox to check.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setBusy(false)
    }

    if (updated) onChanged?.(updated)
  }

  const icon = busy
    ? 'bi-hourglass-split'
    : currentStatus === 'read'
      ? 'bi-envelope'
      : 'bi-envelope-open'

  return (
    <div className="admin-message-status">
      {!compact && (
        <p role="status">
          <strong>Status:</strong> {currentStatus}
        </p>
      )}

      <button
        className={
          compact
            ? 'admin-message-icon-button'
            : 'admin-button'
        }
        type="button"
        onClick={changeStatus}
        disabled={busy}
        title={busy ? 'Saving…' : label}
        aria-label={busy ? 'Saving status' : label}
      >
        {compact ? (
          <i
            className={`bi ${icon}`}
            aria-hidden="true"
          ></i>
        ) : (
          busy ? 'Saving…' : label
        )}
      </button>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default MessageStatus