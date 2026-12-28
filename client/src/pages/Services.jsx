import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'

const serviceIds = [
  'web-development',
  'data-databases',
  'it-support',
]

function validService(service) {
  return Boolean(
    service &&
    serviceIds.includes(service.id) &&
    typeof service.title === 'string' &&
    service.title.trim() &&
    service.title.length <= 100 &&
    typeof service.description === 'string' &&
    service.description.trim() &&
    service.description.length <= 500 &&
    typeof service.icon === 'string' &&
    /^bi-[a-z0-9-]+$/.test(service.icon),
  )
}

// IDs stay the same when a job title is edited.
const resumeIds = [
  'data-engineer',
  'backend-developer',
  'it-support',
]

function validResume(resume) {
  if (
    !resume ||
    !resumeIds.includes(resume.id) ||
    typeof resume.title !== 'string' ||
    !resume.title.trim() ||
    resume.title.length > 100 ||
    typeof resume.description !== 'string' ||
    !resume.description.trim() ||
    resume.description.length > 500 ||
    typeof resume.icon !== 'string' ||
    !/^bi-[a-z0-9-]+$/.test(resume.icon) ||
    typeof resume.available !== 'boolean'
  ) {
    return false
  }

  if (resume.available) {
    return (
      resume.viewUrl ===
        `/api/resumes/${resume.id}/view` &&
      resume.downloadUrl ===
        `/api/resumes/${resume.id}/download`
    )
  }

  return (
    resume.viewUrl === '' &&
    resume.downloadUrl === ''
  )
}

// Each section loads independently and has its own retry button.
function usePublicCards(url, field, ids, isValid) {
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
          !items.every(isValid) ||
          new Set(
            items.map((item) => item.id),
          ).size !== ids.length
        ) {
          throw new Error('Content could not be loaded.')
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
  }, [url, field, ids, isValid, attempt])

  function retry() {
    setState({
      status: 'loading',
      items: [],
    })

    setAttempt((value) => value + 1)
  }

  return [state, retry]
}

function Services() {
  const { hash } = useLocation()

  const [serviceState, retryServices] = usePublicCards(
    '/api/services',
    'services',
    serviceIds,
    validService,
  )

  const [resumeState, retryResumes] = usePublicCards(
    '/api/resumes',
    'resumes',
    resumeIds,
    validResume,
  )

  // Support links such as /services#resumes.
  useEffect(() => {
    if (hash !== '#resumes') return

    const frame = requestAnimationFrame(() => {
      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      document.getElementById('resumes')?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })
    })

    return () => cancelAnimationFrame(frame)
  }, [hash])

  return (
    <div className="services-page">
      <PageBanner
        title="Practical solutions for your next project."
        image="/image/service_banner.webp"
        buttonText="Let’s Talk"
        buttonLink="/contact"
      />

      <section
        className="services-section"
        aria-labelledby="services-title"
      >
        <div className="container">
          <header className="services-section-heading">
            <span className="services-eyebrow">
              WHAT I DO
            </span>

            <h2 id="services-title">How I Can Help</h2>

            <p>
              Combining development, data, and technical
              support to solve practical problems.
            </p>
          </header>

          {serviceState.status === 'loading' && (
            <p role="status">Loading services…</p>
          )}

          {serviceState.status === 'error' && (
            <div role="alert">
              <p>
                Services could not be loaded.
                Please try again.
              </p>

              <button
                className="resume-view-button"
                type="button"
                onClick={retryServices}
              >
                Try again
              </button>
            </div>
          )}

          {serviceState.status === 'ready' && (
            <div className="row g-4">
              {serviceState.items.map((service) => (
                <div
                  className="col-12 col-md-6 col-lg-4"
                  key={service.id}
                >
                  <article className="service-card">
                    <span className="services-card-icon">
                      <i
                        className={`bi ${service.icon}`}
                        aria-hidden="true"
                      ></i>
                    </span>

                    <h3>{service.title}</h3>
                    <p>{service.description}</p>
                  </article>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        id="resumes"
        className="services-resumes"
        aria-labelledby="resumes-title"
      >
        <div className="container">
          <header className="services-section-heading">
            <span className="services-eyebrow">
              MY BACKGROUND
            </span>

            <h2 id="resumes-title">My Resumes</h2>

            <p>
              Explore my background for each position.
              View or download a resume when available.
            </p>
          </header>

          {resumeState.status === 'loading' && (
            <p role="status">Loading resumes…</p>
          )}

          {resumeState.status === 'error' && (
            <div role="alert">
              <p>
                Resumes could not be loaded.
                Please try again.
              </p>

              <button
                className="resume-view-button"
                type="button"
                onClick={retryResumes}
              >
                Try again
              </button>
            </div>
          )}

          {resumeState.status === 'ready' && (
            <div className="row g-4">
              {resumeState.items.map((resume) => (
                <div
                  className="col-12 col-md-6 col-lg-4"
                  key={resume.id}
                >
                  <article className="resume-card">
                    <span className="services-card-icon">
                      <i
                        className={`bi ${resume.icon}`}
                        aria-hidden="true"
                      ></i>
                    </span>

                    <h3>{resume.title}</h3>
                    <p>{resume.description}</p>

                    {resume.available ? (
                      <div className="resume-actions">
                        <a
                          className="resume-view-button"
                          href={resume.viewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View ${resume.title} resume`}
                        >
                          <i
                            className="bi bi-eye"
                            aria-hidden="true"
                          ></i>
                          View
                        </a>

                        <a
                          className="resume-download-button"
                          href={resume.downloadUrl}
                          download
                          aria-label={`Download ${resume.title} resume`}
                        >
                          <i
                            className="bi bi-download"
                            aria-hidden="true"
                          ></i>
                          Download
                        </a>
                      </div>
                    ) : (
                      <span className="resume-availability">
                        Resume coming soon
                      </span>
                    )}
                  </article>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <HomeContact />
    </div>
  )
}

export default Services