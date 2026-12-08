import { Link } from 'react-router-dom'

import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'
import { projects } from '../data/projects.js'

function Projects() {
  return (
    <div className="projects-page">
      <PageBanner
        title="Turning ideas into real-world solutions."
        image="/image/project_banner.jpg"
        buttonText="View My Resumes"
        buttonLink="/services#resumes"
      />

      <section
        className="projects-gallery"
        aria-labelledby="projects-title"
      >
        <div className="container">
          <header className="projects-gallery-heading">
            <span className="projects-eyebrow">MY WORK</span>

            <h2 id="projects-title">Projects</h2>

            <p>
              A collection of my coursework and personal projects.
            </p>
          </header>

          <div className="row g-4">
            {projects.map((project) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={project.id}
              >
                <article className="project-preview-card">
                  <div className="project-preview-image">
                    <img
                      src={project.featuredImage}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  </div>

                  <div className="project-preview-content">
                    <span className="project-preview-category">
                      {project.category}
                    </span>

                    <h3>
                      <Link to={`/projects/${project.id}`}>
                        {project.title}
                      </Link>
                    </h3>

                    <p>{project.subtitle}</p>

                    {project.tags.length > 0 && (
                      <ul
                        className="project-preview-tags"
                        aria-label={`${project.title} technologies`}
                      >
                        {project.tags.map((tag) => (
                          <li key={tag}>{tag}</li>
                        ))}
                      </ul>
                    )}

                    <Link
                      className="project-preview-link"
                      to={`/projects/${project.id}`}
                      aria-label={`View ${project.title}`}
                    >
                      View Project
                      <i
                        className="bi bi-arrow-up-right"
                        aria-hidden="true"
                      ></i>
                    </Link>
                  </div>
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

export default Projects