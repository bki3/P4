import { useState } from 'react'

// Store the visitor's preference separately from the old website.
const storageKey = 'bi-dev-analytics-consent'

// Read a valid saved choice.
// If storage is unavailable, leave analytics unapproved.
function readPreference() {
  try {
    const saved = localStorage.getItem(storageKey)

    return saved === 'accepted' || saved === 'rejected'
      ? saved
      : null
  } catch {
    return null
  }
}

function CookiePreferences() {
  // Read storage once when the component first mounts.
  const [initialPreference] = useState(readPreference)

  const [preference, setPreference] = useState(initialPreference)
  const [isOpen, setIsOpen] = useState(!initialPreference)
  const [storageError, setStorageError] = useState(false)

  // Apply the choice immediately and try to remember it.
  function savePreference(value) {
    try {
      localStorage.setItem(storageKey, value)
      setStorageError(false)
    } catch {
      // The current choice still applies while this page is open.
      setStorageError(true)
    }

    setPreference(value)
    setIsOpen(false)

    // Future analytics code can listen for preference changes.
    // This component does not collect visitor information.
    window.dispatchEvent(
      new CustomEvent('analytics-consent-change', {
        detail: value,
      }),
    )
  }

  return (
    <aside
      className="cookie-preferences"
      aria-label="Visitor preferences"
    >
      {isOpen ? (
        <section
          id="cookie-preferences-panel"
          className="cookie-preferences-panel"
          aria-labelledby="cookie-preferences-title"
        >
          {/* Desktop: text left and buttons right.
              Mobile: CSS stacks the two groups. */}
          <div className="container cookie-banner-content">
            <div className="cookie-banner-text">
              <h2 id="cookie-preferences-title">
                Your privacy choices
              </h2>

              <p>
                Optional analytics helps me understand which pages
                and projects visitors find useful. You can change
                your choice at any time.
              </p>

              <p className="cookie-preferences-status">
                {preference
                  ? `Your current choice: ${
                      preference === 'accepted'
                        ? 'Accepted'
                        : 'Rejected'
                    }.`
                  : 'Optional analytics stays off until you accept.'}
              </p>
            </div>

            {/* Equal prominence for Accept and Reject. */}
            <div className="cookie-preferences-actions">
              <button
                className="btn cookie-choice-button"
                type="button"
                onClick={() => savePreference('accepted')}
              >
                Accept Analytics
              </button>

              <button
                className="btn cookie-choice-button"
                type="button"
                onClick={() => savePreference('rejected')}
              >
                Reject Analytics
              </button>

              {/* Returning visitors can close without changing
                  their previously saved choice. */}
              {preference && (
                <button
                  className="cookie-settings-button"
                  type="button"
                  onClick={() => setIsOpen(false)}
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </section>
      ) : (
        // Reopen the controls from below the footer.
        <button
          className="cookie-settings-button"
          type="button"
          onClick={() => setIsOpen(true)}
          aria-expanded={false}
        >
          Privacy Settings
        </button>
      )}

      {/* Explain when the browser cannot remember the choice. */}
      {storageError && (
        <p className="cookie-storage-message" role="status">
          Your choice applies now, but your browser could not save
          it for your next visit.
        </p>
      )}
    </aside>
  )
}

export default CookiePreferences