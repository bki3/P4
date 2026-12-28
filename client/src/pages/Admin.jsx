import { useEffect, useRef, useState } from 'react'
import {
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'

import AdminMessages from './AdminMessages.jsx'
import AdminSummary from './AdminSummary.jsx'
import AdminProjects from './AdminProjects.jsx'
import AdminResumes from './AdminResumes.jsx'
import AdminServices from './AdminServices.jsx'
import AdminSkills from './AdminSkills.jsx'
import './Admin.css'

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
// 2. DASHBOARD AND SIDEBAR
// ==================================================

function Dashboard({ admin, onLogout }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submitting = useRef(false)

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
          <Link
            className="admin-nav-link is-active"
            to="/admin"
            aria-current="page"
          >
            <i
              className="bi bi-grid"
              aria-hidden="true"
            ></i>
            Dashboard
          </Link>

          <a
            className="admin-nav-link"
            href="#admin-messages"
          >
            <i
              className="bi bi-envelope"
              aria-hidden="true"
            ></i>
            Messages
          </a>

          <a
            className="admin-nav-link"
            href="#admin-projects"
          >
            <i
              className="bi bi-folder"
              aria-hidden="true"
            ></i>
            Projects
          </a>

          <a
            className="admin-nav-link"
            href="#admin-resumes"
          >
            <i
              className="bi bi-file-earmark-person"
              aria-hidden="true"
            ></i>
            Resumes
          </a>

          <a
            className="admin-nav-link"
            href="#admin-services"
          >
            <i
              className="bi bi-briefcase"
              aria-hidden="true"
            ></i>
            Services
          </a>

          <a
            className="admin-nav-link"
            href="#admin-skills"
          >
            <i
              className="bi bi-code-slash"
              aria-hidden="true"
            ></i>
            Skills
          </a>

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
          aria-labelledby="admin-dashboard-title"
        >
          <div className="admin-dashboard-heading">
            <div>
              <span className="admin-eyebrow">
                Private workspace
              </span>

              <h1 id="admin-dashboard-title">
                Dashboard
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

          <AdminSummary onSessionExpired={onLogout} />

          <div id="admin-messages">
            <AdminMessages
              onSessionExpired={onLogout}
            />
          </div>

          <div id="admin-projects">
            <AdminProjects
              onSessionExpired={onLogout}
            />
          </div>

          <div id="admin-resumes">
            <AdminResumes
              onSessionExpired={onLogout}
            />
          </div>

          <div id="admin-services">
            <AdminServices
              onSessionExpired={onLogout}
            />
          </div>

          <div id="admin-skills">
            <AdminSkills
              onSessionExpired={onLogout}
            />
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
  const { pathname } = useLocation()

  const [auth, setAuth] = useState({
    status: 'loading',
    admin: null,
    path: '',
  })

  const [attempt, setAttempt] = useState(0)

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
            path: pathname,
          })
          return
        }

        if (
          !response.ok ||
          result?.authenticated !== true ||
          !result.admin?.username
        ) {
          throw new Error('Session check failed.')
        }

        setAuth({
          status: 'authenticated',
          admin: result.admin,
          path: pathname,
        })
      } catch {
        if (active) {
          setAuth({
            status: 'error',
            admin: null,
            path: pathname,
          })
        }
      }
    }

    checkSession()

    return () => {
      active = false
      controller.abort()
    }
  }, [pathname, attempt])

  function retry() {
    setAuth({
      status: 'loading',
      admin: null,
      path: pathname,
    })

    setAttempt((value) => value + 1)
  }

  const checking =
    auth.status === 'loading' ||
    auth.path !== pathname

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

      {checking ? (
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
                <Navigate to="/admin" replace />
              ) : (
                <LoginForm
                  onLogin={(admin) =>
                    setAuth({
                      status: 'authenticated',
                      admin,
                      path: pathname,
                    })
                  }
                />
              )
            }
          />

          <Route
            path="/admin"
            element={
              authenticated ? (
                <Dashboard
                  admin={auth.admin}
                  onLogout={() =>
                    setAuth({
                      status: 'anonymous',
                      admin: null,
                      path: pathname,
                    })
                  }
                />
              ) : (
                <Navigate
                  to="/admin/login"
                  replace
                />
              )
            }
          />

          <Route
            path="*"
            element={
              <Navigate
                to={
                  authenticated
                    ? '/admin'
                    : '/admin/login'
                }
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