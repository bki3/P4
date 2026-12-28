import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'
import './Projects.css'

const projectSections = [
  {
    id: 'school-projects',
    title: 'School Projects',
    group: 'school',
  },
  {
    id: 'personal-projects',
    title: 'Personal Projects',
    group: 'personal',
  },
  {
    id: 'other-projects',
    title: 'Other Projects',
    group: 'other',
  },
]

function groupFor(project) {
  if (['school', 'personal', 'other'].includes(project.projectGroup)) {
    return project.projectGroup
  }

  // Preserve grouping for older records.
  if ([2, 3, 4, 7].includes(project.id)) return 'school'
  if ([1, 5, 6, 8].includes(project.id)) return 'personal'

  return 'other'
}

function buildSections(projects) {
  return projectSections
    .map((section) => ({
      ...section,
      projects: projects.filter(
        (project) => groupFor(project) === section.group,
      ),
    }))
    .filter((section) =>
      section.group !== 'other' || section.projects.length > 0,
    )
}

function ProjectCard({ project }) {
  const image = project.featuredImage || '/image/project_banner.jpg'

  return (
    <article className="project-uniform-card">
      <Link
        className="project-uniform-link"
        to={`/projects/${project.id}`}
      >
        <div className="project-uniform-image">
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
          />

          {project.isPlaceholder === true && (
            <span className="project-uniform-placeholder">
              Placeholder
            </span>
          )}
        </div>

        <div className="project-uniform-content">
          <h3 title={project.title}>{project.title}</h3>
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

        if (
          !response.ok ||
          !Array.isArray(result?.projects) ||
          !result.projects.every((project) =>
            project &&
            Number.isSafeInteger(project.id) &&
            project.id > 0 &&
            typeof project.title === 'string',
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

  const sections = buildSections(state.projects)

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
          sections.map((section) => (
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

              {section.projects.length > 0 ? (
                <div className="project-uniform-grid">
                  {section.projects.map((project) => (
                    <ProjectCard
                      project={project}
                      key={project.id}
                    />
                  ))}
                </div>
              ) : (
                <p className="project-collection-empty">
                  Projects will appear here soon.
                </p>
              )}
            </section>
          ))}
      </div>

      <HomeContact />
    </div>
  )
}

export default Projects