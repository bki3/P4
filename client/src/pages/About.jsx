import HomeContact from '../HomeContact.jsx'
import aboutData from '../data/aboutData.js'

function About() {
  const { story, professors, experiences } = aboutData

  return (
    <div className="about-page about-redesign">
      {/* Personal introduction */}
      <section
        className="about-story-banner"
        aria-labelledby="about-story-title"
      >
        <div className="container">
          <span className="about-redesign-eyebrow">
            My Story
          </span>

          <h1 id="about-story-title">{story.title}</h1>

          <div className="about-story-copy">
            {story.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      {/* Mentors and experience */}
      <div className="container about-overview-grid">
        <section
          className="about-mentors"
          aria-labelledby="about-mentors-title"
        >
          <span className="about-redesign-eyebrow">
            My Mentors
          </span>

          <h2 id="about-mentors-title">
            Mentors Who Shaped My Skills
          </h2>

          <div className="about-mentor-list">
            {professors.map((professor) => (
              <article
                className="about-mentor-card"
                key={professor.id}
              >
                {professor.image ? (
                  <img
                    src={professor.image}
                    alt={professor.name}
                    loading="lazy"
                  />
                ) : (
                  <span
                    className="about-mentor-placeholder"
                    aria-hidden="true"
                  >
                    <i className="bi bi-person"></i>
                  </span>
                )}

                <div>
                  <h3>{professor.name}</h3>
                  <p>Instructor, {professor.school}</p>

                  {professor.profileUrl && (
                    <a
                      href={professor.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Profile
                      <i
                        className="bi bi-arrow-up-right"
                        aria-hidden="true"
                      ></i>

                      <span className="visually-hidden">
                        {' '}(opens in a new tab)
                      </span>
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          className="about-work"
          aria-labelledby="about-work-title"
        >
          <span className="about-redesign-eyebrow">
            My Experience
          </span>

          <h2 id="about-work-title">Where I’ve Worked</h2>

          <ul className="about-work-list">
            {experiences.map((experience) => (
              <li key={experience.id}>
                <article className="about-work-card">
                  <div className="about-work-logo">
                    {experience.image ? (
                      <img
                        src={experience.image}
                        alt=""
                        loading="lazy"
                      />
                    ) : (
                      <i
                        className="bi bi-building"
                        aria-hidden="true"
                      ></i>
                    )}
                  </div>

                  <div>
                    <h3>{experience.company}</h3>
                    <p>{experience.role}</p>

                    {experience.dateLabel && (
                      <p>{experience.dateLabel}</p>
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <HomeContact />
    </div>
  )
}

export default About