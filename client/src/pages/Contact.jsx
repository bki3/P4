import PageBanner from '../PageBanner.jsx'

// Public contact address.
// Change this if you prefer a different email.
const contactEmail = 'bki@njit.edu'

// Social links displayed beside the form.
const socialLinks = [
  {
    title: 'GitHub',
    icon: 'bi-github',
    url: 'https://github.com/bki3',
  },
  {
    title: 'LinkedIn',
    icon: 'bi-linkedin',
    url: 'https://www.linkedin.com/in/bi-irie/',
  },
  {
    title: 'X',
    icon: 'bi-twitter-x',
    url: 'https://x.com/bki_dev',
  },
]

function Contact() {
  // Prepare an email using the visitor's form entries.
  // This opens their email application; it does not send
  // or store a message through the website.
  function handleSubmit(event) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)

    const name = String(formData.get('name') ?? '').trim()
    const email = String(formData.get('email') ?? '').trim()
    const subject = String(formData.get('subject') ?? '').trim()
    const message = String(formData.get('message') ?? '').trim()

    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      '',
      message,
    ].join('\n')

    window.location.href =
      `mailto:${contactEmail}` +
      `?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`
  }

  return (
    <div className="contact-page">
      {/* Shared banner; Contact needs no banner button. */}
      <PageBanner
        title="Let’s start a conversation."
        image="/image/contact_banner.jpg"
      />

      <section
        className="contact-section"
        aria-labelledby="contact-title"
      >
        <div className="container">
          <div className="contact-grid">
            {/* Contact information and social profiles. */}
            <div className="contact-information">
              <span className="contact-eyebrow">
                GET IN TOUCH
              </span>

              <h2 id="contact-title">
                Have something in mind?
              </h2>

              <p className="contact-introduction">
                Whether you have a project, a job opportunity,
                or a question, I’d be happy to hear from you.
              </p>

              <a
                className="contact-email-card"
                href={`mailto:${contactEmail}`}
              >
                <span className="contact-email-icon">
                  <i
                    className="bi bi-envelope"
                    aria-hidden="true"
                  ></i>
                </span>

                <span className="contact-email-details">
                  <span className="contact-email-label">
                    Email me
                  </span>

                  <span>{contactEmail}</span>
                </span>

                <i
                  className="bi bi-arrow-up-right"
                  aria-hidden="true"
                ></i>
              </a>

              <h3 className="contact-social-title">
                Find me online
              </h3>

              <ul className="contact-social-links">
                {socialLinks.map((social) => (
                  <li key={social.title}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i
                        className={`bi ${social.icon}`}
                        aria-hidden="true"
                      ></i>
                      {social.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Message form with visible labels. */}
            <div className="contact-form-card">
              <h2 id="contact-form-title">
                Write your message
              </h2>

              <p id="contact-form-note" className="contact-form-note">
                All fields are required. This form opens your
                email app, where you can review and send your message.
              </p>

              <form
                className="contact-form"
                onSubmit={handleSubmit}
                aria-labelledby="contact-form-title"
                aria-describedby="contact-form-note"
              >
                <div className="contact-form-row">
                  <div className="contact-field">
                    <label htmlFor="contact-name">
                      Your name
                    </label>

                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="contact-field">
                    <label htmlFor="contact-email">
                      Your email
                    </label>

                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      maxLength={254}
                      required
                    />
                  </div>
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-subject">
                    Subject
                  </label>

                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    maxLength={150}
                    required
                  />
                </div>

                <div className="contact-field">
                  <label htmlFor="contact-message">
                    Message
                  </label>

                  <textarea
                    id="contact-message"
                    name="message"
                    rows={6}
                    maxLength={3000}
                    required
                  ></textarea>
                </div>

                <button
                  className="contact-submit-button"
                  type="submit"
                >
                  Open Email App
                  <i
                    className="bi bi-arrow-up-right"
                    aria-hidden="true"
                  ></i>
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Contact