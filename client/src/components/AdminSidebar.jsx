import { useState, useEffect, useRef } from 'react';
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
import ExportPanel from './ExportPanel';
import AllTrackersPanel from './AllTrackersPanel';
import EffectPicker from './EffectPicker';
import StartDatePanel from './StartDatePanel';
import CountModePanel from './CountModePanel';
import RolloverPanel from './RolloverPanel';
import HolidaysPanel from './HolidaysPanel';
import { HEADER_EFFECTS, BACKGROUND_EFFECTS, DEFAULT_BACKGROUND } from './HeaderEffects';
import { TITLE_STYLES, TITLE_ICON_MODES, DEFAULT_TITLE_STYLE, DEFAULT_TITLE_ICONS } from './TitleStyles';
import { DEFAULT_TICKER_TITLE, MAX_TICKER_TITLE } from './SecurityTicker';
import { siteDefault, say } from '../siteConfig';

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Anchorage', 'Pacific/Honolulu', 'UTC', 'Europe/London', 'Europe/Paris',
  'Europe/Berlin', 'Asia/Tokyo', 'Asia/Shanghai', 'Australia/Sydney'
];
const GROUPS = ['Tracker', 'Look & Feel', 'Content', 'Admin', 'Account'];
const PAGE_KEY = 'settingsPage';

const formatLogTime = (raw) => {
  if (!raw) return '';
  const date = new Date(/[zZ]$/.test(raw) ? raw : raw.replace(' ', 'T') + 'Z');
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
};
const labelOf = (list, id) => list.find(e => e.id === id)?.label || id;
const shortDate = (ymd) => new Date(`${ymd}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// The menu: a home screen of grouped settings (searchable), each opening as its own page
export default function AdminSidebar({
  user, userIp, currentTheme, allThemes, onThemeChange, rotation, onRotationChange,
  trackerName, trackerSubtitle, incidentType, incidentFontSize, timezone,
  backgroundPulseEnabled, links, onSettingsSave, onOpenReset, onLogout,
  onOpenHistory, onLogin, publicTracker, open, onClose,
  headerEffect, headerLevel, background, backgroundLevel, titleStyle, titleIcons, onPreviewEffect,
  holiday, countdown, countUnit = 'days'
}) {
  // On a shared tracker page the main tracker's settings don't apply
  const onMain = !publicTracker;
  const canEdit = !!user?.canEditSettings && onMain;
  const canReset = !!user?.canReset && onMain;
  const isAdmin = !!user?.isAdmin;

  const [page, setPageState] = useState(() => sessionStorage.getItem(PAGE_KEY) || null);
  const [query, setQuery] = useState('');
  const [fxTab, setFxTab] = useState('header');
  const [linksOpen, setLinksOpen] = useState(() => !localStorage.getItem('token')); // open for visitors; tucked away for signed-in people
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
  const searchRef = useRef(null);
  const bodyRef = useRef(null);
  const titleRef = useRef(null);

  const setPage = (key) => {
    setPageState(key);
    setQuery('');
    if (key) sessionStorage.setItem(PAGE_KEY, key); else sessionStorage.removeItem(PAGE_KEY);
    bodyRef.current?.scrollTo(0, 0);
  };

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
      setTickerTitle(res.data.ticker_title || siteDefault('ticker_title', DEFAULT_TICKER_TITLE));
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
    if (page === 'feeds') loadFeeds().catch(err => fail(err, 'Failed to load feeds'));
    if (page === 'log') loadLogs().catch(err => fail(err, 'Failed to load log'));
  }, [page, globalCounterId]);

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
    <div className="sticky-actions">
      <button className="save-btn" onClick={handleSaveSettings} disabled={loading}>
        {loading ? 'SAVING...' : '✓ SAVE CHANGES'}
      </button>
    </div>
  );

  // While a holiday theme is showing, the theme picker marks your own pick
  const baseThemeId = allThemes.find(t => t.name === currentTheme?.base_theme)?.id ?? currentTheme?.id;
  const baseThemeName = currentTheme?.base_theme || currentTheme?.name;

  const sections = [
    {
      key: 'count', icon: '🔢', label: 'Count & Reset', group: 'Tracker', show: canEdit || canReset,
      desc: say('Days since or days until, the start date, and logging incidents'),
      keywords: 'days until countdown since start date reset log incident midnight clear target rollover time changes ticks over 6 am',
      summary: (countdown ? `${countUnit === 'hours' ? 'Hours' : 'Days'} until · ${shortDate(countdown.target_date)}` : say(`${countUnit === 'hours' ? 'Hours' : 'Days'} since the last incident`)),
      render: () => (
        <>
          {canEdit && (
            <div className="card-block">
              <h4 className="block-title">How it counts</h4>
              <CountModePanel counterId="global" current={{ ...(countdown || {}), count_unit: countUnit }} fallbackLabel={incidentType} onSaved={onSettingsSave} flash={flash} fail={fail} />
            </div>
          )}
          {canEdit && (
            <div className="card-block">
              <h4 className="block-title">When the number changes</h4>
              <RolloverPanel flash={flash} fail={fail} />
            </div>
          )}
          {canReset && (countdown ? (
            <div className="card-block muted">
              <h4 className="block-title">{say('Incidents')}</h4>
              <p className="api-hint">{say('Logging incidents and the start date apply when counting days since. Switch back to Days Since to use them.')}</p>
            </div>
          ) : (
            <>
              <div className="card-block">
                <h4 className="block-title">{say('Log an incident')}</h4>
                <button className="reset-btn danger" onClick={onOpenReset} disabled={loading}>🚨 {say('LOG INCIDENT (RESET TO 0)')}</button>
              </div>
              <div className="card-block">
                <h4 className="block-title">Start date</h4>
                <StartDatePanel counterId="global" name="the main tracker" flash={flash} fail={fail} />
              </div>
              {isAdmin && (
                <details className="card-block danger-zone">
                  <summary>Danger zone</summary>
                  <button className="reset-btn" onClick={handleResetToMidnight} disabled={loading}>🕛 RESET TO MIDNIGHT</button>
                  <button className="reset-btn" onClick={handleClearCounter} disabled={loading}>🧹 CLEAR (START FRESH)</button>
                </details>
              )}
            </>
          ))}
        </>
      )
    },
    {
      key: 'general', icon: '📝', label: 'Title & Text', group: 'Tracker', show: canEdit,
      desc: 'Title, subtitle, tracker type, text size, time zone',
      keywords: 'name title subtitle type incident font size timezone time zone pulse background',
      summary: String(trackerName || '').replace(/\p{Extended_Pictographic}️?/gu, '').trim(),
      render: () => (
        <>
          <div className="settings-group">
            <label>Tracker title</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} disabled={loading} />
          </div>
          <div className="settings-group">
            <label>Subtitle</label>
            <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} disabled={loading} />
          </div>
          <div className="settings-group">
            <label>Tracker type</label>
            <input type="text" value={incident} onChange={(e) => setIncident(e.target.value)} disabled={loading} />
            <div className="api-hint">Shown under the number: "Days since last …"</div>
          </div>
          <div className="settings-group">
            <label>Type text size: {fontSize}em</label>
            <input type="range" min="1" max="4" step="0.5" value={fontSize} onChange={(e) => setFontSize(e.target.value)} disabled={loading} />
          </div>
          <div className="settings-group">
            <label>Time zone</label>
            <select value={tz} onChange={(e) => setTz(e.target.value)} disabled={loading}>
              {TIMEZONES.map(z => <option key={z} value={z}>{z}</option>)}
            </select>
          </div>
          <label className="switch-row">
            <input type="checkbox" checked={bgPulse} onChange={(e) => setBgPulse(e.target.checked)} disabled={loading} />
            <span className="switch" aria-hidden="true" />
            <span><strong>Background pulse</strong></span>
          </label>
          {saveButton}
        </>
      )
    },
    {
      key: 'trackers', icon: '📊', label: 'My Trackers', group: 'Tracker', show: !!user,
      desc: 'Shared trackers you own or belong to',
      keywords: 'shared tracker create people members api keys countdown',
      summary: 'Create and manage shared trackers',
      render: () => <MyTrackers themes={allThemes} user={user} flash={flash} fail={fail} />
    },
    {
      key: 'theme', icon: '🎨', label: 'Theme', group: 'Look & Feel', show: canEdit,
      desc: 'Colors for the whole page, with optional random rotation',
      keywords: 'colors colours theme random rotation shuffle palette',
      summary: `${baseThemeName || 'Theme'}${rotation?.enabled ? ' · random' : ''}${currentTheme?.holiday ? ` · ${currentTheme.holiday.emoji} holiday` : ''}`,
      render: () => (
        <>
          {currentTheme?.holiday && (
            <div className="notice">
              {currentTheme.holiday.emoji} <strong>{currentTheme.holiday.name}</strong>: {currentTheme.holiday_colors
                ? <>holiday colors are blended into {baseThemeName} until {shortDate(currentTheme.holiday.end)}.</>
                : <>holiday mode is on until {shortDate(currentTheme.holiday.end)}: {baseThemeName} keeps its colors, with the holiday's effect.</>}{' '}
              <button type="button" className="link-btn" onClick={() => setPage('holidays')}>Holiday settings</button>
            </div>
          )}
          <ThemeRotation rotation={rotation} themes={allThemes} onChanged={onRotationChange} flash={flash} fail={fail} />
          <ThemePicker themes={allThemes} activeId={baseThemeId} onPick={t => onThemeChange(t.name)} />
        </>
      )
    },
    {
      key: 'effects', icon: '✨', label: 'Effects', group: 'Look & Feel', show: canEdit,
      desc: 'Header animation, title wording and icons, page background',
      keywords: 'header animation lightning title wording icons emoji background matrix rain snow holiday',
      summary: `${labelOf(HEADER_EFFECTS, headerEffect)} · ${labelOf(BACKGROUND_EFFECTS, background || DEFAULT_BACKGROUND)}`,
      render: () => (
        <>
          <div className="tabs" role="tablist">
            {[['header', 'Header'], ['title', 'Title'], ['background', 'Background']].map(([k, l]) => (
              <button key={k} role="tab" aria-selected={fxTab === k} className={fxTab === k ? 'on' : ''} onClick={() => setFxTab(k)}>{l}</button>
            ))}
          </div>
          <p className="api-hint">Click to preview on the page, then save. Colors follow the theme.</p>
          {fxTab === 'header' && (
            <EffectPicker effect={fxNow.effect} level={fxNow.level} onPick={(effect, level) => pickFx({ effect, level })} disabled={loading} />
          )}
          {fxTab === 'title' && (
            <>
              <label className="tracker-sub-label">Wording</label>
              <EffectPicker options={TITLE_STYLES} defaultId={DEFAULT_TITLE_STYLE} levels={false} effect={fxNow.titleStyle} onPick={(v) => pickFx({ titleStyle: v })} disabled={loading} />
              <label className="tracker-sub-label">Icons</label>
              <EffectPicker options={TITLE_ICON_MODES} defaultId={DEFAULT_TITLE_ICONS} levels={false} showGroups={false} effect={fxNow.titleIcons} onPick={(v) => pickFx({ titleIcons: v })} disabled={loading} />
            </>
          )}
          {fxTab === 'background' && (
            <EffectPicker options={BACKGROUND_EFFECTS} defaultId={DEFAULT_BACKGROUND} effect={fxNow.background} level={fxNow.backgroundLevel} onPick={(b, l) => pickFx({ background: b, backgroundLevel: l })} disabled={loading} />
          )}
          {fxPick && (
            <div className="sticky-actions">
              <span className="unsaved-dot">Previewing — not saved</span>
              <div className="pw-row">
                <button type="button" onClick={cancelEffect} disabled={loading}>✕ Cancel</button>
                <button type="button" className="primary" onClick={saveEffect} disabled={loading}>✓ Save</button>
              </div>
            </div>
          )}
        </>
      )
    },
    {
      key: 'holidays', icon: '🎁', label: 'Holidays', group: 'Look & Feel', show: canEdit,
      desc: 'Holiday mode and which holidays to use',
      keywords: 'holiday christmas halloween hanukkah diwali new year valentine easter pride thanksgiving kwanzaa lunar calendar',
      summary: holiday ? `${holiday.emoji} ${holiday.name} is on now` : 'Holiday mode and calendar',
      render: () => <HolidaysPanel onChanged={onRotationChange} flash={flash} fail={fail} onOpenEffects={() => setPage('effects')} />
    },
    {
      key: 'ticker', icon: '📡', label: 'Ticker', group: 'Look & Feel', show: canEdit,
      desc: 'The scrolling feed at the bottom',
      keywords: 'ticker scrolling feed speed name',
      summary: `${tickerTitle || siteDefault('ticker_title', DEFAULT_TICKER_TITLE)} · ${tickerSpeed}%`,
      render: () => (
        <>
          <div className="settings-group">
            <label>Name</label>
            <input type="text" value={tickerTitle} maxLength={MAX_TICKER_TITLE} placeholder={siteDefault('ticker_title', DEFAULT_TICKER_TITLE)} onChange={(e) => setTickerTitle(e.target.value)} disabled={loading} />
            <div className="api-hint">Shown above the scrolling feed. Leave blank for "{siteDefault('ticker_title', DEFAULT_TICKER_TITLE)}".</div>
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
      key: 'feeds', icon: '🔗', label: 'Feeds', group: 'Content', show: canEdit,
      desc: 'Sources for the ticker',
      keywords: 'feeds sources rss ticker',
      summary: 'Ticker sources',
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
      key: 'alltrackers', icon: '🗂️', label: 'All Trackers', group: 'Admin', show: isAdmin,
      desc: 'Every tracker on the site: turn off or delete',
      keywords: 'all trackers disable turn off delete limit',
      summary: 'Turn off or delete any tracker',
      render: () => <AllTrackersPanel flash={flash} fail={fail} />
    },
    {
      key: 'users', icon: '👥', label: 'Users', group: 'Admin', show: isAdmin,
      desc: 'Accounts and what they can do',
      keywords: 'users accounts permissions roles password admin',
      summary: 'Accounts and permissions',
      render: () => <UsersPanel me={user} flash={flash} fail={fail} />
    },
    {
      key: 'tokens', icon: '🔑', label: 'API Tokens', group: 'Admin', show: isAdmin,
      desc: 'Every API key on the site',
      keywords: 'api keys tokens slack mcp',
      summary: 'All API keys',
      render: () => <AdminTokensPanel fail={fail} />
    },
    {
      key: 'endpoints', icon: '🔌', label: 'Endpoints', group: 'Admin', show: isAdmin,
      desc: 'URLs for integrations',
      keywords: 'endpoints urls api integration',
      summary: 'Integration URLs',
      render: () => <EndpointsPanel fail={fail} />
    },
    {
      key: 'database', icon: '🗄️', label: 'Database', group: 'Admin', show: isAdmin,
      desc: 'Backups, restore and storage location',
      keywords: 'database backup restore storage',
      summary: 'Backups and restore',
      render: () => <DatabasePanel flash={flash} fail={fail} />
    },
    {
      key: 'export', icon: '📤', label: say('Export Incidents'), group: 'Admin', show: isAdmin,
      desc: say('Download incident history as CSV or JSON'),
      keywords: 'export download csv json spreadsheet excel incidents history report',
      summary: 'CSV or JSON download',
      render: () => <ExportPanel flash={flash} fail={fail} />
    },
    {
      key: 'log', icon: '📋', label: 'Activity Log', group: 'Admin', show: isAdmin,
      desc: 'Every action and failed sign-in',
      keywords: 'log activity audit failed logins actions',
      summary: 'Actions and failed sign-ins',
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
    },
    {
      key: 'account', icon: '🔐', label: 'My Account', group: 'Account', show: !!user,
      desc: 'Your password',
      keywords: 'account password change me',
      summary: user ? `Signed in as ${user.username}` : '',
      render: () => <AccountPanel user={user} flash={flash} fail={fail} />
    }
  ].filter(s => s.show);

  const current = sections.find(s => s.key === page) || null;
  // A saved page that no longer applies (signed out, other tracker) falls back to home
  useEffect(() => { if (page && !current) setPage(null); }, [page, current]);
  useEffect(() => { if (current) titleRef.current?.focus(); }, [current?.key]);

  const q = query.trim().toLowerCase();
  const results = q ? sections.filter(s => `${s.label} ${s.desc} ${s.keywords} ${s.group}`.toLowerCase().includes(q)) : [];

  // Esc goes back a page; "/" jumps to search
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (e.key === 'Escape' && current && !typing) { e.preventDefault(); setPage(null); }
      if (e.key === '/' && !typing && !current) { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, current?.key]);

  const row = (s) => (
    <button key={s.key} className="nav-row" onClick={() => setPage(s.key)}>
      <span className="nav-icon" aria-hidden="true">{s.icon}</span>
      <span className="nav-text">
        <span className="nav-label">{s.label}</span>
        {s.summary && <span className="nav-summary">{s.summary}</span>}
      </span>
      <span className="nav-chevron" aria-hidden="true">›</span>
    </button>
  );

  const role = isAdmin ? 'Admin' : user?.canEditSettings ? 'Editor' : user ? 'Signed in' : 'Visitor';

  return (
    <>
    {open && <div className="sidebar-backdrop" onClick={onClose} />}
    <aside className={`admin-sidebar ${open ? 'open' : ''}`} aria-label="Menu">
      <div className="sidebar-header">
        {current ? (
          <>
            <button className="back-btn" onClick={() => setPage(null)} aria-label="Back to menu">‹ Menu</button>
            <h2 ref={titleRef} tabIndex={-1}><span aria-hidden="true">{current.icon}</span> {current.label}</h2>
            <p className="page-desc">{current.desc}</p>
          </>
        ) : (
          <>
            <div className="header-line">
              <h2>⚙️ {user ? 'SETTINGS' : 'MENU'}</h2>
              <span className={`role-chip ${isAdmin ? 'admin' : ''}`}>{role}</span>
            </div>
            <p className="page-desc">{publicTracker ? `On ${publicTracker.name}` : 'Main tracker'}</p>
            {sections.length > 3 && (
              <div className="search-box">
                <span aria-hidden="true">⌕</span>
                <input
                  ref={searchRef}
                  type="search"
                  placeholder="Search settings  ( / )"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && results[0]) setPage(results[0].key); if (e.key === 'Escape') setQuery(''); }}
                  aria-label="Search settings"
                />
              </div>
            )}
          </>
        )}
      </div>

      {error && <div className="sidebar-error" role="alert">{error}</div>}
      {successMsg && <div className="sidebar-success" role="status">{successMsg}</div>}

      <div className="sidebar-nav" ref={bodyRef}>
        {current ? (
          <div className="page-body" key={current.key}>{current.render()}</div>
        ) : q ? (
          <div className="nav-group">
            <div className="nav-group-label">{results.length ? `Results for "${query.trim()}"` : `Nothing matches "${query.trim()}"`}</div>
            {results.map(row)}
          </div>
        ) : (
          <>
            <div className="quick-actions">
              <button className="quick-btn" onClick={onOpenHistory}><span aria-hidden="true">📋</span> History</button>
              {canReset && !countdown && <button className="quick-btn danger" onClick={onOpenReset}><span aria-hidden="true">🚨</span> {say('Log incident')}</button>}
              {publicTracker && <a className="quick-btn" href="/"><span aria-hidden="true">🏠</span> Main tracker</a>}
            </div>

            <div className="nav-group">
              <button className="nav-group-label toggle" onClick={() => setLinksOpen(o => !o)} aria-expanded={linksOpen}>
                <span>Links{links?.length ? ` · ${links.length}` : ''}</span><span aria-hidden="true">{linksOpen ? '▾' : '▸'}</span>
              </button>
              {linksOpen && (
                <div className="links-card">
                  <LinksPanel links={links || []} canEdit={isAdmin && onMain} onSaved={onSettingsSave} flash={flash} fail={fail} />
                </div>
              )}
            </div>

            {GROUPS.map(g => {
              const list = sections.filter(s => s.group === g);
              return list.length > 0 && (
                <div key={g} className="nav-group">
                  <div className="nav-group-label">{g}</div>
                  <div className="nav-card">{list.map(row)}</div>
                </div>
              );
            })}
          </>
        )}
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
    </aside>
    </>
  );
}
