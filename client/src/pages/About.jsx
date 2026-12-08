import { Link } from 'react-router-dom'
import HomeContact from '../HomeContact.jsx'
import aboutData from '../data/aboutData.js'

function About() {
    // Read each section from our content file.
    const {
        banner,
        story,
        schools,
        professors,
        experiences,
    } = aboutData

    return (
        <div className="about-page">
            {/* 1. Banner */}
            <section
                className="about-banner"
                aria-labelledby="about-page-title"
            >
                <div className="container">
                    <h1 id="about-page-title">{banner.title}</h1>

                    <Link
                        className="about-banner-button"
                        to={banner.buttonLink}
                    >
                        <i
                            className="bi bi-file-earmark-person"
                            aria-hidden="true"
                        ></i>
                        {banner.buttonText}
                    </Link>
                </div>
            </section>

            {/* 2. Main content and professor sidebar */}
            <div className="container about-content">
                <div className="about-grid">
                    {/* Your story */}
                    <section
                        className="about-story"
                        aria-labelledby="about-story-title"
                    >
                        <span className="about-eyebrow">MY STORY</span>
                        <h2 id="about-story-title">{story.title}</h2>

                        {story.paragraphs.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                        ))}
                    </section>

                    {/* Professor cards grow automatically as entries are added. */}
                    <aside
                        className="about-professors"
                        aria-labelledby="about-professors-title"
                    >
                        <h2 id="about-professors-title">
                            Academic Instructors
                        </h2>

                        <div className="about-professor-list">
                            {professors.map((professor) => (
                                <article
                                    className="about-professor-card"
                                    key={professor.id}
                                >
                                    {professor.image ? (
                                        <img
                                            src={professor.image}
                                            alt={professor.name}
                                            className="about-professor-photo"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <span className="about-professor-placeholder">
                                            <i
                                                className="bi bi-person"
                                                aria-hidden="true"
                                            ></i>
                                        </span>
                                    )}

                                    <div>
                                        <h3>{professor.name}</h3>
                                        <p>{professor.school}</p>

                                        {professor.profileUrl && (
                                            <a
                                                className="about-text-link"
                                                href={professor.profileUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                View Profile
                                                <i
                                                    className="bi bi-box-arrow-up-right"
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
                    </aside>

                    {/* Education cards with small images or fallback icons. */}
                    <section
                        className="about-education"
                        aria-labelledby="about-education-title"
                    >
                        <span className="about-eyebrow">MY EDUCATION</span>
                        <h2 id="about-education-title">Where I’ve Studied</h2>

                        <div className="about-school-list">
                            {schools.map((school) => (
                                <article
                                    className="about-school-card"
                                    key={school.id}
                                >
                                    {school.image ? (
                                        <img
                                            src={school.image}
                                            alt={school.name}
                                            className="about-school-photo"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <span className="about-school-placeholder">
                                            <i
                                                className="bi bi-mortarboard"
                                                aria-hidden="true"
                                            ></i>
                                        </span>
                                    )}

                                    <div className="about-school-info">
                                        <h3>{school.name}</h3>
                                        <p>{school.program}</p>

                                        {school.detail && <p>{school.detail}</p>}

                                        {school.dateLabel && (
                                            <p className="about-date">
                                                {school.dateLabel}
                                            </p>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>

                    {/* Work experience timeline */}
                    <section
                        className="about-experience"
                        aria-labelledby="about-work-title"
                    >
                        <span className="about-eyebrow">MY EXPERIENCE</span>
                        <h2 id="about-work-title">Where I’ve Worked</h2>

                        <ol className="about-timeline">
                            {experiences.map((experience) => (
                                <li key={experience.id}>
                                    <article className="about-experience-card">
                                        {/* Company logo on the left. */}
                                        <div className="about-company-logo">
                                            {experience.image ? (
                                                <img
                                                    src={experience.image}
                                                    alt=""
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <i className="bi bi-building" aria-hidden="true"></i>
                                            )}
                                        </div>

                                        {/* Company name and position on the right. */}
                                        <div className="about-experience-info">
                                            <h3>{experience.company}</h3>

                                            <p className="about-role">{experience.role}</p>

                                            {experience.dateLabel && (
                                                <p className="about-date">
                                                    {experience.dateLabel}
                                                </p>
                                            )}
                                        </div>
                                    </article>
                                </li>
                            ))}
                        </ol>
                    </section>
                </div>
            </div>

            {/* Shared contact section; Footer stays in App.jsx. */}
            <HomeContact />
        </div>
    )
}

export default About