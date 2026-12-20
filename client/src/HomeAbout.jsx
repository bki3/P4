import { Link } from 'react-router-dom'

const highlights = [
  {
    title: 'Academic Foundation',
    icon: 'bi-mortarboard',
    description:
      'Earned a bachelor’s in Bioanthropology at Université Félix Houphouët-Boigny.',
  },
  {
    title: 'Tech Awakening',
    icon: 'bi-code-slash',
    description:
      'Developed my coding skills at Essex County College, earning an A.S. in Computer Information Systems.',
  },
  {
    title: 'Current Studies',
    icon: 'bi-book',
    description:
      'Studying Information Systems at NJIT with an Information Technology minor.',
  },
  {
    title: 'My Strengths',
    icon: 'bi-lightbulb',
    description:
      'Combining research, logic, and creativity to build practical digital solutions.',
  },
]

function HomeAbout() {
  return (
    <section
      id="about-freelancer"
      className="home-intro"
      aria-labelledby="home-about-title"
    >
      <div className="container home-intro-layout">
        <div className="home-intro-content">
          <span className="home-intro-eyebrow">About Me</span>

          <h2 id="home-about-title">Hi! I’m Bi!</h2>

          <p className="home-intro-description">
            I’m passionate about bridging human understanding and
            technology to build meaningful digital solutions.
          </p>

          <div className="home-highlight-grid">
            {highlights.map((item) => (
              <article
                className="home-highlight-card"
                key={item.title}
              >
                <h3>
                  <i
                    className={`bi ${item.icon}`}
                    aria-hidden="true"
                  ></i>
                  {item.title}
                </h3>

                <p>{item.description}</p>
              </article>
            ))}
          </div>

          <div className="home-intro-actions">
            <Link className="home-intro-primary" to="/about">
              <i className="bi bi-person" aria-hidden="true"></i>
              More About Me
            </Link>

            <Link
              className="home-intro-secondary"
              to="/services#resumes"
            >
              <i
                className="bi bi-file-earmark-person"
                aria-hidden="true"
              ></i>
              View My Resumes
            </Link>
          </div>
        </div>

        <div className="home-intro-portrait">
          <img
            src="/image/freelancer-image_New_3.webp"
            alt="Illustrated portrait of Bi Irie in a blue suit"
            loading="lazy"
          />
        </div>
      </div>
    </section>
  )
}

export default HomeAbout