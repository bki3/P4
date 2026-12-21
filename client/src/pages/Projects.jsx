import { Link } from 'react-router-dom'

import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'
import { projects } from '../data/projects.js'

// Temporary grouping for the design preview.
// Move an ID between these lists to change its section.
// Each project should appear in only one list.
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

// Build rows containing up to four projects.
function createRows(items) {
  const rows = []

  for (let index = 0; index < items.length; index += 4) {
    rows.push(items.slice(index, index + 4))
  }

  return rows
}

function ProjectCard({ project }) {
  const isPlaceholder = project.category === 'Sample Project'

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
          {isPlaceholder && (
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
  return (
    <div className="projects-page">
      <PageBanner
        title="Turning ideas into real-world solutions."
        image="/image/project_banner.jpg"
        buttonText="View My Resumes"
        buttonLink="/services#resumes"
      />

      <div className="container project-collections">
        {projectSections.map((section) => {
          // Keep the order specified in projectIds.
          const sectionProjects = section.projectIds
            .map((id) =>
              projects.find((project) => project.id === id),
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

                <span
                  className="project-collection-count"
                  aria-label={`${sectionProjects.length} projects`}
                >
                  {sectionProjects.length}
                </span>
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