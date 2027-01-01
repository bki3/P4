import { useEffect, useState } from 'react'

import HomeContact from '../HomeContact.jsx'
import './About.css'

// ==================================================
// 1. VALIDATE PUBLIC CONTENT
// ==================================================

function validStory(story) {
  return Boolean(
    story &&
    typeof story.title === 'string' &&
    story.title.trim().length > 0 &&
    story.title.length <= 120 &&
    Array.isArray(story.paragraphs) &&
    story.paragraphs.length >= 1 &&
    story.paragraphs.length <= 10 &&
    story.paragraphs.every(
      (paragraph) =>
        typeof paragraph === 'string' &&
        paragraph.trim().length > 0 &&
        paragraph.length <= 2000,
    ),
  )
}

function hasControlCharacters(value) {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0)

    return code <= 31 || code === 127
  })
}

function validImage(image) {
  if (
    typeof image !== 'string' ||
    image.length > 500 ||
    hasControlCharacters(image)
  ) {
    return false
  }

  return (
    image === '' ||
    /^\/api\/media\/[a-f0-9]{64}\.webp$/.test(image) ||
    /^\/image\/[^/\\?#%]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(
      image,
    )
  )
}

function validProfile(link) {
  if (
    typeof link !== 'string' ||
    link.length > 1000 ||
    hasControlCharacters(link)
  ) {
    return false
  }

  if (link === '') return true

  if (
    !/^https:\/\//i.test(link) ||
    /[\s\\]/.test(link)
  ) {
    return false
  }

  try {
    const url = new URL(link)

    return (
      url.protocol === 'https:' &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    )
  } catch {
    return false
  }
}

function validMentors(mentors) {
  if (!Array.isArray(mentors) || mentors.length > 30) {
    return false
  }

  const ids = new Set()

  return mentors.every((mentor) => {
    if (
      !mentor ||
      typeof mentor.id !== 'string' ||
      !/^[a-z0-9][a-z0-9-]{0,63}$/.test(mentor.id) ||
      ids.has(mentor.id)
    ) {
      return false
    }

    ids.add(mentor.id)

    const requiredFields = [
      ['name', 100],
      ['role', 80],
      ['school', 120],
    ]

    return (
      requiredFields.every(
        ([field, limit]) =>
          typeof mentor[field] === 'string' &&
          mentor[field].trim().length > 0 &&
          mentor[field].length <= limit,
      ) &&
      validImage(mentor.image) &&
      validProfile(mentor.profileUrl)
    )
  })
}

function validExperiences(experiences) {
  if (
    !Array.isArray(experiences) ||
    experiences.length > 30
  ) {
    return false
  }

  const ids = new Set()

  return experiences.every((experience) => {
    if (
      !experience ||
      typeof experience.id !== 'string' ||
      !/^[a-z0-9][a-z0-9-]{0,63}$/.test(experience.id) ||
      ids.has(experience.id)
    ) {
      return false
    }

    ids.add(experience.id)

    const requiredFields = [
      ['company', 150],
      ['role', 120],
    ]

    return (
      requiredFields.every(
        ([field, limit]) =>
          typeof experience[field] === 'string' &&
          experience[field].trim().length > 0 &&
          experience[field].length <= limit,
      ) &&
      typeof experience.dateLabel === 'string' &&
      experience.dateLabel.length <= 100 &&
      typeof experience.description === 'string' &&
      experience.description.length <= 1000 &&
      validImage(experience.image)
    )
  })
}

// ==================================================
// 2. LOAD EACH SECTION INDEPENDENTLY
// ==================================================

function usePublicContent(endpoint, field, validate) {
  const [state, setState] = useState({
    status: 'loading',
    data: null,
  })

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function load() {
      try {
        const response = await fetch(endpoint, {
          cache: 'no-store',
          signal: controller.signal,
        })

        const result = await response.json().catch(() => null)

        if (!active) return

        if (!response.ok || !validate(result?.[field])) {
          throw new Error('Unable to load public content.')
        }

        setState({
          status: 'ready',
          data: result[field],
        })
      } catch {
        if (active) {
          setState({
            status: 'error',
            data: null,
          })
        }
      }
    }

    load()

    return () => {
      active = false
      controller.abort()
    }
  }, [endpoint, field, validate, attempt])

  function retry() {
    setState({
      status: 'loading',
      data: null,
    })

    setAttempt((value) => value + 1)
  }

  return { ...state, retry }
}

// ==================================================
// 3. MENTOR CARD
// ==================================================

function MentorCard({ mentor }) {
  const [failedImage, setFailedImage] = useState(null)

  const showImage =
    mentor.image && failedImage !== mentor.image

  return (
    <article className="about-mentor-card">
      {showImage ? (
        <img
          src={mentor.image}
          alt={mentor.name}
          loading="lazy"
          decoding="async"
          onError={() => setFailedImage(mentor.image)}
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
        <h3>{mentor.name}</h3>

        <p>
          {mentor.role}, {mentor.school}
        </p>

        {mentor.profileUrl && (
          <a
            href={mentor.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            View Profile{' '}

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
  )
}

// ==================================================
// 4. WORK EXPERIENCE CARD
// ==================================================

function ExperienceCard({ experience }) {
  const [failedImage, setFailedImage] = useState(null)

  const showImage =
    experience.image &&
    failedImage !== experience.image

  return (
    <article className="about-work-card">
      <div className="about-work-logo">
        {showImage ? (
          <img
            src={experience.image}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() =>
              setFailedImage(experience.image)
            }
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
  )
}

// ==================================================
// 5. PUBLIC ABOUT PAGE
// ==================================================

function About() {
  const story = usePublicContent(
    '/api/about',
    'story',
    validStory,
  )

  const mentors = usePublicContent(
    '/api/mentors',
    'mentors',
    validMentors,
  )

  const experiences = usePublicContent(
    '/api/experiences',
    'experiences',
    validExperiences,
  )

  return (
    <div className="about-page about-redesign">
      <section
        className="about-story-banner"
        aria-labelledby="about-story-title"
      >
        <div className="container">
          <span className="about-redesign-eyebrow">
            My Story
          </span>

          <h1 id="about-story-title">
            {story.status === 'ready'
              ? story.data.title
              : 'My Story'}
          </h1>

          {story.status === 'loading' && (
            <p role="status">Loading my story…</p>
          )}

          {story.status === 'error' && (
            <div role="alert">
              <p>
                My story could not be loaded.
                Please try again.
              </p>

              <button
                className="btn project-article-button"
                type="button"
                onClick={story.retry}
              >
                Try again
              </button>
            </div>
          )}

          {story.status === 'ready' && (
            <div className="about-story-copy">
              {story.data.paragraphs.map(
                (paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ),
              )}
            </div>
          )}
        </div>
      </section>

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

          {mentors.status === 'loading' && (
            <p role="status">Loading mentors…</p>
          )}

          {mentors.status === 'error' && (
            <div role="alert">
              <p>
                The mentor list could not be loaded.
                Please try again.
              </p>

              <button
                className="btn project-article-button"
                type="button"
                onClick={mentors.retry}
              >
                Try again
              </button>
            </div>
          )}

          {mentors.status === 'ready' && (
            mentors.data.length > 0 ? (
              <div className="about-mentor-list">
                {mentors.data.map((mentor) => (
                  <MentorCard
                    key={mentor.id}
                    mentor={mentor}
                  />
                ))}
              </div>
            ) : (
              <p>Mentor information will be added soon.</p>
            )
          )}
        </section>

        <section
          className="about-work"
          aria-labelledby="about-work-title"
        >
          <span className="about-redesign-eyebrow">
            My Experience
          </span>

          <h2 id="about-work-title">
            Where I’ve Worked
          </h2>

          {experiences.status === 'loading' && (
            <p role="status">Loading work experience…</p>
          )}

          {experiences.status === 'error' && (
            <div role="alert">
              <p>
                Work experience could not be loaded.
                Please try again.
              </p>

              <button
                className="btn project-article-button"
                type="button"
                onClick={experiences.retry}
              >
                Try again
              </button>
            </div>
          )}

          {experiences.status === 'ready' && (
            experiences.data.length > 0 ? (
              <ul className="about-work-list">
                {experiences.data.map((experience) => (
                  <li key={experience.id}>
                    <ExperienceCard
                      experience={experience}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                Work experience information will be
                added soon.
              </p>
            )
          )}
        </section>
      </div>

      <HomeContact />
    </div>
  )
}

export default About