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
      'I build interactive interfaces with React and Next.js, using Node.js for the backend and MongoDB to store and manage data.',
  },
]

function HomeSkills() {
  return (
    <section className="bg-light py-5" aria-labelledby="home-skills-title">
      <div className="container">
        <h2 id="home-skills-title" className="text-center mb-5">
          My Skills
        </h2>

        <div className="row g-4">
          {skills.map((skill) => (
            <div className="col-md-4" key={skill.title}>
              <div className="card h-100">
                <div className="card-body">
                  <h3 className="h5 card-title fw-bold">{skill.title}</h3>
                  <p className="card-text">{skill.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default HomeSkills