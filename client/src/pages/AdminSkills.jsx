import { useEffect, useRef, useState } from 'react'
import './AdminSkills.css'

const groupIds = [
  'frontend-development',
  'backend-development',
  'databases',
  'cloud-ai',
  'development-workflow',
  'api-development-testing',
]

function validSkillGroup(group) {
  if (
    !group ||
    !groupIds.includes(group.id) ||
    typeof group.title !== 'string' ||
    !group.title.trim() ||
    group.title.length > 100 ||
    !Array.isArray(group.technologies) ||
    group.technologies.length > 30
  ) {
    return false
  }

  const names = new Set()

  for (const item of group.technologies) {
    if (
      !item ||
      typeof item.name !== 'string' ||
      !item.name.trim() ||
      item.name.trim().length > 60 ||
      !Number.isInteger(item.value) ||
      item.value < 0 ||
      item.value > 100
    ) {
      return false
    }

    const name = item.name.trim().toLowerCase()

    if (names.has(name)) return false
    names.add(name)
  }

  if (group.updatedAt === null) return true
  if (typeof group.updatedAt !== 'string') return false

  const date = new Date(group.updatedAt)

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString() === group.updatedAt
  )
}

function SkillGroupEditor({
  group,
  number,
  onSaved,
  onBusyChange,
  onSessionExpired,
}) {
  const [title, setTitle] = useState(group.title)

  const [rows, setRows] = useState(() =>
    group.technologies.map((item, index) => ({
      key: index,
      name: item.name,
      value: String(item.value),
    })),
  )

  const [busy, setBusy] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [error, setError] = useState('')

  const nextKey = useRef(group.technologies.length)
  const submitting = useRef(false)

  const changed =
    title !== group.title ||
    rows.length !== group.technologies.length ||
    rows.some(
      (row, index) =>
        row.name !== group.technologies[index]?.name ||
        row.value !==
          String(group.technologies[index]?.value),
    )

  function updateRow(key, changes) {
    setRows((previous) =>
      previous.map((row) =>
        row.key === key ? { ...row, ...changes } : row,
      ),
    )

    setError('')
  }

  function addRow() {
    if (busy || blocked || rows.length >= 30) return

    const row = {
      key: nextKey.current++,
      name: '',
      value: '50',
    }

    setRows((previous) => [...previous, row])
    setError('')
  }

  function removeRow(key) {
    if (busy || blocked) return

    setRows((previous) =>
      previous.filter((row) => row.key !== key),
    )

    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (submitting.current || blocked || !changed) return

    const savedTitle = title.trim()

    if (!savedTitle || savedTitle.length > 100) {
      setError(
        'Enter a category title between 1 and 100 characters.',
      )
      return
    }

    const technologies = rows.map((row) => ({
      name: row.name.trim(),
      value: Number(row.value),
    }))

    const names = technologies.map((item) =>
      item.name.toLowerCase(),
    )

    if (
      rows.length > 30 ||
      rows.some((row) => !row.value.trim()) ||
      technologies.some(
        (item) =>
          !item.name ||
          item.name.length > 60 ||
          !Number.isInteger(item.value) ||
          item.value < 0 ||
          item.value > 100,
      ) ||
      new Set(names).size !== names.length
    ) {
      setError(
        'Use unique skill names and whole-number percentages from 0 to 100. Each category can contain up to 30 skills.',
      )
      return
    }

    submitting.current = true
    setBusy(true)
    setError('')
    onBusyChange(group.id, true)

    let saved

    try {
      const response = await fetch(
        `/api/admin/skills/${group.id}`,
        {
          method: 'PUT',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Request': '1',
          },
          body: JSON.stringify({
            title: savedTitle,
            technologies,
            expectedUpdatedAt: group.updatedAt,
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
        !validSkillGroup(result.skillGroup) ||
        result.skillGroup.updatedAt === null ||
        result.skillGroup.id !== group.id ||
        result.skillGroup.title !== savedTitle ||
        JSON.stringify(result.skillGroup.technologies) !==
          JSON.stringify(technologies)
      ) {
        throw new Error(
          result?.message ||
            'The save could not be confirmed.',
        )
      }

      saved = result.skillGroup
    } catch (failure) {
      setBlocked(true)

      setError(
        failure instanceof TypeError
          ? 'The save could not be confirmed. Refresh skills to check the saved version.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setBusy(false)
      onBusyChange(group.id, false)
    }

    if (saved) {
      onSaved(saved)
    }
  }

  return (
    <article
      className="admin-skill-card"
      aria-busy={busy}
    >
      <header className="admin-skill-card-heading">
        <span
          className="admin-skill-number"
          aria-hidden="true"
        >
          {String(number).padStart(2, '0')}
        </span>

        <h3>{group.title}</h3>
      </header>

      <form
        className="admin-skill-form"
        onSubmit={handleSubmit}
      >
        <label htmlFor={`skill-title-${group.id}`}>
          Category title
        </label>

        <input
          id={`skill-title-${group.id}`}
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

        <div
          className="admin-skill-columns"
          aria-hidden="true"
        >
          <span>Skill name</span>
          <span>Confidence %</span>
          <span></span>
        </div>

        <div className="admin-skill-rows">
          {rows.map((row, index) => (
            <div
              className="admin-skill-row"
              key={row.key}
            >
              <input
                type="text"
                value={row.name}
                maxLength={60}
                required
                aria-label={`Skill ${index + 1} name in ${group.title}`}
                disabled={busy || blocked}
                onChange={(event) =>
                  updateRow(row.key, {
                    name: event.target.value,
                  })
                }
              />

              <input
                type="number"
                value={row.value}
                min={0}
                max={100}
                step={1}
                required
                aria-label={`Confidence percentage for ${
                  row.name || `skill ${index + 1}`
                } in ${group.title}`}
                disabled={busy || blocked}
                onChange={(event) =>
                  updateRow(row.key, {
                    value: event.target.value,
                  })
                }
              />

              <button
                className="admin-skill-remove"
                type="button"
                disabled={busy || blocked}
                aria-label={`Remove ${
                  row.name || `skill ${index + 1}`
                } from ${group.title}`}
                onClick={() => removeRow(row.key)}
              >
                <i
                  className="bi bi-trash"
                  aria-hidden="true"
                ></i>
              </button>
            </div>
          ))}
        </div>

        {rows.length === 0 && (
          <p className="admin-skill-help">
            This category has no skills. Use Add skill
            to create one.
          </p>
        )}

        <p className="admin-skill-help">
          {rows.length}/30 skills. Confidence is a whole
          number from 0 to 100.
        </p>

        <div className="admin-skill-actions">
          <button
            className="admin-button admin-skill-add"
            type="button"
            onClick={addRow}
            disabled={
              busy ||
              blocked ||
              rows.length >= 30
            }
          >
            Add skill
          </button>

          <button
            className="admin-button"
            type="submit"
            disabled={busy || blocked || !changed}
          >
            {busy ? 'Saving…' : 'Save category'}
          </button>
        </div>
      </form>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {blocked && (
        <p className="admin-skill-help">
          Click Refresh skills before trying again.
        </p>
      )}
    </article>
  )
}

function AdminSkills({ onSessionExpired }) {
  const [state, setState] = useState({
    status: 'loading',
    groups: [],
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
          '/api/admin/skills',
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
          !Array.isArray(result?.skillGroups) ||
          result.skillGroups.length !== groupIds.length ||
          !result.skillGroups.every(validSkillGroup) ||
          new Set(
            result.skillGroups.map((group) => group.id),
          ).size !== groupIds.length
        ) {
          throw new Error('Unable to load skills.')
        }

        setState({
          status: 'ready',
          groups: groupIds.map((id) =>
            result.skillGroups.find(
              (group) => group.id === id,
            ),
          ),
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            groups: [],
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

  function handleSaved(group) {
    setState((previous) => ({
      ...previous,
      groups: previous.groups.map((item) =>
        item.id === group.id ? group : item,
      ),
    }))

    setNotice(`Updated: ${group.title}.`)
  }

  function handleBusyChange(id, busy) {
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
      groups: [],
    })

    setAttempt((value) => value + 1)
  }

  return (
    <section
      className="admin-workspace-note admin-skills-panel"
      aria-labelledby="admin-skills-title"
    >
      <div className="admin-dashboard-heading">
        <div>
          <h2 id="admin-skills-title">
            Technical Skills
          </h2>

          <p>
            Edit category titles, skill names, and confidence
            percentages. Additions and removals are applied
            when you save the category.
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
          Refresh skills
        </button>
      </div>

      {notice && (
        <p
          className="admin-skills-notice"
          role="status"
        >
          {notice}
        </p>
      )}

      {state.status === 'loading' && (
        <p role="status">Loading skills…</p>
      )}

      {state.status === 'error' && (
        <p className="admin-error" role="alert">
          Skills could not be loaded. Click Refresh
          skills to try again.
        </p>
      )}

      {state.status === 'ready' && (
        <div className="admin-skills-grid">
          {state.groups.map((group, index) => (
            <SkillGroupEditor
              key={`${group.id}:${group.updatedAt}`}
              group={group}
              number={index + 1}
              onSaved={handleSaved}
              onBusyChange={handleBusyChange}
              onSessionExpired={onSessionExpired}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default AdminSkills