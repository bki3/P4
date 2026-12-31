import { useEffect, useState } from 'react'

import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'

// ==================================================
// 1. EDUCATION VALIDATION
// ==================================================

const educationIds = [
  'njit',
  'essex-county-college',
  'felix-houphouet-boigny',
]

const educationFields = [
  ['school', 150, true],
  ['major', 120, true],
  ['minor', 120, false],
  ['qualification', 120, false],
  ['dateLabel', 40, true],
  ['date', 80, true],
  ['description', 500, true],
]

function validEducation(entry) {
  return Boolean(
    entry &&
    educationIds.includes(entry.id) &&
    educationFields.every(
      ([name, maximum, required]) =>
        typeof entry[name] === 'string' &&
        entry[name].length <= maximum &&
        (!required || entry[name].trim().length > 0),
    ),
  )
}

// ==================================================
// 2. TECHNICAL SKILL VALIDATION
// ==================================================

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

  return true
}

// ==================================================
// 3. LOAD EACH COLLECTION INDEPENDENTLY
// ==================================================

function usePublicCollection(url, field, ids, validate) {
  const [state, setState] = useState({
    status: 'loading',
    items: [],
  })

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch(url, {
          cache: 'no-store',
          signal: controller.signal,
        })

        const result = await response.json().catch(() => null)

        if (!active) return

        const items = result?.[field]

        if (
          !response.ok ||
          !Array.isArray(items) ||
          items.length !== ids.length ||
          !items.every(validate) ||
          new Set(
            items.map((item) => item.id),
          ).size !== ids.length
        ) {
          throw new Error('Unable to load page content.')
        }

        setState({
          status: 'ready',
          items: ids.map((id) =>
            items.find((item) => item.id === id),
          ),
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            items: [],
          })
        }
      }
    }

    load()

    return () => {
      active = false
      controller.abort()
    }
  }, [url, field, ids, validate, attempt])

  function retry() {
    setState({
      status: 'loading',
      items: [],
    })

    setAttempt((value) => value + 1)
  }

  return { ...state, retry }
}

// ==================================================
// 4. PUBLIC SKILLS PAGE
// ==================================================

function Skills() {
  const education = usePublicCollection(
    '/api/education',
    'education',
    educationIds,
    validEducation,
  )

  const skills = usePublicCollection(
    '/api/skills',
    'skillGroups',
    groupIds,
    validSkillGroup,
  )

  return (
    <div className="skills-page">
      <PageBanner
        title="Let’s turn skills into solutions."
        image="/image/Skill_banner.jpg"
        buttonText="View My Resumes"
        buttonLink="/services#resumes"
      />

      <section
        className="skills-education"
        aria-labelledby="education-title"
      >
        <div className="container">
          <h2 id="education-title">Education</h2>

          {education.status === 'loading' && (
            <p role="status">Loading education…</p>
          )}

          {education.status === 'error' && (
            <div role="alert">
              <p>
                Education could not be loaded.
                Please try again.
              </p>

              <button
                className="btn project-article-button"
                type="button"
                onClick={education.retry}
              >
                Try again
              </button>
            </div>
          )}

          {education.status === 'ready' && (
            <div className="education-feature-list">
              {education.items.map((school) => (
                <article
                  className="education-feature-card"
                  key={school.id}
                  aria-labelledby={`education-school-${school.id}`}
                >
                  <header className="education-feature-header">
                    <span className="education-feature-eyebrow">
                      School
                    </span>

                    <h3 id={`education-school-${school.id}`}>
                      {school.school}
                    </h3>
                  </header>

                  <div className="education-feature-body">
                    <div className="education-feature-details">
                      <div>
                        <p className="education-feature-label">
                          Field of study
                        </p>

                        <dl className="education-feature-fields">
                          <div>
                            <dt>Major</dt>
                            <dd>{school.major}</dd>
                          </div>

                          {school.minor && (
                            <div>
                              <dt>Minor</dt>
                              <dd>{school.minor}</dd>
                            </div>
                          )}

                          {school.qualification && (
                            <div>
                              <dt>Degree</dt>
                              <dd>{school.qualification}</dd>
                            </div>
                          )}
                        </dl>
                      </div>

                      <div className="education-feature-graduation">
                        <p className="education-feature-label">
                          {school.dateLabel}
                        </p>

                        <p className="education-feature-date">
                          {school.date}
                        </p>
                      </div>
                    </div>

                    <p className="education-feature-description">
                      {school.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        className="skills-details"
        aria-labelledby="technical-skills-title"
      >
        <div className="container">
          <div className="toolkit-introduction">
            <div className="toolkit-heading">
              <span className="toolkit-eyebrow">
                My toolkit
              </span>

              <h2 id="technical-skills-title">
                Technical Skills
              </h2>

              <p>Technologies I use and explore.</p>
            </div>

            <p
              id="skills-assessment-note"
              className="toolkit-assessment"
            >
              Percentages reflect my self-assessed confidence.
            </p>
          </div>

          {skills.status === 'loading' && (
            <p role="status">Loading skills…</p>
          )}

          {skills.status === 'error' && (
            <div role="alert">
              <p>
                Skills could not be loaded.
                Please try again.
              </p>

              <button
                className="btn project-article-button"
                type="button"
                onClick={skills.retry}
              >
                Try again
              </button>
            </div>
          )}

          {skills.status === 'ready' && (
            <div className="toolkit-grid">
              {skills.items.map((group, index) => (
                <article
                  className="toolkit-card"
                  key={group.id}
                  aria-labelledby={`toolkit-group-${group.id}`}
                >
                  <header className="toolkit-card-header">
                    <span
                      className="toolkit-number"
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <h3 id={`toolkit-group-${group.id}`}>
                      {group.title}
                    </h3>
                  </header>

                  <ul
                    className="toolkit-list"
                    aria-label={`${group.title} skills`}
                  >
                    {group.technologies.length === 0 && (
                      <li>Skills will be added soon.</li>
                    )}

                    {group.technologies.map((technology) => (
                      <li key={technology.name}>
                        <div className="toolkit-skill-label">
                          <span>{technology.name}</span>

                          <span className="toolkit-percentage">
                            {technology.value}%
                          </span>
                        </div>

                        <div
                          className="toolkit-track"
                          role="progressbar"
                          aria-label={`${technology.name} confidence`}
                          aria-describedby="skills-assessment-note"
                          aria-valuenow={technology.value}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="toolkit-fill"
                            style={{
                              width: `${technology.value}%`,
                            }}
                          ></div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <HomeContact />
    </div>
  )
}

export default Skills