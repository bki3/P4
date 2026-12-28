import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'

const services = [
  {
    title: 'Web & Backend Development',
    icon: 'bi-code-slash',
    description:
      'Building responsive websites, server logic, and database-connected applications using React, Node.js, PHP, and Django.',
  },
  {
    title: 'Data & Databases',
    icon: 'bi-database',
    description:
      'Organizing application data, working with MongoDB and MySQL, and developing skills in data preparation and reporting.',
  },
  {
    title: 'IT Support',
    icon: 'bi-pc-display',
    description:
      'Helping troubleshoot software, connectivity, and everyday computer problems with clear communication and practical solutions.',
  },
]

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

function Services() {
  const { hash } = useLocation()

  const [state, setState] = useState({
    status: 'loading',
    resumes: [],
  })

  const [attempt, setAttempt] = useState(0)

  // Load saved titles, descriptions, and PDF availability.
  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadResumes() {
      try {
        const response = await fetch('/api/resumes', {
          cache: 'no-store',
          signal: controller.signal,
        })

        const result = await response.json().catch(() => null)

        if (!active) return

        if (
          !response.ok ||
          !Array.isArray(result?.resumes) ||
          result.resumes.length !== resumeIds.length ||
          !result.resumes.every(validResume) ||
          new Set(
            result.resumes.map((resume) => resume.id),
          ).size !== resumeIds.length
        ) {
          throw new Error('Unable to load resumes.')
        }

        setState({
          status: 'ready',
          resumes: resumeIds.map((id) =>
            result.resumes.find(
              (resume) => resume.id === id,
            ),
          ),
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            resumes: [],
          })
        }
      }
    }

    loadResumes()

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt])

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

  function retry() {
    setState({
      status: 'loading',
      resumes: [],
    })

    setAttempt((value) => value + 1)
  }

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

          <div className="row g-4">
            {services.map((service) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={service.title}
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

          {state.status === 'loading' && (
            <p role="status">Loading resumes…</p>
          )}

          {state.status === 'error' && (
            <div role="alert">
              <p>
                Resumes could not be loaded.
                Please try again.
              </p>

              <button
                className="resume-view-button"
                type="button"
                onClick={retry}
              >
                Try again
              </button>
            </div>
          )}

          {state.status === 'ready' && (
            <div className="row g-4">
              {state.resumes.map((resume) => (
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