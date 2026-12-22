import { Routes, Route, useLocation } from 'react-router-dom'

import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'
import Welcome from './Welcome.jsx'

import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Skills from './pages/Skills.jsx'
import Projects from './pages/Projects.jsx'
import ProjectArticle from './pages/ProjectArticle.jsx'
import Services from './pages/Services.jsx'
import Contact from './pages/Contact.jsx'
import Admin from './pages/Admin.jsx'

import './App.css'

function App() {
  const { pathname } = useLocation()

  const isAdminPage =
    pathname === '/admin' || pathname.startsWith('/admin/')

  if (isAdminPage) {
    return (
      <main className="admin-layout">
        <Admin />
      </main>
    )
  }

  const fullWidthPages = [
    '/',
    '/skills',
    '/about',
    '/projects',
    '/services',
    '/contact',
  ]

  const isFullWidth =
    fullWidthPages.includes(pathname) ||
    pathname.startsWith('/projects/')

  return (
    <>
      <Navbar />

      <main className={isFullWidth ? 'home-layout' : 'page-layout'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/skills" element={<Skills />} />
          <Route path="/projects" element={<Projects />} />

          <Route
            path="/projects/:id"
            element={<ProjectArticle />}
          />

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