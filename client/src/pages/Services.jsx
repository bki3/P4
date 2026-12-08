import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'

// Service descriptions.
// These can later be managed through your CMS.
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

// Role-specific resumes.
// Add the public PDF path to file when each resume is ready.
// Example: file: '/resumes/bi-irie-backend-developer.pdf'
const resumes = [
  {
    title: 'Junior Data Engineer',
    icon: 'bi-database',
    description:
      'Focused on databases, data preparation, Python, and information systems.',
    file: '',
  },
  {
    title: 'Backend Developer',
    icon: 'bi-server',
    description:
      'Focused on server-side development, REST APIs, and database integration.',
    file: '',
  },
  {
    title: 'IT Support',
    icon: 'bi-headset',
    description:
      'Focused on troubleshooting, technical assistance, and communication.',
    file: '',
  },
]

function Services() {
  const { hash } = useLocation()

  // Scroll to the resume section when visitors follow
  // a link such as /services#resumes.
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
      {/* Shared page introduction. */}
      <PageBanner
        title="Practical solutions for your next project."
        image="/image/service_banner.webp"
        buttonText="Let’s Talk"
        buttonLink="/contact"
      />

      {/* Services: one card per area of work. */}
      <section
        className="services-section"
        aria-labelledby="services-title"
      >
        <div className="container">
          <header className="services-section-heading">
            <span className="services-eyebrow">WHAT I DO</span>
            <h2 id="services-title">How I Can Help</h2>
            <p>
              Combining development, data, and technical support
              to solve practical problems.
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

      {/* Resumes remain part of the Services page. */}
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

          <div className="row g-4">
            {resumes.map((resume) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={resume.title}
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

                  {/* Only show working links when a PDF is set. */}
                  {resume.file ? (
                    <div className="resume-actions">
                      <a
                        className="resume-view-button"
                        href={resume.file}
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
                        href={resume.file}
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
        </div>
      </section>

      <HomeContact />
    </div>
  )
}

export default Services