import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import GlobalCounter from './components/GlobalCounter';
import AuthPanel from './components/AuthPanel';
import SecurityTicker, { DEFAULT_TICKER_TITLE } from './components/SecurityTicker';
import { setSiteConfig, siteDefault } from './siteConfig';
import { readableTheme } from './contrast';
import ResetReasonDialog from './components/ResetReasonDialog';
import AdminSidebar from './components/AdminSidebar';
import HistoryPage from './components/HistoryPage';
import MatrixRain from './components/MatrixRain';
import ElectricBolts from './components/ElectricBolts';
import { TitleText, resolveTitleStyle, effectIcons, DEFAULT_TITLE_STYLE, DEFAULT_TITLE_ICONS } from './components/TitleStyles';
import { setPlaceTheme, usePlace } from './places';
import HeaderEffect, { resolveEffect, resolveBackground, setHolidayDay, setHolidayTint, DEFAULT_HEADER_EFFECT, DEFAULT_BACKGROUND } from './components/HeaderEffects';

// Pull a leading/trailing emoji (like ⚠️) off the title so it can sit beside the text instead of wrapping
const EMOJI = '(\\p{Extended_Pictographic}\\uFE0F?)';
const splitTitle = (title) => {
  const m = String(title || '').match(new RegExp(`^${EMOJI}?\\s*(.*?)\\s*${EMOJI}?$`, 'u'));
  return m ? { left: m[1] || '', text: m[2], right: m[3] || '' } : { left: '', text: title, right: '' };
};

// Shared tracker pages live at /t/<slug>
const PUBLIC_SLUG = (window.location.pathname.match(/^\/t\/([a-z0-9-]+)\/?$/i) || [])[1] || null;

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState(null);
  const [allThemes, setAllThemes] = useState([]);
  const [showAuthPanel, setShowAuthPanel] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [currentCounterId, setCurrentCounterId] = useState(null);
  const [userIp, setUserIp] = useState('');
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const isDesktop = () => window.innerWidth > 768;
  // Signed-in users get the panel open on desktop; visitors start with just the gear
  const [panelOpen, setPanelOpenState] = useState(
    () => isDesktop() && !!localStorage.getItem('token') && localStorage.getItem('panelOpen') !== 'false'
  );
  const [publicTracker, setPublicTracker] = useState(null);
  const [publicMissing, setPublicMissing] = useState(false);
  const setPanelOpen = (open) => {
    setPanelOpenState(open);
    if (isDesktop()) localStorage.setItem('panelOpen', String(open));
  };
  // Blank until the settings load, so a site never flashes another install's wording
  const [trackerName, setTrackerName] = useState('');
  const [trackerSubtitle, setTrackerSubtitle] = useState('');
  const [incidentType, setIncidentType] = useState('');
  const [incidentFontSize, setIncidentFontSize] = useState(2);
  const [timezone, setTimezone] = useState('America/New_York');
  const [backgroundPulseEnabled, setBackgroundPulseEnabled] = useState(true);
  const [links, setLinks] = useState([]);
  const [tickerTitle, setTickerTitle] = useState('');
  const [headerEffect, setHeaderEffect] = useState(DEFAULT_HEADER_EFFECT);
  const [headerLevel, setHeaderLevel] = useState('normal');
  const [background, setBackground] = useState(DEFAULT_BACKGROUND);
  const [titleStyle, setTitleStyle] = useState(DEFAULT_TITLE_STYLE);
  const [titleIcons, setTitleIcons] = useState(DEFAULT_TITLE_ICONS);
  const [backgroundLevel, setBackgroundLevel] = useState('normal');
  const [effectPreview, setEffectPreview] = useState(null); // live preview while choosing in settings
  const [days, setDays] = useState(null); // for Streak Mood
  const [footerText, setFooterText] = useState(''); // admins only
  const [sourceUrl, setSourceUrl] = useState(''); // admins only
  const [rotation, setRotation] = useState({ enabled: false, minutes: 60, pool: 'all' });
  const [siteHoliday, setSiteHoliday] = useState(null); // today's holiday, if one is on
  const [holidayFlags, setHolidayFlags] = useState({ mode: false, colors: false }); // main tracker's holiday mode
  const [countUnit, setCountUnit] = useState('days'); // main tracker's days/hours toggle
  const [countMode, setCountMode] = useState(null); // main tracker's count mode, from the counter

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('isAdmin');
    delete axios.defaults.headers.common.Authorization;
    setToken(null);
    setUser(null);
  };

  // Keep the floating gear just above the ticker on every screen: the ticker and footer change
  // height with the screen size (and a long ticker name), so measure where the ticker starts
  useEffect(() => {
    const ticker = document.querySelector('.security-ticker');
    if (!ticker) return;
    const place = () => {
      const fromBottom = Math.max(0, window.innerHeight - ticker.getBoundingClientRect().top);
      document.documentElement.style.setProperty('--ticker-offset', `${Math.round(fromBottom)}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(ticker);
    ro.observe(document.body);
    window.addEventListener('resize', place);
    return () => { ro.disconnect(); window.removeEventListener('resize', place); };
  }, [settingsLoaded]);

  // Attach the token to every request and drop the session when the server rejects it
  useEffect(() => {
    if (token) axios.defaults.headers.common.Authorization = `Bearer ${token}`;
    const id = axios.interceptors.response.use(
      res => res,
      err => {
        if (err.response?.status === 401 && token) handleLogout();
        return Promise.reject(err);
      }
    );
    return () => axios.interceptors.response.eject(id);
  }, [token]);

  // Restore who is logged in after a page refresh
  useEffect(() => {
    if (!token) return;
    axios.get('/api/me').then(res => {
      const { token: renewed, ...me } = res.data;
      setUser(me);
      // Slide the 30-day session forward on each visit
      if (renewed) {
        localStorage.setItem('token', renewed);
        axios.defaults.headers.common.Authorization = `Bearer ${renewed}`;
      }
    }).catch(() => {});
    axios.get('/api/user-ip').then(res => setUserIp(res.data.ip)).catch(() => {});
  }, [token]);

  const loadSettings = async () => {
    try {
      const { data } = await axios.get('/api/global-settings');
      setSiteConfig(data);
      setTrackerName(data.tracker_name || siteDefault('tracker_name'));
      setTrackerSubtitle(data.tracker_subtitle || siteDefault('tracker_subtitle'));
      setIncidentType(data.incident_type || siteDefault('incident_type'));
      setIncidentFontSize(data.incident_font_size || 2);
      setTimezone(data.timezone || 'America/New_York');
      setBackgroundPulseEnabled(!!data.background_pulse_enabled);
      setLinks(Array.isArray(data.links) ? data.links : []);
      setTickerTitle(data.ticker_title || siteDefault('ticker_title', DEFAULT_TICKER_TITLE));
      setHeaderEffect(data.header_effect || DEFAULT_HEADER_EFFECT);
      setHeaderLevel(data.header_effect_level || 'normal');
      setBackground(data.background_effect || DEFAULT_BACKGROUND);
      setTitleStyle(data.title_style || DEFAULT_TITLE_STYLE);
      setTitleIcons(data.title_icons || DEFAULT_TITLE_ICONS);
      setBackgroundLevel(data.background_effect_level || 'normal');
      setEffectPreview(null);
      setSiteConfig(data);
      setFooterText(data.footer_text || '');
      setSourceUrl(data.source_url || '');
      setSiteHoliday(data.holiday || null);
      setHolidayFlags({ mode: !!data.holiday_themes, colors: !!data.holiday_colors });
      setRotation({
        enabled: !!data.theme_rotate_enabled,
        minutes: data.theme_rotate_minutes || 60,
        pool: data.theme_rotate_pool || 'all'
      });
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setSettingsLoaded(true);
    }
  };

  const loadTheme = async () => {
    try {
      const res = await axios.get('/api/global-theme');
      setTheme(res.data);
    } catch (err) {
      console.error('Failed to load theme:', err);
    }
  };

  // Reload on sign-in and sign-out: some settings (footer, source link) are only sent to admins
  useEffect(() => { loadSettings(); }, [token]);

  useEffect(() => {
    loadTheme();
    axios.get('/api/themes').then(res => setAllThemes(res.data)).catch(() => {});
  }, []);

  // While random rotation is on, keep checking so every open screen follows the switch
  useEffect(() => {
    if (!rotation.enabled) return;
    const id = setInterval(loadTheme, 30 * 1000);
    return () => clearInterval(id);
  }, [rotation.enabled]);

  useEffect(() => {
    if (!PUBLIC_SLUG) return;
    axios.get(`/api/t/${PUBLIC_SLUG}`)
      .then(res => setPublicTracker(res.data))
      .catch(() => setPublicMissing(true));
  }, [token]);

  // A shared tracker brings its own title, links and (optionally) theme
  const view = publicTracker ? {
    title: publicTracker.name,
    subtitle: publicTracker.subtitle,
    incident: publicTracker.incident_type,
    links: publicTracker.links || [],
    theme: publicTracker.theme || theme,
    counterId: publicTracker.id
  } : {
    title: trackerName,
    subtitle: trackerSubtitle,
    incident: incidentType,
    links,
    theme,
    counterId: null
  };

  useEffect(() => {
    const site = siteDefault('page_title', 'Tracker');
    document.title = PUBLIC_SLUG && publicTracker ? `${publicTracker.name} · ${site}` : site;
  }, [publicTracker, settingsLoaded]);

  useEffect(() => {
    const theme = readableTheme(view.theme); // text colors nudged until they're easy to read
    if (!theme) return;
    const vars = {
      '--primary-color': theme.primary_color,
      '--secondary-color': theme.secondary_color,
      '--background-color': theme.background_color,
      '--accent-color': theme.accent_color,
      '--text-color': theme.text_color,
      '--danger-color': theme.danger_color
    };
    for (const [name, value] of Object.entries(vars)) {
      if (value) document.documentElement.style.setProperty(name, value);
    }
  }, [view.theme]);

  // A US state or country theme: its flag and fun things (Place Flag effect, title icons)
  useEffect(() => { setPlaceTheme(view.theme?.name); }, [view.theme?.name]);
  const place = usePlace();

  // Today's holiday (for the Holiday Calendar effect, and the candles on the menorah and kinara)
  const holiday = publicTracker ? publicTracker.holiday : siteHoliday;
  useEffect(() => { setHolidayDay(holiday); }, [holiday?.id, holiday?.day, JSON.stringify(holiday?.joined || null)]);
  // Holiday mode: during a holiday the header effect becomes the holiday's. The theme stays unless
  // "Use holiday colors" is on; without it the holiday effects are drawn in the theme's colors.
  const holidayMode = !!holiday && (publicTracker ? !!publicTracker.holiday_theme_active : holidayFlags.mode);
  const holidayColors = holidayMode && (publicTracker ? !!publicTracker.holiday_colors : holidayFlags.colors);
  useEffect(() => { setHolidayTint(holidayMode && !holidayColors); }, [holidayMode, holidayColors]);

  // A shared tracker can pick its own header effect; otherwise the main tracker's applies
  const fx = (() => {
    const chosen = effectPreview?.effect || (holidayMode ? 'holiday' : null) || (publicTracker ? publicTracker.header_effect : headerEffect) || DEFAULT_HEADER_EFFECT;
    const level = effectPreview?.level || (publicTracker ? publicTracker.header_effect_level : headerLevel) || 'normal';
    return { ...resolveEffect(chosen, days, view.theme, holiday), level };
  })();
  const bg = (() => {
    const chosen = effectPreview?.background || (publicTracker ? publicTracker.background_effect : background) || DEFAULT_BACKGROUND;
    const level = effectPreview?.backgroundLevel || (publicTracker ? publicTracker.background_effect_level : backgroundLevel) || 'normal';
    return { actual: resolveBackground(chosen, days, view.theme, holiday), level };
  })();
  // Title wording style and the icons beside it
  const titleLook = (() => {
    const style = effectPreview?.titleStyle || (publicTracker ? publicTracker.title_style : titleStyle) || DEFAULT_TITLE_STYLE;
    const icons = effectPreview?.titleIcons || (publicTracker ? publicTracker.title_icons : titleIcons) || DEFAULT_TITLE_ICONS;
    return { style: resolveTitleStyle(style, fx.actual), icons };
  })();

  const openHistory = () => {
    if (!isDesktop()) setPanelOpen(false);
    if (view.counterId) {
      setCurrentCounterId(view.counterId);
      setShowHistory(true);
    } else {
      openForGlobal(setShowHistory);
    }
  };

  const openForGlobal = async (setter) => {
    try {
      const res = await axios.get('/api/global-counter');
      setCurrentCounterId(res.data.id);
      setter(true);
    } catch (err) {
      console.error('Failed to load global counter:', err);
    }
  };

  const handleResetConfirm = async (reason) => {
    if (!currentCounterId) return;
    try {
      await axios.post(`/api/counter/${currentCounterId}/reset`, { reason: reason || '' });
      setShowResetDialog(false);
    } catch (err) {
      alert('Reset failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleLogin = (loginToken, sessionUser, ip) => {
    localStorage.setItem('token', loginToken);
    localStorage.removeItem('isAdmin');
    axios.defaults.headers.common.Authorization = `Bearer ${loginToken}`;
    setToken(loginToken);
    setUser(sessionUser);
    if (ip) setUserIp(ip);
    setShowAuthPanel(false);
  };

  const handleThemeChange = async (themeName) => {
    try {
      await axios.post('/api/global-theme', { themeName });
      await loadTheme();
    } catch (err) {
      alert('Theme change failed: ' + (err.response?.data?.error || err.message));
    }
  };

  // The gear menu is there for everyone; what's inside depends on the account
  const showSidebar = settingsLoaded && (!token || !!user);
  const sidebarDocked = showSidebar && panelOpen;

  return (
    <div className={`app ${backgroundPulseEnabled ? 'pulse-enabled' : ''}`}>
      {bg.actual === 'matrix' && <MatrixRain color={view.theme?.primary_color} />}
      {bg.actual !== 'matrix' && bg.actual !== 'none' && (
        <div className="page-backdrop" aria-hidden="true"><HeaderEffect effect={bg.actual} level={bg.level} className="page-effect" /></div>
      )}

      <div className={`top-bar ${sidebarDocked ? 'with-sidebar' : ''}`}>
        {fx.bolts && <span className="lightning-flash" aria-hidden="true" />}
        {fx.bolts && <ElectricBolts />}
        <HeaderEffect effect={fx.actual} level={fx.level} />
        <div className="title-section">
          {(() => {
            const t = splitTitle(view.title);
            const [left, right] = titleLook.icons === 'effect' ? (fx.actual === 'place' && place?.icons ? place.icons : effectIcons(fx.actual))
              : titleLook.icons === 'title' ? [t.left, t.right] : ['', ''];
            return (
              <div className="title-row">
                {left && <span className="title-icon" aria-hidden="true">{left}</span>}
                <TitleText key={titleLook.style} text={t.text} style={titleLook.style} />
                {right && <span className="title-icon" aria-hidden="true">{right}</span>}
              </div>
            );
          })()}
          {view.subtitle && <p className="subtitle">{view.subtitle}</p>}
        </div>
      </div>

      <div className={`content ${sidebarDocked ? 'with-sidebar' : ''}`}>
        <div className="global-section">
          {PUBLIC_SLUG && publicMissing ? (
            <div className="global-counter card loading">
              [ TRACKER NOT FOUND ]<br /><a href="/" className="status-page-link" style={{ display: 'inline-block', marginTop: 20 }}>🏠 MAIN TRACKER</a>
            </div>
          ) : PUBLIC_SLUG && publicTracker?.disabled && publicTracker.days_since === undefined ? (
            <div className="global-counter card loading tracker-off">
              [ TRACKER TURNED OFF ]
              <div className="tracker-off-reason">{publicTracker.disabled_reason}</div>
              <a href="/" className="status-page-link" style={{ display: 'inline-block', marginTop: 20 }}>🏠 MAIN TRACKER</a>
            </div>
          ) : (!PUBLIC_SLUG || publicTracker) && (
            <>
            {publicTracker?.disabled && <div className="admin-off-banner">⏸ {publicTracker.disabled_reason}. Only admins see the count; turn it back on in ⚙ All Trackers.</div>}
            <GlobalCounter
              source={PUBLIC_SLUG ? `/api/t/${PUBLIC_SLUG}` : '/api/global-counter'}
              onData={c => { setDays(c?.days_since ?? null); if (!PUBLIC_SLUG) { setCountMode(c?.count_mode === 'until' ? c : null); setCountUnit(c?.count_unit === 'hours' ? 'hours' : 'days'); } }}
              incidentType={view.incident}
              incidentFontSize={incidentFontSize}
              timezone={timezone}
              onOpenHistory={openHistory}
            />
            </>
          )}
        </div>
      </div>

      <SecurityTicker title={tickerTitle} />

      {/* One gear opens and closes the menu; it rides along the panel's edge while open */}
      {showSidebar && (
        <button
          className={`panel-toggle ${panelOpen ? 'open' : ''}`}
          onClick={() => setPanelOpen(!panelOpen)}
          aria-label={panelOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={panelOpen}
          title={panelOpen ? 'Close menu' : 'Open menu'}
        >
          {/* Vector gear sized so its teeth reach the ring (an emoji sits off-center and can't take the theme color) */}
          <svg className="gear-icon" viewBox="2.6 2.6 18.8 18.8" aria-hidden="true">
            <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
          </svg>
        </button>
      )}

      {showSidebar && (
        <AdminSidebar
          user={user}
          userIp={userIp}
          currentTheme={theme}
          allThemes={allThemes}
          onThemeChange={handleThemeChange}
          rotation={rotation}
          onRotationChange={async () => { await loadSettings(); await loadTheme(); }}
          trackerName={trackerName}
          trackerSubtitle={trackerSubtitle}
          incidentType={incidentType}
          incidentFontSize={incidentFontSize}
          timezone={timezone}
          backgroundPulseEnabled={backgroundPulseEnabled}
          links={view.links}
          onLogout={handleLogout}
          onSettingsSave={loadSettings}
          headerEffect={headerEffect}
          headerLevel={headerLevel}
          background={background}
          backgroundLevel={backgroundLevel}
          titleStyle={titleStyle}
          titleIcons={titleIcons}
          holiday={siteHoliday}
          countdown={countMode}
          countUnit={countUnit}
          onPreviewEffect={setEffectPreview}
          onOpenReset={() => { if (!isDesktop()) setPanelOpen(false); openForGlobal(setShowResetDialog); }}
          onOpenHistory={openHistory}
          onLogin={() => { if (!isDesktop()) setPanelOpen(false); setShowAuthPanel(true); }}
          publicTracker={publicTracker}
          open={panelOpen}
          onClose={() => setPanelOpen(false)}
        />
      )}

      {showResetDialog && (
        <ResetReasonDialog
          onConfirm={handleResetConfirm}
          onCancel={() => setShowResetDialog(false)}
        />
      )}

      {showHistory && currentCounterId !== null && (
        <HistoryPage
          counterId={currentCounterId}
          token={token}
          onClose={() => setShowHistory(false)}
        />
      )}

      {showAuthPanel && (
        <AuthPanel onLogin={handleLogin} onClose={() => setShowAuthPanel(false)} />
      )}

      <div className={`footer-bar ${sidebarDocked ? 'with-sidebar' : ''}`}>
        <div className="footer-left">
          {footerText}
          {sourceUrl && (
            <>
              {footerText && <span className="footer-sep"> · </span>}
              <a className="source-link" href={sourceUrl} target="_blank" rel="noopener noreferrer" title="Source code on GitHub">⌥ Source on GitHub</a>
            </>
          )}
        </div>
        <div className="footer-right">
          {user && <span className="user-info">👤 {user.username}</span>}
        </div>
      </div>

      <div className="scanlines"></div>
    </div>
  );
}

export default App;
