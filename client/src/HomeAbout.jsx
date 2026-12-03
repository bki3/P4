import { Link } from 'react-router-dom'

const highlights = [
    {
        title: 'Academic Foundation',
        icon: 'bi-mortarboard',
        description:
            'Studied Bioanthropology at Abidjan University, exploring human behavior deeply.',
    },
    {
        title: 'Tech Awakening',
        icon: 'bi-code-slash',
        description:
            'Discovered my passion for coding at Essex County College, earning an associate degree in Computer Information Systems.',
    },
    {
        title: 'Current Studies',
        icon: 'bi-book',
        description:
            'Continuing my studies at NJIT while developing my skills in information systems and technology.',
    },
    {
        title: 'My Strengths',
        icon: 'bi-lightbulb',
        description:
            'Blending research, logic, and creativity to solve technology-centered problems.',
    },
]

function HomeAbout() {
    return (
        <section id="about-freelancer" aria-labelledby="home-about-title">
            <div className="container">
                <div className="row align-items-center">
                    <div className="company-info col-12 col-lg-6">
                        <h2 id="home-about-title" className="about-company-title">
                            Hi! I’m Bi!
                        </h2>

                        <p>
                            I’m passionate about bridging human understanding and
                            technology to build meaningful digital solutions.
                        </p>

                        <div className="row g-4 mt-3">
                            {highlights.map((item) => (
                                <div className="col-12 col-sm-6" key={item.title}>
                                    <h3 className="home-about-heading">
                                        <i
                                            className={`bi ${item.icon} home-about-icon`}
                                            aria-hidden="true"
                                        ></i>
                                        <span>{item.title}</span>
                                    </h3>

                                    <p>{item.description}</p>
                                </div>
                            ))}
                        </div>

                        <div className="about-actions">
                            <Link className="about-button about-button-primary" to="/about">
                                <i className="bi bi-person" aria-hidden="true"></i>
                                <span>More About Me</span>
                            </Link>

                            <Link
                                className="about-button about-button-outline"
                                to="/services#resumes"
                            >
                                <i className="bi bi-file-earmark-person" aria-hidden="true"></i>
                                <span>View My Resumes</span>
                            </Link>
                        </div>
                    </div>

                    <div className="col-12 col-lg-6 text-center mt-4 mt-lg-0">
                        <img
                            src="/image/freelancer-image_New_3.webp"
                            alt="Illustrated portrait of Bi Irie in a blue suit"
                            className="img-fluid rounded shadow"
                            loading="lazy"
                        />
                    </div>
                </div>
            </div>
        </section>
    )
}

export default HomeAbout