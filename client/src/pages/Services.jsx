import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
function Services() {
    const { hash } = useLocation()

    useEffect(() => {
        if (hash === '#resumes') {
            document.getElementById('resumes')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            })
        }
    }, [hash])
    return (
        <section
            id="resumes"
            className="mt-5"
            aria-labelledby="resumes-title"
        >
            <h2 id="resumes-title">My Resumes</h2>
            <p>
                Explore my resumes for Junior Data Engineer,
                Backend Developer, and IT Support positions.
            </p>
        </section>
    )
}

export default Services