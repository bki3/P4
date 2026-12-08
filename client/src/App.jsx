import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './Navbar.jsx'
import Home from './pages/Home.jsx'
import Welcome from './Welcome.jsx'
import About from './pages/About.jsx'
import Skills from './pages/Skills.jsx'
import Projects from './pages/Projects.jsx'
import Services from './pages/Services.jsx'
import Contact from './pages/Contact.jsx'
import Footer from './Footer.jsx'
import './App.css'

function App() {
  const { pathname } = useLocation()
  return (
    <>
      <Navbar />

      <main
        className={
          ['/', '/skills', '/about', '/projects', '/services'].includes(pathname)
            ? 'home-layout'
            : 'page-layout'
        }
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/skills" element={<Skills />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/services" element={<Services />} />
          <Route path="/contact" element={<Contact />} />

          <Route
            path="*"
            element={
              <Welcome
                title="Page not found"
                description="The page you requested does not exist."
              />
            }
          />
        </Routes>
      </main>

      <Footer />
    </>
  )
}

export default App