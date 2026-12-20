import { Link } from 'react-router-dom'

function HomeContact({ variant = 'default' }) {
  const className =
    variant === 'banner'
      ? 'home-contact home-contact-banner'
      : 'home-contact'

  return (
    <section
      className={className}
      aria-labelledby="home-contact-title"
    >
      <div className="container">
        <div className="home-contact-card">
          <div>
            <h2 id="home-contact-title">
              Let’s build something together.
            </h2>

            <p>
              Have a project in mind? I’d love to hear about it.
            </p>
          </div>

          <Link className="home-contact-button" to="/contact">
            Let’s Talk
            <i
              className="bi bi-arrow-up-right"
              aria-hidden="true"
            ></i>
          </Link>
        </div>
      </div>
    </section>
  )
}

export default HomeContact