import { Link } from 'react-router-dom'
import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'

// Temporary project content.
// Replace each image with the project's screenshot when available.
// This structure can later receive content from your backend.
const projects = Array.from({ length: 9 }, (_, index) => ({
  id: index + 1,
  title: `Project ${index + 1}`,
  description:
    'Project details will be added here, including its purpose, features, and technologies.',
  image: '/image/project_banner.jpg',
  category: 'Development Project',
}))

function Projects() {
  return (
    <div className="projects-page">
      {/* Shared banner above the project collection. */}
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

          {/* Responsive grid: one, two, or three columns. */}
          <div className="row g-4">
            {projects.map((project) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={project.id}
              >
                <article className="project-preview-card">
                  {/* Preview image with a consistent aspect ratio. */}
                  <div className="project-preview-image">
                    <img
                      src={project.image}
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

                    <p>{project.description}</p>

                    {/* Separate action at the bottom of each card. */}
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