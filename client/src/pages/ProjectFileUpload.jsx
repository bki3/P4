import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'

import './ProjectFileUpload.css'

function ProjectFileUpload({
  kind,
  value,
  disabled,
  onUploaded,
  onSessionExpired,
  onBusyChange,
  onPendingChange,
}) {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const input = useRef(null)
  const submitting = useRef(false)
  const inputId = useId()

  const isImage = kind === 'image'
  const maxSize = (isImage ? 5 : 10) * 1024 * 1024

  const preview = useMemo(
    () =>
      isImage && file
        ? URL.createObjectURL(file)
        : '',
    [file, isImage],
  )

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [preview])

  function clearSelection() {
    setFile(null)
    onPendingChange(false)

    if (input.current) {
      input.current.value = ''
    }
  }

  function choose(event) {
    const selected = event.target.files?.[0]

    setError('')
    setNotice('')
    clearSelection()

    if (!selected) return

    const allowed = isImage
      ? /\.(jpe?g|png|webp)$/i.test(selected.name)
      : /\.pdf$/i.test(selected.name)

    if (
      !allowed ||
      selected.size === 0 ||
      selected.size > maxSize
    ) {
      setError(
        isImage
          ? 'Choose a JPG, PNG, or WebP image up to 5 MB.'
          : 'Choose a PDF up to 10 MB.',
      )
      return
    }

    setFile(selected)
    onPendingChange(true)
  }

  async function upload() {
    if (!file || submitting.current || disabled) return

    submitting.current = true
    setBusy(true)
    onBusyChange(true)
    setError('')
    setNotice('')

    let uploaded
    const selectedName = file.name

    const body = new FormData()
    body.append('file', file)

    try {
      const response = await fetch(
        `/api/admin/uploads/${kind}`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'X-Admin-Request': '1',
          },
          body,
        },
      )

      const result = await response.json().catch(() => null)

      if (response.status === 401) {
        onSessionExpired()
        return
      }

      const expectedURL = isImage
        ? /^\/api\/media\/[a-f0-9]{64}\.webp$/
        : /^\/api\/media\/[a-f0-9]{64}\.pdf$/

      if (
        !response.ok ||
        result?.uploaded !== true ||
        result.kind !== kind ||
        typeof result.url !== 'string' ||
        !expectedURL.test(result.url)
      ) {
        throw new Error(
          result?.message ||
            'The upload could not be confirmed. Please try again.',
        )
      }

      uploaded = result
    } catch (failure) {
      setError(
        failure instanceof TypeError
          ? 'The upload could not be confirmed. Check the backend and try again.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setBusy(false)
      onBusyChange(false)
    }

    if (uploaded) {
      onUploaded(uploaded.url, selectedName)
      clearSelection()

      setNotice(
        'Uploaded. Save the draft to attach this file to the project.',
      )
    }
  }

  const imageSource =
    preview ||
    (
      typeof value === 'string' &&
      /^(\/(?!\/)|https?:\/\/)/i.test(value)
        ? value
        : ''
    )

  return (
    <div
      className="project-file-upload"
      aria-busy={busy}
    >
      <div className="project-file-upload-heading">
        <i
          className={`bi ${
            isImage ? 'bi-image' : 'bi-file-earmark-pdf'
          }`}
          aria-hidden="true"
        ></i>

        <div>
          <h4>
            {isImage
              ? 'Upload project image'
              : 'Upload project PDF'}
          </h4>

          <p>
            {isImage
              ? 'JPG, PNG, or WebP · Maximum 5 MB'
              : 'PDF document · Maximum 10 MB'}
          </p>
        </div>
      </div>

      {isImage && imageSource && (
        <figure className="project-file-preview">
          <img
            src={imageSource}
            alt={
              preview
                ? 'Selected image preview'
                : 'Current project image'
            }
          />

          <figcaption>
            {preview
              ? 'Selected image — upload it before saving.'
              : 'Current image'}
          </figcaption>
        </figure>
      )}

      <label
        className="project-file-picker"
        htmlFor={inputId}
      >
        <span>
          {isImage
            ? 'Choose image from your computer'
            : 'Choose PDF from your computer'}
        </span>

        <input
          ref={input}
          id={inputId}
          type="file"
          disabled={disabled || busy}
          accept={
            isImage
              ? '.jpg,.jpeg,.png,.webp'
              : '.pdf'
          }
          onChange={choose}
        />
      </label>

      {file && (
        <p className="project-file-selected">
          {file.name}
          {' · '}
          {(file.size / 1024 / 1024).toFixed(2)} MB
        </p>
      )}

      <div className="project-file-upload-actions">
        <button
          className="admin-button"
          type="button"
          onClick={upload}
          disabled={!file || disabled || busy}
        >
          <i
            className={`bi ${
              busy
                ? 'bi-hourglass-split'
                : 'bi-cloud-arrow-up'
            }`}
            aria-hidden="true"
          ></i>

          {busy
            ? 'Uploading…'
            : isImage
              ? 'Upload image'
              : 'Upload PDF'}
        </button>

        {file && (
          <button
            className="admin-button project-file-secondary"
            type="button"
            onClick={clearSelection}
            disabled={disabled || busy}
          >
            Cancel selection
          </button>
        )}
      </div>

      {!isImage && value && (
        <p className="project-file-selected">
          Current download: {value}
        </p>
      )}

      {notice && (
        <p
          className="project-file-success"
          role="status"
        >
          {notice}
        </p>
      )}

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default ProjectFileUpload