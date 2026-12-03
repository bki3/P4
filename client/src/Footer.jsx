import { Link } from 'react-router-dom'

function Footer() {
    return (
        <footer className="portfolio-footer">
            <div className="container">
                <Link className="footer-brand" to="/">
                    BI DEV
                </Link>

                <div className="footer-socials">
                    <a
                        href="https://github.com/bki3"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Bi Dev on GitHub (opens in a new tab)"
                    >
                        <i className="bi bi-github" aria-hidden="true"></i>
                    </a>

                    <Link to="/contact" aria-label="Contact Bi Dev">
                        <i className="bi bi-envelope" aria-hidden="true"></i>
                    </Link>
                    <a
                        href="https://www.linkedin.com/in/bi-irie/"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Bi Irie on LinkedIn (opens in a new tab)"
                    >
                        <i className="bi bi-linkedin" aria-hidden="true"></i>
                    </a>

                    <a
                        href="https://x.com/bki_dev"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Bi Dev on X (opens in a new tab)"
                    >
                        <i className="bi bi-twitter-x" aria-hidden="true"></i>
                    </a>
        </div>

        <p className="footer-copyright">
          © {new Date().getFullYear()} Bi Dev. All rights reserved.
        </p>
      </div>
    </footer>
  )
}

export default Footer