const skills = [
  {
    title: 'Django',
    description:
      'I build web applications with Python and Django, connecting pages, backend logic, and databases.',
  },
  {
    title: 'PHP',
    description:
      'I build database-driven websites with PHP and MySQL, including forms and dynamic content.',
  },
  {
    title: 'React',
    description:
      'I build interfaces with React and Next.js, supported by Node.js and MongoDB.',
  },
]

function HomeSkills() {
  return (
    <section
      className="home-development"
      aria-labelledby="home-skills-title"
    >
      <div className="container">
        <h2 id="home-skills-title">
          Full-Stack Web Application Development
        </h2>

        <div className="home-development-grid">
          {skills.map((skill, index) => (
            <article
              className="home-development-card"
              key={skill.title}
            >
              <h3>
                <span
                  className="home-development-number"
                  aria-hidden="true"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>

                {skill.title}
              </h3>

              <p>{skill.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default HomeSkills