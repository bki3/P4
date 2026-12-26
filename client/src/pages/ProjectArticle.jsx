import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import HomeContact from '../HomeContact.jsx'

const developmentSections = [
  { key: 'planning', title: 'Planning & Design' },
  { key: 'implementation', title: 'Implementation' },
  { key: 'challenges', title: 'Challenges & Solutions' },
  { key: 'results', title: 'Results & Impact' },
]

function ProjectArticle() {
  const { id } = useParams()

  const [state, setState] = useState({
    id: '',
    status: 'loading',
    project: null,
  })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch(
          `/api/projects/${encodeURIComponent(id)}`,
          {
            cache: 'no-store',
            signal: controller.signal,
          },
        )

        const result = await response.json().catch(() => null)

        if (!active) return

        if (response.status === 404) {
          setState({
            id,
            status: 'missing',
            project: null,
          })
          return
        }

        if (
          !response.ok ||
          String(result?.project?.id) !== id
        ) {
          throw new Error('Unable to load project.')
        }

        setState({
          id,
          status: 'ready',
          project: result.project,
        })
      } catch {
        if (active) {
          setState({
            id,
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
  }, [id, attempt])

  // Avoid showing the previous article when the URL changes.
  const status = state.id === id ? state.status : 'loading'
  const project = status === 'ready' ? state.project : null

  const title =
    project?.title ??
    (status === 'loading'
      ? 'Loading project'
      : status === 'error'
        ? 'Project unavailable'
        : 'Project not found')

  useEffect(() => {
    const previousTitle = document.title

    document.title = `${title} - Bi Dev Portfolio`
    window.scrollTo({ top: 0, behavior: 'instant' })

    return () => {
      document.title = previousTitle
    }
  }, [id, title])

  function retry() {
    setState({
      id,
      status: 'loading',
      project: null,
    })
    setAttempt((value) => value + 1)
  }

  if (status !== 'ready') {
    return (
      <div className="project-article-page project-blog">
        <div className="container project-article-container py-5">
          {status === 'loading' ? (
            <p role="status">Loading project…</p>
          ) : (
            <>
              <h1>{title}</h1>

              <p role={status === 'error' ? 'alert' : undefined}>
                {status === 'error'
                  ? 'The project could not be loaded. Please try again.'
                  : 'This project is unavailable or has not been published.'}
              </p>

              {status === 'error' && (
                <button
                  className="btn project-article-button"
                  type="button"
                  onClick={retry}
                >
                  Try again
                </button>
              )}

              <p>
                <Link to="/projects">Back to Projects</Link>
              </p>
            </>
          )}
        </div>
      </div>
    )
  }

  const availableLinks = [
    {
      label: 'Live Demo',
      icon: 'bi-globe',
      url: project.links.live,
    },
    {
      label: 'View on GitHub',
      icon: 'bi-github',
      url: project.links.github,
    },
    {
      label: 'Download',
      icon: 'bi-download',
      url: project.links.download,
    },
  ].filter((link) => link.url)

  return (
    <div className="project-article-page project-blog">
      <header className="project-article-header">
        <div className="container project-article-container">
          <nav aria-label="Breadcrumb">
            <ol className="project-article-breadcrumb">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/projects">Projects</Link></li>
              <li aria-current="page">{project.title}</li>
            </ol>
          </nav>

          <h1>{project.title}</h1>

          <p className="project-article-subtitle">
            {project.subtitle}
          </p>

          <ul
            className="project-article-meta"
            aria-label="Project information"
          >
            <li className="project-article-category">
              {project.category}
            </li>

            {project.tags.map((tag) => (
              <li className="project-article-tag" key={tag}>
                {tag}
              </li>
            ))}

            {project.date && <li>{project.date}</li>}

            {project.readTime && (
              <li>{project.readTime} read</li>
            )}
          </ul>
        </div>
      </header>

      <article
        className="container project-article-container project-article-body"
        aria-label={`${project.title} details`}
      >
        {project.featuredImage && (
          <figure className="project-article-figure">
            <img
              src={project.featuredImage}
              alt={project.imageAlt}
              decoding="async"
            />

            {project.featuredImage === '/image/project_banner.jpg' && (
              <figcaption>
                Temporary preview — project screenshot to be added.
              </figcaption>
            )}
          </figure>
        )}

        <section className="project-article-section">
          <h2>Project Overview</h2>

          {project.overview.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </section>

        <section className="project-article-section">
          <h2>Key Features</h2>

          <ul className="project-article-features">
            {project.features.map((feature, index) => (
              <li key={index}>
                <i
                  className="bi bi-check-circle"
                  aria-hidden="true"
                ></i>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="project-article-section">
          <h2>Technologies Used</h2>

          {project.technologies.length > 0 ? (
            <div className="row g-3">
              {project.technologies.map((technology) => (
                <div
                  className="col-12 col-sm-6 col-lg-4"
                  key={technology.name}
                >
                  <div className="project-article-tech">
                    <i
                      className={`bi ${technology.icon}`}
                      aria-hidden="true"
                    ></i>

                    <h3>{technology.name}</h3>
                    <p>{technology.description}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p>Technology details will be added here.</p>
          )}
        </section>

        <details className="project-article-development">
          <summary>Development Process</summary>

          <div>
            {developmentSections.map((section) => (
              <section key={section.key}>
                <h3>{section.title}</h3>
                <p>{project.detailedContent[section.key]}</p>
              </section>
            ))}
          </div>
        </details>

        <section className="project-article-section">
          <h2>Project Links</h2>

          {availableLinks.length > 0 ? (
            <div className="project-article-actions">
              {availableLinks.map((link) => (
                <a
                  className="btn project-article-button"
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i
                    className={`bi ${link.icon}`}
                    aria-hidden="true"
                  ></i>
                  {link.label}
                </a>
              ))}
            </div>
          ) : (
            <p>Project links will be added when available.</p>
          )}
        </section>

        <Link className="project-article-back" to="/projects">
          <i className="bi bi-arrow-left" aria-hidden="true"></i>
          Back to All Projects
        </Link>
      </article>

      <HomeContact />
    </div>
  )
}

export default ProjectArticle