import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'

import AdminDashboard from './AdminDashboard.jsx'
import AdminMessages from './AdminMessages.jsx'
import AdminProjects from './AdminProjects.jsx'
import AdminResumes from './AdminResumes.jsx'
import AdminServices from './AdminServices.jsx'
import AdminSkills from './AdminSkills.jsx'
import AdminEducation from './AdminEducation.jsx'
import AdminAbout from './AdminAbout.jsx'
import AdminMentors from './AdminMentors.jsx'
import AdminExperiences from './AdminExperiences.jsx'
import './Admin.css'

const adminPages = [
  {
    to: '/admin',
    label: 'Dashboard',
    icon: 'bi-grid',
  },
  {
    to: '/admin/messages',
    label: 'Messages',
    icon: 'bi-envelope',
  },
  {
    to: '/admin/projects',
    label: 'Projects',
    icon: 'bi-folder',
  },
  {
    to: '/admin/resumes',
    label: 'Resumes',
    icon: 'bi-file-earmark-person',
  },
  {
    to: '/admin/services',
    label: 'Services',
    icon: 'bi-briefcase',
  },
  {
    to: '/admin/skills',
    label: 'Skills',
    icon: 'bi-code-slash',
  },
  {
    to: '/admin/education',
    label: 'Education',
    icon: 'bi-mortarboard',
  },
  {
    to: '/admin/about',
    label: 'About',
    icon: 'bi-person-lines-fill',
  },
  {
    to: '/admin/mentors',
    label: 'Mentors',
    icon: 'bi-people',
  },
  {
    to: '/admin/experiences',
    label: 'Experience',
    icon: 'bi-building',
  },
]

function loginDestination(from) {
  return adminPages.some((page) => page.to === from)
    ? from
    : '/admin'
}

// ==================================================
// 1. LOGIN FORM
// ==================================================

function LoginForm({ onLogin }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const submitting = useRef(false)

  async function handleSubmit(event) {
    event.preventDefault()

    if (submitting.current) return

    const form = event.currentTarget
    const data = new FormData(form)

    const username = String(data.get('username') || '')
      .trim()
      .toLowerCase()

    const password = String(data.get('password') || '')

    submitting.current = true
    setBusy(true)
    setError('')

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Request': '1',
        },
        body: JSON.stringify({ username, password }),
      })

      const result = await response.json().catch(() => null)

      if (
        !response.ok ||
        result?.authenticated !== true ||
        !result.admin?.username
      ) {
        throw new Error(
          result?.message ||
            'Unable to log in. Please try again.',
        )
      }

      form.reset()
      setShowPassword(false)
      onLogin(result.admin)
    } catch (failure) {
      form.elements.password.value = ''

      setError(
        failure instanceof TypeError
          ? 'Unable to reach the server. Please try again.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <section
      className="admin-card admin-login-card"
      aria-labelledby="admin-login-title"
    >
      <span className="admin-eyebrow">
        Private workspace
      </span>

      <h1 id="admin-login-title">Admin login</h1>
      <p>Sign in to manage your portfolio.</p>

      <form
        className="admin-form"
        onSubmit={handleSubmit}
        aria-busy={busy}
      >
        <label htmlFor="admin-username">Username</label>

        <input
          id="admin-username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={50}
          readOnly={busy}
          required
        />

        <label htmlFor="admin-password">Password</label>

        <input
          id="admin-password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          maxLength={128}
          readOnly={busy}
          required
        />

        <label className="admin-password-toggle">
          <input
            type="checkbox"
            checked={showPassword}
            disabled={busy}
            onChange={(event) =>
              setShowPassword(event.target.checked)
            }
          />
          Show password
        </label>

        <div role="alert" aria-atomic="true">
          {error && (
            <p className="admin-error">{error}</p>
          )}
        </div>

        <button
          className="admin-button"
          type="submit"
          disabled={busy}
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </section>
  )
}

// ==================================================
// 2. SHARED SIDEBAR AND PAGE LAYOUT
// ==================================================

function AdminWorkspace({ admin, onLogout }) {
  const { pathname } = useLocation()

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submitting = useRef(false)
  const heading = useRef(null)

  const page =
    adminPages.find(
      (item) => item.to === pathname.replace(/\/+$/, ''),
    ) || adminPages[0]

  useEffect(() => {
    window.scrollTo(0, 0)
    heading.current?.focus({ preventScroll: true })
  }, [pathname])

  async function handleLogout() {
    if (submitting.current) return

    submitting.current = true
    setBusy(true)
    setError('')

    try {
      const response = await fetch('/api/admin/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Request': '1',
        },
        body: JSON.stringify({}),
      })

      const result = await response.json().catch(() => null)

      if (
        response.status !== 401 &&
        (!response.ok || result?.authenticated !== false)
      ) {
        throw new Error(
          result?.message ||
            'Unable to log out. Please try again.',
        )
      }

      onLogout()
    } catch (failure) {
      setError(
        failure instanceof TypeError
          ? 'Unable to reach the server. Please try logging out again.'
          : failure.message,
      )
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <div className="admin-workspace">
      <aside className="admin-sidebar">
        <p className="admin-sidebar-label">
          Portfolio CMS
        </p>

        <nav aria-label="Admin navigation">
          {adminPages.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/admin'}
              className={({ isActive }) =>
                isActive
                  ? 'admin-nav-link is-active'
                  : 'admin-nav-link'
              }
            >
              <i
                className={`bi ${item.icon}`}
                aria-hidden="true"
              ></i>

              {item.label}
            </NavLink>
          ))}

          <Link className="admin-nav-link" to="/">
            <i
              className="bi bi-house"
              aria-hidden="true"
            ></i>

            View website
          </Link>
        </nav>
      </aside>

      <div className="admin-main">
        <section
          className="admin-card"
          aria-labelledby="admin-page-title"
        >
          <div className="admin-dashboard-heading">
            <div>
              <span className="admin-eyebrow">
                Private workspace
              </span>

              <h1
                id="admin-page-title"
                ref={heading}
                tabIndex={-1}
              >
                {page.label}
              </h1>

              <p>
                Signed in as{' '}
                <strong>{admin.username}</strong>.
              </p>
            </div>

            <button
              className="admin-button"
              type="button"
              onClick={handleLogout}
              disabled={busy}
            >
              {busy ? 'Signing out…' : 'Sign out'}
            </button>
          </div>

          <div role="alert" aria-atomic="true">
            {error && (
              <p className="admin-error">{error}</p>
            )}
          </div>

          <div className="admin-page-content">
            <Outlet />
          </div>
        </section>
      </div>
    </div>
  )
}

// ==================================================
// 3. SESSION CHECK AND ADMIN ROUTES
// ==================================================

function Admin() {
  const location = useLocation()

  const [auth, setAuth] = useState({
    status: 'loading',
    admin: null,
  })

  const [attempt, setAttempt] = useState(0)

  const handleSessionExpired = useCallback(() => {
    setAuth({
      status: 'anonymous',
      admin: null,
    })
  }, [])

  const handleLogin = useCallback((admin) => {
    setAuth({
      status: 'authenticated',
      admin,
    })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function checkSession() {
      try {
        const response = await fetch('/api/admin/me', {
          credentials: 'same-origin',
          cache: 'no-store',
          signal: controller.signal,
        })

        const result = await response.json().catch(() => null)

        if (!active) return

        if (response.status === 401) {
          setAuth({
            status: 'anonymous',
            admin: null,
          })

          return
        }

        if (
          !response.ok ||
          result?.authenticated !== true ||
          typeof result.admin?.username !== 'string' ||
          !result.admin.username
        ) {
          throw new Error('Session check failed.')
        }

        setAuth({
          status: 'authenticated',
          admin: result.admin,
        })
      } catch {
        if (active) {
          setAuth({
            status: 'error',
            admin: null,
          })
        }
      }
    }

    checkSession()

    return () => {
      active = false
      controller.abort()
    }
  }, [attempt])

  function retry() {
    setAuth({
      status: 'loading',
      admin: null,
    })

    setAttempt((value) => value + 1)
  }

  const authenticated =
    auth.status === 'authenticated'

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <Link className="admin-brand" to="/">
          BI DEV
        </Link>

        <Link className="admin-public-link" to="/">
          Back to website
        </Link>
      </header>

      {auth.status === 'loading' ? (
        <p role="status">Checking your session…</p>
      ) : auth.status === 'error' ? (
        <section
          className="admin-card admin-login-card"
          aria-labelledby="admin-unavailable-title"
        >
          <h1 id="admin-unavailable-title">
            Unable to connect
          </h1>

          <p>
            Your login session could not be checked.
            Please try again.
          </p>

          <button
            className="admin-button"
            type="button"
            onClick={retry}
          >
            Try again
          </button>
        </section>
      ) : (
        <Routes>
          <Route
            path="/admin/login"
            element={
              authenticated ? (
                <Navigate
                  to={loginDestination(location.state?.from)}
                  replace
                />
              ) : (
                <LoginForm onLogin={handleLogin} />
              )
            }
          />

          <Route
            path="/admin"
            element={
              authenticated ? (
                <AdminWorkspace
                  admin={auth.admin}
                  onLogout={handleSessionExpired}
                />
              ) : (
                <Navigate
                  to="/admin/login"
                  replace
                  state={{ from: location.pathname }}
                />
              )
            }
          >
            <Route
              index
              element={
                <AdminDashboard
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="messages"
              element={
                <AdminMessages
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="projects"
              element={
                <AdminProjects
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="resumes"
              element={
                <AdminResumes
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="services"
              element={
                <AdminServices
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="skills"
              element={
                <AdminSkills
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="education"
              element={
                <AdminEducation
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="about"
              element={
                <AdminAbout
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="mentors"
              element={
                <AdminMentors
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="experiences"
              element={
                <AdminExperiences
                  onSessionExpired={handleSessionExpired}
                />
              }
            />

            <Route
              path="*"
              element={<Navigate to="/admin" replace />}
            />
          </Route>

          <Route
            path="*"
            element={
              <Navigate
                to={authenticated ? '/admin' : '/admin/login'}
                replace
              />
            }
          />
        </Routes>
      )}
    </div>
  )
}

export default Admin