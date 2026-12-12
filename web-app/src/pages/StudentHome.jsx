// Owner: Mohit
// Step 2.5: Show today's menu and save the student's selection.
// Step 3.4: Show the delivery tracker once the student has a tiffin.
// Step 4.3: Notification bell, and a link to complaints (with the staff replies).

import { Link } from 'react-router-dom'
import Button from '../components/common/Button.jsx'
import Loader from '../components/common/Loader.jsx'
import SelectionForm from '../components/student/SelectionForm.jsx'
import NotificationBell from '../components/student/NotificationBell.jsx'
import StatusTracker from '../components/student/StatusTracker.jsx'
import { useMenu } from '../hooks/useMenu.js'
import { useNotifications } from '../hooks/useNotifications.js'
import { useSelections } from '../hooks/useSelections.js'

export default function StudentHome() {
  const { menu, menuId, loading, error, refresh, isCutoffPassed, countdownLabel } = useMenu()
  const choices = useSelections(menuId)
  const notifications = useNotifications({
    menu,
    selection: choices.selection,
    ready: Boolean(menu) && !loading && !choices.loading,
  })

  return (
    <main style={{ maxWidth: 640, margin: '0 auto', padding: '24px 16px', color: '#0f172a' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h1 style={{ margin: 0 }}>Today’s menu</h1>
        <NotificationBell notifications={notifications} />
      </div>
      <p><Link to="/student/complaints">Report a problem / My complaints</Link></p>
      {loading && <Loader label="Loading today’s menu…" />}
      {error && (
        <div>
          <p role="alert">{error.message || 'Could not load today’s menu.'}</p>
          <Button onClick={refresh}>Try again</Button>
        </div>
      )}
      {!loading && !error && !menu && <p>Today’s menu hasn’t been published yet.</p>}
      {menu && (
        <>
          <p style={{ background: '#e0f2fe', padding: 12, borderRadius: 8, marginBottom: 20 }}>
            {isCutoffPassed
              ? 'Meal selection is closed for today.'
              : countdownLabel
                ? `Meal selection closes in ${countdownLabel}`
                : 'A selection deadline is unavailable.'}
          </p>
          {choices.loading && <Loader label="Checking your saved choice…" />}
          {choices.error && (
            <p role="alert" style={{ color: '#b91c1c' }}>
              {choices.error.message || 'Could not load or save your choice.'}
            </p>
          )}
          {choices.selection && (
            <p role="status">
              {choices.selection.skip
                ? 'Skip saved for today.'
                : `Meal confirmed: ${menu.options.find(
                    (option) => option.optionId === choices.selection.optionId,
                  )?.label ?? choices.selection.optionId}`}
            </p>
          )}
          <SelectionForm
            key={menuId}
            options={menu.options}
            selection={choices.selection}
            disabled={choices.loading || isCutoffPassed || !countdownLabel}
            submitting={choices.submitting}
            onConfirm={choices.submit}
            onSkip={choices.skip}
          />
          {choices.selection && !choices.selection.skip && (
            <StatusTracker
              tiffin={choices.tiffin}
              loading={choices.tiffinLoading}
              error={choices.tiffinError}
            />
          )}
        </>
      )}
    </main>
  )
}