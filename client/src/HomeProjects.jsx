import { Link } from 'react-router-dom'

function HomeProjects() {
  return (
    <section className="py-5" aria-labelledby="home-projects-title">
      <div className="container">
        <h2 id="home-projects-title" className="text-center fw-bold mb-4">
          Featured Projects
        </h2>

        <div className="row justify-content-center">
          <div className="col-12 col-md-8 col-lg-6">
            <article className="card h-100">
              <div className="card-body p-4">
                <span className="badge bg-light text-dark mb-3">
                  In Development
                </span>

                <h3 className="h4 fw-bold">Portfolio Website</h3>

                <p className="card-text mb-3">
                  I’m rebuilding my original HTML, CSS, and JavaScript
                  portfolio with React, creating reusable components
                  and navigation between pages.
                </p>

                <ul
                  className="list-unstyled d-flex flex-wrap gap-2 mb-4"
                  aria-label="Technologies used"
                >
                  <li className="badge bg-light text-dark">React</li>
                  <li className="badge bg-light text-dark">Bootstrap</li>
                  <li className="badge bg-light text-dark">CSS</li>
                </ul>

                <a
                  href="https://github.com/bki3/P4/tree/mern-rewrite"
                  className="btn btn-primary"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <i className="bi bi-github me-2" aria-hidden="true"></i>
                  View Code
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </div>
            </article>
          </div>
        </div>

        <div className="text-center mt-4">
          <Link className="btn btn-outline-dark" to="/projects">
            View All Projects
          </Link>
        </div>
      </div>
    </section>
  )
}

export default HomeProjects