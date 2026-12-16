import PageBanner from '../PageBanner.jsx'
import HomeContact from '../HomeContact.jsx'

// ==================================================
// 1. EDUCATION
// Listed from current studies to earlier qualifications.
// ==================================================

const education = [
  {
    school: 'New Jersey Institute of Technology',
    major: 'Information Systems',
    minor: 'Information Technology',
    dateLabel: 'Exp. graduation',
    date: 'April 2027',
    description:
      'Studying Information Systems with an IT minor.',
  },
  {
    school: 'Essex County College',
    major: 'Information Systems',
    qualification: 'Associate of Science',
    dateLabel: 'Graduated',
    date: 'May 2023',
    description:
      'Built a foundation in computing and information systems.',
  },
  {
    school: 'Université Félix Houphouët-Boigny',
    major: 'Bioanthropology',
    qualification: 'Bachelor’s degree',
    dateLabel: 'Graduated',
    date: 'Dec 2014',
    description:
      'Studied human behavior and the environment.',
  },
]

// ==================================================
// 2. TECHNICAL SKILLS
// Values control the visible bars and accessible values.
// Card numbers are generated from the group order.
// ==================================================

const skillGroups = [
  {
    title: 'Frontend Development',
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
    technologies: [
      { name: 'MongoDB', value: 85 },
      { name: 'MySQL', value: 85 },
      { name: 'MongoDB Compass', value: 80 },
    ],
  },
  {
    title: 'Cloud & AI',
    technologies: [
      { name: 'Cloud Fundamentals', value: 75 },
      { name: 'Generative AI', value: 80 },
      { name: 'AI-Assisted Development', value: 80 },
    ],
  },
  {
    title: 'Development Workflow',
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
    technologies: [
      { name: 'REST APIs', value: 85 },
      { name: 'JSON', value: 90 },
      { name: 'CRUD', value: 85 },
      { name: 'API Testing', value: 80 },
    ],
  },
]

// ==================================================
// 3. SKILLS PAGE
// Banner → Education → Technical Skills → Contact.
// ==================================================

function Skills() {
  return (
    <div className="skills-page">
      <PageBanner
        title="Let’s turn skills into solutions."
        image="/image/Skill_banner.jpg"
        buttonText="View My Resumes"
        buttonLink="/services#resumes"
      />

      {/* Education cards */}
      <section
        className="skills-education"
        aria-labelledby="education-title"
      >
        <div className="container">
          <h2 id="education-title">Education</h2>

          <div className="education-feature-list">
            {education.map((school, index) => (
              <article
                className="education-feature-card"
                key={school.school}
                aria-labelledby={`education-school-${index}`}
              >
                <header className="education-feature-header">
                  <span className="education-feature-eyebrow">
                    School
                  </span>

                  <h3 id={`education-school-${index}`}>
                    {school.school}
                  </h3>
                </header>

                <div className="education-feature-body">
                  <div className="education-feature-details">
                    <div>
                      <p className="education-feature-label">
                        Field of study
                      </p>

                      <dl className="education-feature-fields">
                        <div>
                          <dt>Major</dt>
                          <dd>{school.major}</dd>
                        </div>

                        {school.minor && (
                          <div>
                            <dt>Minor</dt>
                            <dd>{school.minor}</dd>
                          </div>
                        )}

                        {school.qualification && (
                          <div>
                            <dt>Degree</dt>
                            <dd>{school.qualification}</dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="education-feature-graduation">
                      <p className="education-feature-label">
                        {school.dateLabel}
                      </p>

                      <p className="education-feature-date">
                        {school.date}
                      </p>
                    </div>
                  </div>

                  <p className="education-feature-description">
                    {school.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Technical skills with numbered navy headers */}
      <section
        className="skills-details"
        aria-labelledby="technical-skills-title"
      >
        <div className="container">
          <div className="toolkit-introduction">
            <div className="toolkit-heading">
              <span className="toolkit-eyebrow">
                My toolkit
              </span>

              <h2 id="technical-skills-title">
                Technical Skills
              </h2>

              <p>Technologies I use and explore.</p>
            </div>

            <p
              id="skills-assessment-note"
              className="toolkit-assessment"
            >
              Percentages reflect my self-assessed confidence.
            </p>
          </div>

          <div className="toolkit-grid">
            {skillGroups.map((group, index) => (
              <article
                className="toolkit-card"
                key={group.title}
                aria-labelledby={`toolkit-group-${index}`}
              >
                <header className="toolkit-card-header">
                  <span
                    className="toolkit-number"
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <h3 id={`toolkit-group-${index}`}>
                    {group.title}
                  </h3>
                </header>

                <ul
                  className="toolkit-list"
                  aria-label={`${group.title} skills`}
                >
                  {group.technologies.map((technology) => (
                    <li key={technology.name}>
                      <div className="toolkit-skill-label">
                        <span>{technology.name}</span>

                        <span className="toolkit-percentage">
                          {technology.value}%
                        </span>
                      </div>

                      <div
                        className="toolkit-track"
                        role="progressbar"
                        aria-label={`${technology.name} confidence`}
                        aria-describedby="skills-assessment-note"
                        aria-valuenow={technology.value}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="toolkit-fill"
                          style={{
                            width: `${technology.value}%`,
                          }}
                        ></div>
                      </div>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <HomeContact />
    </div>
  )
}

export default Skills