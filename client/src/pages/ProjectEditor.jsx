import { useEffect, useRef, useState } from 'react'
import ProjectFileUpload from './ProjectFileUpload.jsx'

const developmentFields = [
  ['planning', 'Planning & Design'],
  ['implementation', 'Implementation'],
  ['challenges', 'Challenges & Solutions'],
  ['results', 'Results & Impact'],
]

function Field({
  label,
  value,
  onChange,
  multiline = false,
  ...props
}) {
  const Control = multiline ? 'textarea' : 'input'

  return (
    <label className="project-editor-field">
      <span>{label}</span>

      <Control
        {...props}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={multiline ? 4 : undefined}
      />
    </label>
  )
}

function editable(project) {
  return {
    title: project.title,
    subtitle: project.subtitle,
    category: project.category,
    projectGroup: project.projectGroup || 'other',
    date: project.date,
    readTime: project.readTime,
    featuredImage: project.featuredImage,
    imageAlt: project.imageAlt,
    tags: project.tags.join(', '),
    overview: project.overview.join('\n\n'),
    features: project.features.join('\n'),
    technologies: project.technologies.map((technology) => ({
      name: technology.name,
      description: technology.description,
      icon: technology.icon || '',
      color: technology.color || '',
    })),
    detailedContent: { ...project.detailedContent },
    links: { ...project.links },
    isPlaceholder: project.isPlaceholder === true,
  }
}

function ArticleForm({
  project,
  onSaved,
  onCancel,
  onSessionExpired,
}) {
  const [form, setForm] = useState(() => editable(project))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [blocked, setBlocked] = useState(false)

  const [imageUploading, setImageUploading] = useState(false)
  const [documentUploading, setDocumentUploading] = useState(false)
  const [imagePending, setImagePending] = useState(false)
  const [documentPending, setDocumentPending] = useState(false)

  const submitting = useRef(false)

  const uploading = imageUploading || documentUploading
  const pending = imagePending || documentPending

  const dirty =
    JSON.stringify(form) !== JSON.stringify(editable(project))

  useEffect(() => {
    if (!dirty && !pending && !uploading) return

    function warn(event) {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', warn)

    return () => {
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty, pending, uploading])

  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  function technologyChange(index, key, value) {
    setForm((previous) => ({
      ...previous,
      technologies: previous.technologies.map((item, position) =>
        position === index ? { ...item, [key]: value } : item,
      ),
    }))
  }

  function cancel() {
    if (busy || uploading) return

    if (
      (dirty || pending) &&
      !window.confirm('Discard your unsaved project changes?')
    ) {
      return
    }

    onCancel()
  }

  async function save(event) {
    event.preventDefault()

    if (submitting.current || blocked || uploading) return

    if (pending) {
      setError(
        'Upload the selected files or cancel their selection before saving.',
      )
      return
    }

    submitting.current = true
    setBusy(true)
    setError('')

    const split = (value, separator) =>
      value
        .split(separator)
        .map((item) => item.trim())
        .filter(Boolean)

    const payload = {
      ...form,
      tags: split(form.tags, ','),
      overview: split(form.overview, /\n\s*\n/),
      features: split(form.features, '\n'),
      expectedUpdatedAt: project.updatedAt,
    }

    let savedProject

    try {
      const response = await fetch(
        `/api/admin/projects/${project.id}`,
        {
          method: 'PUT',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify(payload),
        },
      )

      const result = await response.json().catch(() => null)

      if (response.status === 401) {
        onSessionExpired()
        return
      }

      if (response.status === 409) {
        setBlocked(true)
      }

      if (
        !response.ok ||
        result?.saved !== true ||
        result.project?.id !== project.id
      ) {
        throw new Error(
          result?.message ||
            'The save could not be confirmed. Reopen the editor to check.',
        )
      }

      savedProject = result.project
    } catch (failure) {
      setError(
        failure instanceof TypeError
          ? 'The save could not be confirmed. Your text is still here. Reopen the editor to check the saved version.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setBusy(false)
    }

    if (savedProject) {
      onSaved(savedProject)
    }
  }

  return (
    <form
      className="project-editor"
      onSubmit={save}
      aria-busy={busy || uploading}
    >
      <h3>Edit {project.title}</h3>

      <p>
        Save your changes as a draft. This does not publish the article.
      </p>

      <fieldset disabled={busy || uploading}>
        <legend>Article details</legend>

        {[
          ['title', 'Title', 150, true],
          ['subtitle', 'Subtitle', 500, false],
          ['category', 'Category', 100, true],
          ['date', 'Display date, for example January 2027', 80, false],
          ['readTime', 'Reading time, for example 5 min', 40, false],
          [
            'featuredImage',
            'Image URL or path',
            2000,
            false,
          ],
          ['imageAlt', 'Image description', 300, false],
        ].map(([key, label, maxLength, required]) => (
          <Field
            key={key}
            label={label}
            value={form[key]}
            maxLength={maxLength}
            required={required}
            onChange={(value) => change(key, value)}
          />
        ))}

        <label className="project-editor-field">
          <span>Project group</span>

          <select
            className="project-editor-group-select"
            value={form.projectGroup}
            onChange={(event) =>
              change('projectGroup', event.target.value)
            }
          >
            <option value="school">School Projects</option>
            <option value="personal">Personal Projects</option>
            <option value="other">Other Projects</option>
          </select>
        </label>

        <ProjectFileUpload
          kind="image"
          value={form.featuredImage}
          disabled={busy || documentUploading}
          onBusyChange={setImageUploading}
          onPendingChange={setImagePending}
          onSessionExpired={onSessionExpired}
          onUploaded={(url, filename) =>
            setForm((previous) => ({
              ...previous,
              featuredImage: url,
              imageAlt:
                previous.imageAlt ||
                filename.replace(/\.[^.]+$/, ''),
            }))
          }
        />

        <p>
          You can upload an image or enter an existing image URL above.
        </p>

        <Field
          label="Tags, separated by commas"
          value={form.tags}
          onChange={(value) => change('tags', value)}
        />
      </fieldset>

      <fieldset disabled={busy || uploading}>
        <legend>Project Overview</legend>

        <p>Leave a blank line between paragraphs.</p>

        <Field
          label="Overview paragraphs"
          multiline
          value={form.overview}
          onChange={(value) => change('overview', value)}
        />
      </fieldset>

      <fieldset disabled={busy || uploading}>
        <legend>Key Features</legend>

        <p>
          Enter one feature on each line.
          Remove a line to remove a feature.
        </p>

        <Field
          label="Features"
          multiline
          value={form.features}
          onChange={(value) => change('features', value)}
        />
      </fieldset>

      <fieldset disabled={busy || uploading}>
        <legend>Technologies Used</legend>

        {form.technologies.map((technology, index) => (
          <div
            className="project-editor-technology"
            key={index}
          >
            <h4>Technology {index + 1}</h4>

            {[
              ['name', 'Name', 100],
              ['description', 'Description', 500],
              ['icon', 'Icon, for example bi-code-square', 80],
              [
                'color',
                'Color class, for example text-info (optional)',
                80,
              ],
            ].map(([key, label, maxLength]) => (
              <Field
                key={key}
                label={label}
                value={technology[key]}
                maxLength={maxLength}
                required={key === 'name'}
                onChange={(value) =>
                  technologyChange(index, key, value)
                }
              />
            ))}

            <button
              className="admin-button admin-button-danger"
              type="button"
              onClick={() =>
                change(
                  'technologies',
                  form.technologies.filter(
                    (_, position) => position !== index,
                  ),
                )
              }
            >
              Remove technology {index + 1}
            </button>
          </div>
        ))}

        <button
          className="admin-button"
          type="button"
          disabled={form.technologies.length >= 20}
          onClick={() =>
            change('technologies', [
              ...form.technologies,
              {
                name: '',
                description: '',
                icon: 'bi-code-square',
                color: '',
              },
            ])
          }
        >
          Add technology
        </button>
      </fieldset>

      <fieldset disabled={busy || uploading}>
        <legend>Development Process</legend>

        {developmentFields.map(([key, label]) => (
          <Field
            key={key}
            label={label}
            multiline
            maxLength={8000}
            value={form.detailedContent[key]}
            onChange={(value) =>
              change('detailedContent', {
                ...form.detailedContent,
                [key]: value,
              })
            }
          />
        ))}
      </fieldset>

      <fieldset disabled={busy || uploading}>
        <legend>Project Links</legend>

        {[
          ['live', 'Live website'],
          ['github', 'GitHub'],
          ['download', 'Download'],
        ].map(([key, label]) => (
          <Field
            key={key}
            label={label}
            maxLength={2000}
            value={form.links[key]}
            onChange={(value) =>
              change('links', {
                ...form.links,
                [key]: value,
              })
            }
          />
        ))}

        <ProjectFileUpload
          kind="document"
          value={form.links.download}
          disabled={busy || imageUploading}
          onBusyChange={setDocumentUploading}
          onPendingChange={setDocumentPending}
          onSessionExpired={onSessionExpired}
          onUploaded={(url) =>
            setForm((previous) => ({
              ...previous,
              links: {
                ...previous.links,
                download: url,
              },
            }))
          }
        />

        <p>
          Leave unavailable links empty.
          An uploaded PDF fills the Download field.
        </p>

        <label className="admin-password-toggle">
          <input
            type="checkbox"
            checked={form.isPlaceholder}
            onChange={(event) =>
              change('isPlaceholder', event.target.checked)
            }
          />
          This article still contains sample content
        </label>
      </fieldset>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {pending && (
        <p role="status">
          Upload the selected files or cancel their selection before saving.
        </p>
      )}

      <div className="admin-message-actions">
        <button
          className="admin-button"
          type="submit"
          disabled={busy || blocked || uploading || pending}
        >
          {busy ? 'Saving…' : 'Save draft'}
        </button>

        <button
          className="admin-button"
          type="button"
          disabled={busy || uploading}
          onClick={cancel}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function ProjectEditor({
  id,
  onSaved,
  onCancel,
  onSessionExpired,
}) {
  const [state, setState] = useState({
    status: 'loading',
    project: null,
  })

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch(
          `/api/admin/projects/${id}`,
          {
            credentials: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
          },
        )

        const result = await response.json().catch(() => null)

        if (!active) return

        if (response.status === 401) {
          onSessionExpired()
          return
        }

        const project = result?.project

        if (
          !response.ok ||
          project?.id !== id ||
          project.status !== 'draft' ||
          !Array.isArray(project.tags) ||
          !Array.isArray(project.overview) ||
          !Array.isArray(project.features) ||
          !Array.isArray(project.technologies) ||
          !project.detailedContent ||
          !project.links ||
          !project.updatedAt
        ) {
          throw new Error('Project unavailable for editing.')
        }

        setState({
          status: 'ready',
          project,
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            project: null,
          })
        }
      }
    }

    load()

    return () => {
      active = false
      controller.abort()
    }
  }, [id, onSessionExpired])

  if (state.status === 'loading') {
    return <p role="status">Loading article editor…</p>
  }

  if (state.status === 'error') {
    return (
      <div>
        <p className="admin-error" role="alert">
          The article could not be loaded for editing.
        </p>

        <button
          className="admin-button"
          type="button"
          onClick={onCancel}
        >
          Back to projects
        </button>
      </div>
    )
  }

  return (
    <ArticleForm
      key={state.project.id}
      project={state.project}
      onSaved={onSaved}
      onCancel={onCancel}
      onSessionExpired={onSessionExpired}
    />
  )
}

export default ProjectEditor