// Navigate between React pages without reloading the website.
import { Link } from 'react-router-dom'

// Reuse the contact section from the Home page.
import HomeContact from '../HomeContact.jsx'


// ==================================================
// 1. EDUCATION DATA
// Each object becomes one education card.
// ==================================================

const education = [
  {
    title: 'Abidjan University | Bioanthropology',
    description:
      'Studied Bioanthropology, exploring human behavior and the relationship between people and their environment.',
  },
  {
    title: 'Essex County College | Computer Information Systems',
    description:
      'Earned an Associate of Science in Computer Information Systems in May 2023.',
  },
  {
    title: 'NJIT | Information Systems',
    description:
      'Studying Information Systems with an Information Technology minor. Expected graduation: April 2027.',
  },
]


// ==================================================
// 2. SKILLS DATA
// Each group becomes one card.
// Each technology has:
//   name: the displayed technology name.
//   value: the self-assessed confidence percentage.
// ==================================================

const skillGroups = [
  {
    title: 'Frontend Development',
    icon: 'bi-code-slash',
    technologies: [
      { name: 'HTML5', value: 90 },
      { name: 'CSS', value: 90 },
      { name: 'Bootstrap', value: 85 },
      { name: 'JavaScript', value: 85 },
      { name: 'React', value: 80 },
      { name: 'Next.js', value: 75 },
    ],
  },
  {
    title: 'Backend Development',
    icon: 'bi-server',
    technologies: [
      { name: 'Node.js', value: 85 },
      { name: 'Express', value: 85 },
      { name: 'PHP', value: 85 },
      { name: 'Python', value: 80 },
      { name: 'Django', value: 80 },
    ],
  },
  {
    title: 'Databases',
    icon: 'bi-database',
    technologies: [
      { name: 'MongoDB', value: 85 },
      { name: 'MySQL', value: 85 },
      { name: 'MongoDB Compass', value: 80 },
    ],
  },
  {
    title: 'Cloud & AI',
    icon: 'bi-cloud',
    technologies: [
      { name: 'Cloud Fundamentals', value: 75 },
      { name: 'Generative AI', value: 80 },
      { name: 'AI-Assisted Development', value: 80 },
    ],
  },
  {
    title: 'Development Workflow',
    icon: 'bi-git',
    technologies: [
      { name: 'Git', value: 85 },
      { name: 'GitHub', value: 90 },
      { name: 'VS Code', value: 90 },
      { name: 'npm', value: 85 },
      { name: 'Vite', value: 80 },
    ],
  },
  {
    title: 'API Development & Testing',
    icon: 'bi-braces',
    technologies: [
      { name: 'REST APIs', value: 85 },
      { name: 'JSON', value: 90 },
      { name: 'CRUD', value: 85 },
      { name: 'API Testing', value: 80 },
    ],
  },
]


// ==================================================
// 3. SKILLS PAGE COMPONENT
// Displays the banner, education, skills, and contact.
// ==================================================

function Skills() {
  return (
    <div className="skills-page">
      {/* Banner: its background image is set in App.css. */}
      <section
        className="skills-banner"
        aria-labelledby="skills-page-title"
      >
        <div className="container text-center">
          <h1 id="skills-page-title">
            Let’s turn skills into solutions.
          </h1>

          {/* Open the resume section on the Services page. */}
          <Link
            className="skills-resume-button"
            to="/services#resumes"
          >
            <i
              className="bi bi-file-earmark-person"
              aria-hidden="true"
            ></i>
            View My Resumes
          </Link>
        </div>
      </section>

      {/* Education: create one card for each school. */}
      <section
        className="skills-education"
        aria-labelledby="education-title"
      >
        <div className="container">
          <h2 id="education-title">
            Academic Institutions Attended
          </h2>

          <div className="row g-4">
            {education.map((school) => (
              <div
                className="col-12 col-md-4"
                key={school.title}
              >
                <article className="card h-100">
                  <div className="card-body p-4">
                    <h3 className="h5 fw-bold">
                      {school.title}
                    </h3>

                    <p className="skill-description">
                      {school.description}
                    </p>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Technical skills: six groups with individual bars. */}
      <section
        className="skills-details"
        aria-labelledby="technical-skills-title"
      >
        <div className="container">
          <div className="skills-section-heading">
            <span className="skills-eyebrow">MY TOOLKIT</span>

            <h2 id="technical-skills-title">
              Technical Skills
            </h2>

            <p>Technologies I use and explore.</p>

            <p className="skills-assessment-note">
              Percentages reflect my self-assessed confidence.
            </p>
          </div>

          <div className="row g-4">
            {skillGroups.map((group) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={group.title}
              >
                <article className="skill-meter-card">
                  {/* Group icon and title. */}
                  <div className="skill-meter-header">
                    <span className="skill-meter-icon">
                      <i
                        className={`bi ${group.icon}`}
                        aria-hidden="true"
                      ></i>
                    </span>

                    <h3>{group.title}</h3>
                  </div>

                  {/* Create a progress bar for each technology. */}
                  <ul
                    className="skill-meter-list"
                    aria-label={`${group.title} skills`}
                  >
                    {group.technologies.map((technology) => (
                      <li key={technology.name}>
                        {/* Display the name and percentage. */}
                        <div className="skill-meter-label">
                          <span>{technology.name}</span>
                          <span>{technology.value}%</span>
                        </div>

                        {/* ARIA attributes make the value
                            available to screen readers. */}
                        <div
                          className="skill-meter-track"
                          role="progressbar"
                          aria-label={`${technology.name} confidence`}
                          aria-valuenow={technology.value}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          {/* React sets the bar width
                              using the technology's value. */}
                          <div
                            className="skill-meter-fill"
                            style={{
                              width: `${technology.value}%`,
                            }}
                          ></div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Shared contact section. */}
      <HomeContact />
    </div>
  )
}


// Allow App.jsx to import this component.
export default Skills