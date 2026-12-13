import { useState, useEffect } from 'react';
import axios from 'axios';
import './AdminSidebar.css';
import ThemePicker from './ThemePicker';
import MyTrackers from './MyTrackers';
import AdminTokensPanel from './AdminTokensPanel';
import LinksPanel from './LinksPanel';
import ThemeRotation from './ThemeRotation';
import UsersPanel from './UsersPanel';
import AccountPanel from './AccountPanel';
import EndpointsPanel from './EndpointsPanel';
import DatabasePanel from './DatabasePanel';
import AllTrackersPanel from './AllTrackersPanel';
import EffectPicker from './EffectPicker';
import StartDatePanel from './StartDatePanel';
import { BACKGROUND_EFFECTS, DEFAULT_BACKGROUND } from './HeaderEffects';
import { TITLE_STYLES, TITLE_ICON_MODES, DEFAULT_TITLE_STYLE, DEFAULT_TITLE_ICONS } from './TitleStyles';
import { DEFAULT_TICKER_TITLE, MAX_TICKER_TITLE } from './SecurityTicker';

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Anchorage', 'Pacific/Honolulu', 'UTC', 'Europe/London', 'Europe/Paris',
  'Europe/Berlin', 'Asia/Tokyo', 'Asia/Shanghai', 'Australia/Sydney'
];

const formatLogTime = (raw) => {
  if (!raw) return '';
  const date = new Date(/[zZ]$/.test(raw) ? raw : raw.replace(' ', 'T') + 'Z');
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
};


export default function AdminSidebar({
  user, userIp, currentTheme, allThemes, onThemeChange, rotation, onRotationChange,
  trackerName, trackerSubtitle, incidentType, incidentFontSize, timezone,
  backgroundPulseEnabled, links, onSettingsSave, onOpenReset, onLogout,
  onOpenHistory, onLogin, publicTracker, open, onClose,
  headerEffect, headerLevel, background, backgroundLevel, titleStyle, titleIcons, onPreviewEffect
}) {
  // On a shared tracker page the main tracker's settings don't apply
  const onMain = !publicTracker;
  const canEdit = !!user?.canEditSettings && onMain;
  const canReset = !!user?.canReset && onMain;
  const isAdmin = !!user?.isAdmin;

  const [activeSection, setActiveSection] = useState(null);
  const [linksOpen, setLinksOpen] = useState(true);
  const [name, setName] = useState(trackerName);
  const [subtitle, setSubtitle] = useState(trackerSubtitle);
  const [incident, setIncident] = useState(incidentType);
  const [fontSize, setFontSize] = useState(incidentFontSize);
  const [tz, setTz] = useState(timezone);
  const [bgPulse, setBgPulse] = useState(backgroundPulseEnabled);
  const [tickerSpeed, setTickerSpeed] = useState(100);
  const [tickerTitle, setTickerTitle] = useState(DEFAULT_TICKER_TITLE);
  const [globalCounterId, setGlobalCounterId] = useState(null);
  const [feeds, setFeeds] = useState([]);
  const [actionLog, setActionLog] = useState([]);
  const [failedLogins, setFailedLogins] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [newFeedName, setNewFeedName] = useState('');

  // Keep the form in sync with the saved settings (e.g. after they load or another save)
  useEffect(() => {
    setName(trackerName);
    setSubtitle(trackerSubtitle);
    setIncident(incidentType);
    setFontSize(incidentFontSize);
    setTz(timezone);
    setBgPulse(backgroundPulseEnabled);
  }, [trackerName, trackerSubtitle, incidentType, incidentFontSize, timezone, backgroundPulseEnabled]);

  useEffect(() => {
    axios.get('/api/global-settings').then(res => {
      setTickerSpeed(res.data.ticker_speed || 100);
      setTickerTitle(res.data.ticker_title || DEFAULT_TICKER_TITLE);
    }).catch(() => {});
    axios.get('/api/global-counter').then(res => setGlobalCounterId(res.data.id)).catch(() => {});
  }, []);

  const flash = (msg) => {
    setError('');
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const fail = (err, fallback) => {
    setSuccessMsg('');
    setError(err.response?.data?.error || fallback);
    setTimeout(() => setError(''), 5000);
  };

  const run = async (fn, fallback) => {
    setLoading(true);
    try {
      await fn();
    } catch (err) {
      fail(err, fallback);
    } finally {
      setLoading(false);
    }
  };

  const loadFeeds = async () => {
    if (!globalCounterId) return;
    const res = await axios.get(`/api/counter/${globalCounterId}/feeds`);
    setFeeds(res.data || []);
  };

  const loadLogs = async () => {
    const [log, failed] = await Promise.all([axios.get('/api/action-log'), axios.get('/api/failed-logins')]);
    setActionLog(log.data);
    setFailedLogins(failed.data);
  };

  useEffect(() => {
    if (activeSection === 'feeds') loadFeeds().catch(err => fail(err, 'Failed to load feeds'));
    if (activeSection === 'log') loadLogs().catch(err => fail(err, 'Failed to load log'));
  }, [activeSection, globalCounterId]);

  const handleSaveSettings = () => run(async () => {
    await axios.post('/api/global-settings', {
      tracker_name: name,
      tracker_subtitle: subtitle,
      incident_type: incident,
      incident_font_size: parseFloat(fontSize),
      ticker_speed: parseInt(tickerSpeed, 10),
      ticker_title: tickerTitle,
      timezone: tz,
      background_pulse_enabled: bgPulse
    });
    await onSettingsSave();
    flash('Settings saved');
  }, 'Failed to save settings');

  const handleAddFeed = () => run(async () => {
    await axios.post(`/api/counter/${globalCounterId}/feeds`, { feed_name: newFeedName.trim(), feed_type: 'custom' });
    setNewFeedName('');
    await loadFeeds();
    flash('Feed added');
  }, 'Failed to add feed');

  const handleDeleteFeed = (feedId) => {
    if (!confirm('Delete this feed?')) return;
    run(async () => {
      await axios.delete(`/api/counter/${globalCounterId}/feeds/${feedId}`);
      await loadFeeds();
      flash('Feed removed');
    }, 'Failed to delete feed');
  };

  const handleToggleFeed = (feed) => run(async () => {
    await axios.patch(`/api/counter/${globalCounterId}/feeds/${feed.id}`, { enabled: !feed.enabled });
    await loadFeeds();
  }, 'Failed to update feed');

  const handleClearCounter = () => {
    if (!confirm('Clear the counter back to 0 with no last-reset date? Use this only to start fresh.')) return;
    run(async () => {
      await axios.post('/api/admin/reset-global-counter-action');
      flash('Counter cleared');
    }, 'Failed to clear counter');
  };

  const handleResetToMidnight = () => {
    if (!confirm('Set the last reset to 12:00 AM today?')) return;
    run(async () => {
      await axios.post('/api/admin/reset-to-midnight-action');
      flash('Reset to midnight');
    }, 'Failed to reset');
  };

  const handleClearFailedLogins = () => {
    if (!confirm('Clear all failed login attempts?')) return;
    run(async () => {
      await axios.delete('/api/failed-logins');
      await loadLogs();
      flash('Failed logins cleared');
    }, 'Failed to clear');
  };

  const [fxPick, setFxPick] = useState(null); // unsaved choices, previewed live on the page
  const fxNow = {
    effect: headerEffect, level: headerLevel,
    background: background || DEFAULT_BACKGROUND, backgroundLevel: backgroundLevel || 'normal',
    titleStyle: titleStyle || DEFAULT_TITLE_STYLE, titleIcons: titleIcons || DEFAULT_TITLE_ICONS,
    ...fxPick
  };
  const pickFx = (changes) => { const next = { ...fxNow, ...changes }; setFxPick(next); onPreviewEffect?.(next); };
  const saveEffect = () => run(async () => {
    await axios.put('/api/header-effect', {
      effect: fxNow.effect, level: fxNow.level,
      background: fxNow.background, background_level: fxNow.backgroundLevel,
      title_style: fxNow.titleStyle, title_icons: fxNow.titleIcons
    });
    setFxPick(null);
    await onSettingsSave();
    flash('Effects saved');
  }, 'Failed to save effects');
  const cancelEffect = () => { setFxPick(null); onPreviewEffect?.(null); };

  const saveButton = (
    <button className="save-btn" onClick={handleSaveSettings} disabled={loading}>
      {loading ? 'SAVING...' : '✓ SAVE'}
    </button>
  );

  const sections = [
    {
      key: 'trackers', label: '📊 My Trackers', show: !!user,
      render: () => <MyTrackers themes={allThemes} user={user} flash={flash} fail={fail} />
    },
    {
      key: 'theme', label: '🎨 Theme', show: canEdit,
      render: () => (
        <>
          <ThemeRotation rotation={rotation} themes={allThemes} onChanged={onRotationChange} flash={flash} fail={fail} />
          <ThemePicker themes={allThemes} activeId={currentTheme?.id} onPick={t => onThemeChange(t.name)} />
        </>
      )
    },
    {
      key: 'effects', label: '✨ Effects', show: canEdit,
      render: () => (
        <>
          <p className="api-hint">Animations for the main tracker. Click to preview, then save. Colors follow the theme. Shared trackers pick their own under My Trackers.</p>
          <label className="tracker-sub-label">Header</label>
          <EffectPicker effect={fxNow.effect} level={fxNow.level} onPick={(effect, level) => pickFx({ effect, level })} disabled={loading} />
          <label className="tracker-sub-label">Title Wording</label>
          <EffectPicker options={TITLE_STYLES} defaultId={DEFAULT_TITLE_STYLE} levels={false} effect={fxNow.titleStyle} onPick={(v) => pickFx({ titleStyle: v })} disabled={loading} />
          <label className="tracker-sub-label">Title Icons</label>
          <EffectPicker options={TITLE_ICON_MODES} defaultId={DEFAULT_TITLE_ICONS} levels={false} showGroups={false} effect={fxNow.titleIcons} onPick={(v) => pickFx({ titleIcons: v })} disabled={loading} />
          <label className="tracker-sub-label">Background</label>
          <EffectPicker options={BACKGROUND_EFFECTS} defaultId={DEFAULT_BACKGROUND} effect={fxNow.background} level={fxNow.backgroundLevel} onPick={(b, l) => pickFx({ background: b, backgroundLevel: l })} disabled={loading} />
          {fxPick && (
            <div className="pw-row">
              <button type="button" onClick={cancelEffect} disabled={loading}>✕ Cancel</button>
              <button type="button" className="primary" onClick={saveEffect} disabled={loading}>✓ Save</button>
            </div>
          )}
        </>
      )
    },
    {
      key: 'general', label: '📝 General', show: canEdit,
      render: () => (
        <>
          <div className="settings-group">
            <label>Tracker Title:</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} disabled={loading} />
          </div>
          <div className="settings-group">
            <label>Tracker Subtitle:</label>
            <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} disabled={loading} />
          </div>
          <div className="settings-group">
            <label>Tracker Type:</label>
            <input type="text" value={incident} onChange={(e) => setIncident(e.target.value)} disabled={loading} />
          </div>
          <div className="settings-group">
            <label>Incident Text Size: {fontSize}em</label>
            <input type="range" min="1" max="4" step="0.5" value={fontSize} onChange={(e) => setFontSize(e.target.value)} disabled={loading} />
          </div>
          <div className="settings-group">
            <label>Timezone:</label>
            <select value={tz} onChange={(e) => setTz(e.target.value)} disabled={loading}>
              {TIMEZONES.map(z => <option key={z} value={z}>{z}</option>)}
            </select>
          </div>
          <div className="settings-group checkbox-group">
            <label>
              <input type="checkbox" checked={bgPulse} onChange={(e) => setBgPulse(e.target.checked)} disabled={loading} />
              Background Pulse Effect
            </label>
          </div>
          {saveButton}
        </>
      )
    },
    {
      key: 'ticker', label: '📡 Ticker', show: canEdit,
      render: () => (
        <>
          <div className="settings-group">
            <label>Name</label>
            <input
              type="text"
              value={tickerTitle}
              maxLength={MAX_TICKER_TITLE}
              placeholder={DEFAULT_TICKER_TITLE}
              onChange={(e) => setTickerTitle(e.target.value)}
              disabled={loading}
            />
            <div className="api-hint">Shown above the scrolling feed. Leave blank for "{DEFAULT_TICKER_TITLE}".</div>
          </div>
          <div className="settings-group">
            <label>Speed: {tickerSpeed}%</label>
            <input type="range" min="10" max="200" step="10" value={tickerSpeed} onChange={(e) => setTickerSpeed(e.target.value)} disabled={loading} />
            <div className="slider-labels"><span>Slow</span><span>Fast</span></div>
          </div>
          {saveButton}
        </>
      )
    },
    {
      key: 'feeds', label: '🔗 Feeds', show: canEdit,
      render: () => (
        <>
          <div className="add-feed">
            <input type="text" placeholder="Feed name" value={newFeedName} onChange={(e) => setNewFeedName(e.target.value)} disabled={loading} />
            <button onClick={handleAddFeed} disabled={loading || !newFeedName.trim()}>➕ Add</button>
          </div>
          <div className="feeds-list">
            {feeds.length === 0 ? (
              <p className="no-feeds">No feeds configured</p>
            ) : feeds.map(feed => (
              <div key={feed.id} className="feed-item">
                <input type="checkbox" checked={!!feed.enabled} onChange={() => handleToggleFeed(feed)} disabled={loading} />
                <span title={feed.feed_name}>{feed.feed_name}</span>
                <button className="delete-feed" onClick={() => handleDeleteFeed(feed.id)} disabled={loading}>✕</button>
              </div>
            ))}
          </div>
        </>
      )
    },
    {
      key: 'alltrackers', label: '🗂️ All Trackers', show: isAdmin,
      render: () => <AllTrackersPanel flash={flash} fail={fail} />
    },
    {
      key: 'users', label: '👥 Users', show: isAdmin,
      render: () => <UsersPanel me={user} flash={flash} fail={fail} />
    },
    {
      key: 'tokens', label: '🔑 API Tokens', show: isAdmin,
      render: () => <AdminTokensPanel fail={fail} />
    },
    {
      key: 'endpoints', label: '🔌 Endpoints', show: isAdmin,
      render: () => <EndpointsPanel fail={fail} />
    },
    {
      key: 'database', label: '🗄️ Database', show: isAdmin,
      render: () => <DatabasePanel flash={flash} fail={fail} />
    },
    {
      key: 'account', label: '🔐 My Account', show: !!user,
      render: () => <AccountPanel user={user} flash={flash} fail={fail} />
    },
    {
      key: 'reset', label: '🔄 Reset', show: canReset,
      render: () => (
        <>
          <button className="reset-btn danger" onClick={onOpenReset} disabled={loading}>🚨 LOG INCIDENT (RESET TO 0)</button>
          <StartDatePanel counterId="global" name="the main tracker" flash={flash} fail={fail} />
          {isAdmin && (
            <>
              <button className="reset-btn" onClick={handleResetToMidnight} disabled={loading}>🕛 RESET TO MIDNIGHT</button>
              <button className="reset-btn" onClick={handleClearCounter} disabled={loading}>🧹 CLEAR (START FRESH)</button>
            </>
          )}
        </>
      )
    },
    {
      key: 'log', label: '📋 Log', show: isAdmin,
      render: () => (
        <>
          <div className="failed-logins-section">
            <div className="failed-header">
              <span className="failed-count">🔴 Failed Logins: {failedLogins.length}</span>
              {failedLogins.length > 0 && (
                <button className="clear-btn" onClick={handleClearFailedLogins} disabled={loading}>Clear</button>
              )}
            </div>
            {failedLogins.length > 0 && (
              <div className="failed-logins-list">
                {failedLogins.map(log => (
                  <div key={log.id} className="failed-login-entry">
                    <div className="attempt-ip">{log.ip_address}</div>
                    <div className="attempt-time">{formatLogTime(log.created_at)} · {log.details}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="all-actions-section">
            <h4>All Actions</h4>
            <div className="action-log">
              {actionLog.length === 0 ? (
                <p className="no-logs">No actions logged</p>
              ) : actionLog.map(log => (
                <div key={log.id} className="log-entry">
                  <div className="log-action">{log.action}</div>
                  <div className="log-user">{log.username || 'System'} · {log.ip_address}</div>
                  {log.details && <div className="log-user">{log.details}</div>}
                  <div className="log-time">{formatLogTime(log.created_at)}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )
    }
  ].filter(s => s.show);

  return (
    <>
    {open && <div className="sidebar-backdrop" onClick={onClose} />}
    <div className={`admin-sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-header">
        <h2>⚙️ {isAdmin ? 'ADMIN' : user ? 'CONTROLS' : 'MENU'}</h2>      </div>

      {error && <div className="sidebar-error">{error}</div>}
      {successMsg && <div className="sidebar-success">{successMsg}</div>}

      <div className="sidebar-nav">
        <div className="nav-item">
          <button className="nav-btn" onClick={onOpenHistory}>
            <span>📋 Incident History</span>
            <span className="nav-caret">↗</span>
          </button>
        </div>
        <div className="nav-item">
          <button
            className={`nav-btn ${linksOpen ? 'active' : ''}`}
            onClick={() => setLinksOpen(o => !o)}
            aria-expanded={linksOpen}
          >
            <span>🌐 Links{links?.length ? ` (${links.length})` : ''}</span>
            <span className="nav-caret">{linksOpen ? '▾' : '▸'}</span>
          </button>
          {linksOpen && (
            <div className="sidebar-section">
              <LinksPanel
                links={links || []}
                canEdit={isAdmin && onMain}
                onSaved={onSettingsSave}
                flash={flash}
                fail={fail}
              />
            </div>
          )}
        </div>
        {publicTracker && (
          <div className="nav-item">
            <a className="nav-btn" href="/">
              <span>🏠 Main Tracker</span>
              <span className="nav-caret">↗</span>
            </a>
          </div>
        )}
        {sections.map(s => (
          <div key={s.key} className="nav-item">
            <button
              className={`nav-btn ${activeSection === s.key ? 'active' : ''}`}
              onClick={() => setActiveSection(activeSection === s.key ? null : s.key)}
              aria-expanded={activeSection === s.key}
            >
              <span>{s.label}</span>
              <span className="nav-caret">{activeSection === s.key ? '▾' : '▸'}</span>
            </button>
            {activeSection === s.key && <div className="sidebar-section">{s.render()}</div>}
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        {user ? (
          <>
            <div className="user-ip">👤 {user.username}{userIp && ` · ${userIp}`}</div>
            <button className="logout-btn" onClick={onLogout}>🚪 LOGOUT</button>
          </>
        ) : (
          <button className="logout-btn" onClick={onLogin}>🔐 LOGIN</button>
        )}
      </div>
    </div>
    </>
  );
}
