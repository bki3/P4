import { Link } from 'react-router-dom'

// Shared banner for the website's inner pages.
// Each page supplies its own title, image, and optional button.
function PageBanner({
  title,
  image,
  buttonText,
  buttonLink,
}) {
  return (
    <section
      className="page-banner"
      style={{
        backgroundImage: `
          linear-gradient(
            rgba(6, 32, 43, 0.55),
            rgba(6, 32, 43, 0.85)
          ),
          url("${image}")
        `,
      }}
    >
      <div className="container">
        <h1>{title}</h1>

        {/* Display the button only when both values are supplied. */}
        {buttonText && buttonLink && (
          <Link className="page-banner-button" to={buttonLink}>
            {buttonText}
            <i className="bi bi-arrow-right" aria-hidden="true"></i>
          </Link>
        )}
      </div>
    </section>
  )
}

export default PageBanner