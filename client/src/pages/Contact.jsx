import { useRef, useState } from 'react'
import PageBanner from '../PageBanner.jsx'

// ==================================================
// 1. PUBLIC SOCIAL LINKS
// ==================================================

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
  {
    title: 'Text me',
    icon: 'bi-whatsapp',
    url: 'https://wa.me/18629264983',
  },
]

const fieldLimits = {
  name: 100,
  email: 254,
  subject: 150,
  message: 3000,
}

// Keep the bot field outside the visible page layout.
const honeypotStyle = {
  position: 'absolute',
  left: '-10000px',
  top: 'auto',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  pointerEvents: 'none',
}

// ==================================================
// 2. CONTACT PAGE
// ==================================================

function Contact() {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [contactEmail, setContactEmail] = useState(null)

  const submittingRef = useRef(false)

  // ==================================================
  // 3. SEND THE FORM
  // ==================================================

  async function handleSubmit(event) {
    event.preventDefault()

    if (submittingRef.current) return

    const form = event.currentTarget
    const formData = new FormData(form)

    const submission = {
      name: String(formData.get('name') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      subject: String(formData.get('subject') ?? '').trim(),
      message: String(formData.get('message') ?? '').trim(),
    }

    const invalidField = Object.entries(fieldLimits).some(
      ([field, maximum]) =>
        !submission[field] ||
        submission[field].length > maximum,
    )

    if (invalidField) {
      setFeedback({
        type: 'error',
        message:
          'Please complete all fields within their length limits.',
      })
      return
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        submission.email,
      )
    ) {
      setFeedback({
        type: 'error',
        message: 'Please enter a valid email address.',
      })
      return
    }

    // The server checks this field independently.
    submission.website = String(
      formData.get('website') ?? '',
    )

    submittingRef.current = true
    setIsSubmitting(true)
    setFeedback(null)

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submission),
      })

      const result = await response.json().catch(() => null)

      if (response.status === 429) {
        const retryAfter = Number(
          response.headers.get('Retry-After'),
        )

        const minutes =
          Number.isFinite(retryAfter) &&
          retryAfter > 0 &&
          retryAfter <= 86400
            ? Math.max(1, Math.ceil(retryAfter / 60))
            : 15

        setFeedback({
          type: 'error',
          message:
            `Too many contact attempts. Please wait about ${
              minutes
            } ${minutes === 1 ? 'minute' : 'minutes'} before trying again. Your message is still in the form.`,
        })
        return
      }

      if (
        response.status !== 201 ||
        result?.accepted !== true
      ) {
        setFeedback({
          type: 'error',
          message:
            typeof result?.message === 'string'
              ? result.message
              : 'Your message could not be saved. Please try again.',
        })
        return
      }

      if (
        typeof result.contactEmail === 'string' &&
        result.contactEmail.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
          result.contactEmail,
        )
      ) {
        setContactEmail(result.contactEmail)
      }

      setFeedback({
        type: 'success',
        message: 'Thank you! Your message has been received.',
      })

      // Clear the form only after confirmed success.
      form.reset()
    } catch {
      setFeedback({
        type: 'error',
        message:
          'Unable to confirm delivery. Please check your connection before trying again. Your message is still in the form.',
      })
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <div className="contact-page">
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

              <div aria-live="polite" aria-atomic="true">
                {contactEmail ? (
                  <a
                    className="contact-email-card contact-email-revealed"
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
                  </a>
                ) : (
                  <p className="contact-email-hint">
                    Send a message using the form. My email
                    address will appear here once your
                    message is received.
                  </p>
                )}
              </div>

              <h3 className="contact-social-title">
                Find me online
              </h3>

              <ul className="contact-social-links">
                {socialLinks.map((social) => (
                  <li key={social.title}>
                    <a
                      href={social.url}
                      aria-label={`${social.title} (opens in a new tab)`}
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

            <div className="contact-form-card">
              <h2 id="contact-form-title">
                Write your message
              </h2>

              <p
                id="contact-form-note"
                className="contact-form-note"
              >
                All visible fields are required. Your details
                will be used to review and respond to your
                message.
              </p>

              <form
                className="contact-form"
                onSubmit={handleSubmit}
                aria-labelledby="contact-form-title"
                aria-describedby="contact-form-note"
                aria-busy={isSubmitting}
              >
                {/* Hidden from visitors and keyboard navigation. */}
                <div
                  style={honeypotStyle}
                  aria-hidden="true"
                >
                  <label htmlFor="contact-website">
                    Leave this field empty
                  </label>

                  <input
                    id="contact-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    maxLength={200}
                    readOnly={isSubmitting}
                  />
                </div>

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
                      readOnly={isSubmitting}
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
                      readOnly={isSubmitting}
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
                    readOnly={isSubmitting}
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
                    readOnly={isSubmitting}
                    required
                  ></textarea>
                </div>

                <button
                  className="contact-submit-button"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Sending…' : 'Send Message'}

                  <i
                    className="bi bi-arrow-up-right"
                    aria-hidden="true"
                  ></i>
                </button>
              </form>

              <div
                aria-live="polite"
                aria-atomic="true"
              >
                {feedback && (
                  <p
                    className={`mt-3 mb-0 ${
                      feedback.type === 'success'
                        ? 'text-success'
                        : 'text-danger'
                    }`}
                  >
                    {feedback.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Contact