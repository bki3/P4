import { Link } from 'react-router-dom'
import HomeSkills from '../HomeSkills.jsx'
import HomeAbout from '../HomeAbout.jsx'
import HomeContact from '../HomeContact.jsx'

function Home() {
  return (
    <>
      <section className="hero-section d-flex align-items-center">
        <video
          className="hero-bg-video"
          autoPlay
          muted
          loop
          playsInline
          poster="/image/banner.jpg"
          aria-hidden="true"
        >
          <source src="/video/Home_Banner.webm" type="video/webm" />
        </video>

        <div className="hero-overlay"></div>

        <div className="container text-center">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <h1 className="display-4 mb-4 fw-bold text-white">
                I build clean, creative, functional websites.
              </h1>

              <div className="hero-actions">
                <Link className="btn btn-primary btn-lg" to="/projects">
                  View My Projects
                </Link>

                <Link className="btn btn-outline-light btn-lg" to="/contact">
                  Contact Me
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <HomeAbout />
      <HomeSkills />
      <HomeContact variant="banner" />
    </>
  )
}

export default Home