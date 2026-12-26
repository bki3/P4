import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'

// Preserve the existing project grouping and order.
const projectSections = [
  {
    id: 'school-projects',
    title: 'School Projects',
    projectIds: [2, 3, 4, 7],
  },
  {
    id: 'personal-projects',
    title: 'Personal Projects',
    projectIds: [1, 5, 6, 8],
  },
]

function createRows(items) {
  const rows = []

  for (let index = 0; index < items.length; index += 4) {
    rows.push(items.slice(index, index + 4))
  }

  return rows
}

function ProjectCard({ project }) {
  return (
    <article className="project-mosaic-card">
      <Link
        className="project-mosaic-link"
        to={`/projects/${project.id}`}
      >
        <div className="project-mosaic-image">
          <img
            src={project.featuredImage}
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className="project-mosaic-content">
          {project.isPlaceholder === true && (
            <span className="project-mosaic-placeholder">
              Placeholder
            </span>
          )}

          <h3>{project.title}</h3>

          <span className="project-mosaic-action">
            View Project
            <i
              className="bi bi-arrow-up-right"
              aria-hidden="true"
            ></i>
          </span>
        </div>
      </Link>
    </article>
  )
}

function Projects() {
  const [state, setState] = useState({
    status: 'loading',
    projects: [],
  })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch('/api/projects', {
          cache: 'no-store',
          signal: controller.signal,
        })

        const result = await response.json().catch(() => null)

        if (!active) return

        if (!response.ok || !Array.isArray(result?.projects)) {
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

    load()

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt])

  function retry() {
    setState({ status: 'loading', projects: [] })
    setAttempt((value) => value + 1)
  }

  return (
    <div className="projects-page">
      <PageBanner
        title="Turning ideas into real-world solutions."
        image="/image/project_banner.jpg"
        buttonText="View My Resumes"
        buttonLink="/services#resumes"
      />

      <div className="container project-collections">
        {state.status === 'loading' && (
          <p role="status">Loading projects…</p>
        )}

        {state.status === 'error' && (
          <div role="alert">
            <p>Projects could not be loaded. Please try again.</p>

            <button
              className="btn project-article-button"
              type="button"
              onClick={retry}
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'ready' &&
          projectSections.map((section) => {
            const sectionProjects = section.projectIds
              .map((id) =>
                state.projects.find((project) => project.id === id),
              )
              .filter(Boolean)

            const rows = createRows(sectionProjects)

            return (
              <section
                className="project-collection"
                aria-labelledby={`${section.id}-title`}
                key={section.id}
              >
                <header className="project-collection-heading">
                  <h2 id={`${section.id}-title`}>
                    {section.title}
                  </h2>
                </header>

                {rows.length > 0 ? (
                  <div className="project-mosaic-rows">
                    {rows.map((row) => (
                      <div
                        className={`project-mosaic-row project-mosaic-row-${row.length}`}
                        key={row[0].id}
                      >
                        {row.map((project) => (
                          <ProjectCard
                            project={project}
                            key={project.id}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="project-collection-empty">
                    Projects will appear here soon.
                  </p>
                )}
              </section>
            )
          })}
      </div>

      <HomeContact />
    </div>
  )
}

export default Projects