import { useState, useEffect } from 'react';
import axios from 'axios';
import './GlobalCounter.css';
import { useRollover, formatRollover } from '../rollover';
import { siteDefault, getEdition, say } from '../siteConfig';

const TIMEZONE_ABBREV = {
  'America/New_York': 'EST',
  'America/Chicago': 'CST',
  'America/Denver': 'MST',
  'America/Los_Angeles': 'PST',
  'America/Anchorage': 'AKST',
  'Pacific/Honolulu': 'HST',
  'UTC': 'UTC',
  'Europe/London': 'GMT',
  'Europe/Paris': 'CET',
  'Europe/Berlin': 'CET',
  'Asia/Tokyo': 'JST',
  'Asia/Shanghai': 'CST',
  'Australia/Sydney': 'AEDT'
};

// SQLite CURRENT_TIMESTAMP is UTC with no zone marker
const parseUtc = (raw) => new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(raw) ? raw : raw.replace(' ', 'T') + 'Z');

const formatStamp = (raw, tz, withTime = true) => {
  if (!raw) return null;
  const opts = { month: 'short', day: 'numeric', year: 'numeric', timeZone: tz };
  if (withTime) Object.assign(opts, { hour: 'numeric', minute: '2-digit', hour12: true });
  const text = parseUtc(raw).toLocaleString('en-US', opts);
  return withTime ? `${text} ${TIMEZONE_ABBREV[tz] || tz}` : text;
};

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 'S'}`;

export default function GlobalCounter({
  source = '/api/global-counter',
  incidentType,
  incidentFontSize,
  timezone,
  onData,
  onOpenHistory
}) {
  const [counter, setCounter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [threatLevel, setThreatLevel] = useState(null);
  const tz = timezone || 'America/New_York';

  useEffect(() => {
    // Recheck every 5 minutes, or every 30 seconds while ISC hasn't answered yet
    let timer;
    const loadThreat = () => axios.get('/api/threat-level')
      .then(res => { setThreatLevel(res.data.level); return res.data.level; })
      .catch(() => 'unknown')
      .then(level => { timer = setTimeout(loadThreat, level === 'unknown' ? 30 * 1000 : 5 * 60 * 1000); });
    loadThreat();
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const loadCounter = () => axios.get(source)
      .then(res => { setCounter(res.data); onData?.(res.data); })
      .catch(err => console.error('Failed to load counter:', err))
      .finally(() => setLoading(false));
    loadCounter();
    const interval = setInterval(loadCounter, 5000);
    window.addEventListener('counter-refresh', loadCounter); // e.g. right after the count mode changes
    return () => { clearInterval(interval); window.removeEventListener('counter-refresh', loadCounter); };
  }, [source]);

  if (loading) {
    return <div className="global-counter card loading">[ L O A D I N G . . . ]</div>;
  }

  if (counter?.count_mode === 'until') {
    return <Countdown counter={counter} label={counter.target_label || incidentType} incidentFontSize={incidentFontSize} threatLevel={threatLevel} />;
  }

  const days = counter?.days_since ?? 0;
  const inHours = counter?.count_unit === 'hours';
  // Hours count live from the last reset (the server's figure is the fallback)
  const hours = counter?.last_reset_time
    ? Math.max(0, Math.floor((Date.now() - parseUtc(counter.last_reset_time)) / 3600000))
    : counter?.hours_since ?? days * 24;
  const shown = inHours ? hours : days;
  const record = Math.max(counter?.longest_streak || 0, days);
  const onRecordRun = days > 0 && days >= record;
  const progress = record > 0 ? Math.min(100, Math.round((days / record) * 100)) : 0;
  const critical = inHours ? hours === 0 : days === 0;
  const lastReset = formatStamp(counter?.last_reset_time, tz);
  const recordEnded = !onRecordRun && formatStamp(counter?.longest_streak_ended, tz, false);

  return (
    <div className={`global-counter card ${critical ? 'is-critical' : ''}`}>
      <span className="hud-corner tl" /><span className="hud-corner tr" />
      <span className="hud-corner bl" /><span className="hud-corner br" />

      <div className={`record-banner ${onRecordRun ? 'live' : ''}`}>
        <span className="record-icon">🏆</span>
        <span className="record-label">LONGEST STREAK</span>
        <span className="record-value">{plural(record, 'DAY')}</span>
        <span className="record-note">
          {onRecordRun ? '◆ RECORD RUN IN PROGRESS' : recordEnded ? `ended ${recordEnded}` : 'no record yet'}
        </span>
      </div>

      <div className="counter-display">
        <div className={`big-number ${String(shown).length > 3 ? 'is-long' : ''}`} data-value={shown}>{shown}</div>
        <div className="counter-caption">
          <span className="unit">{inHours ? (hours === 1 ? 'HOUR' : 'HOURS') : (days === 1 ? 'DAY' : 'DAYS')} SINCE LAST</span>
          <span className="incident-label" style={{ fontSize: `${incidentFontSize}em` }}>{incidentType}</span>
        </div>
      </div>

      <div className="record-progress" title={`${days} of ${record} days`}>
        <div className="record-progress-track">
          <div className="record-progress-fill" style={{ width: `${onRecordRun ? 100 : progress}%` }} />
        </div>
        <div className="record-progress-text">
          {record === 0
            ? 'THE CLOCK IS RUNNING'
            : onRecordRun
              ? 'NEW RECORD — KEEP IT GOING'
              : `${plural(record - days + 1, 'DAY')} TO A NEW RECORD`}
        </div>
      </div>

      <div className="stat-tiles">
        {/* Click the last incident to see it and the ones before it */}
        {lastReset && onOpenHistory ? (
          <button type="button" className="stat-tile stat-tile-link" onClick={onOpenHistory} title={say('See this incident and past ones')}>
            <span className="stat-label">{siteDefault('last_label', 'LAST INCIDENT')} <span className="stat-more" aria-hidden="true">HISTORY ›</span></span>
            <span className="stat-value">{lastReset}</span>
          </button>
        ) : (
          <div className="stat-tile">
            <span className="stat-label">{siteDefault('last_label', 'LAST INCIDENT')}</span>
            <span className="stat-value">{lastReset || 'NEVER'}</span>
          </div>
        )}
        {getEdition() === 'security' && <ThreatTile level={threatLevel} />}
      </div>
    </div>
  );
}

// Counting down to a date: the number of days left (the target day arrives at the rollover time)
function Countdown({ counter, label, incidentFontSize, threatLevel }) {
  const rollover = useRollover();
  const inHours = counter.count_unit === 'hours';
  const { target_status: status } = counter;
  const until = (inHours ? counter.hours_until : counter.days_until) ?? 0;
  const past = (inHours ? counter.hours_past : counter.days_past) ?? 0;
  const total = inHours ? counter.countdown_total_hours : counter.countdown_total;
  const U = (n) => inHours ? (n === 1 ? 'HOUR' : 'HOURS') : (n === 1 ? 'DAY' : 'DAYS');
  const target = new Date(`${counter.target_date}T12:00:00`);
  const longDate = target.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
  const number = status === 'passed' ? past : until;
  const done = total ? Math.min(100, Math.round(((total - until) / total) * 100)) : status === 'ahead' ? 0 : 100;
  return (
    <div className={`global-counter card is-countdown ${status === 'today' ? 'is-today' : ''}`}>
      <span className="hud-corner tl" /><span className="hud-corner tr" />
      <span className="hud-corner bl" /><span className="hud-corner br" />

      <div className={`record-banner ${status === 'today' ? 'live' : ''}`}>
        <span className="record-icon">{status === 'today' ? '🎉' : status === 'passed' ? '🏁' : '🎯'}</span>
        <span className="record-label">COUNTDOWN</span>
        <span className="record-value">{longDate}</span>
        <span className="record-note">{status === 'ahead' ? `rolls over at ${formatRollover(rollover)}` : status === 'today' ? 'it\'s here' : 'date reached'}</span>
      </div>

      <div className="counter-display">
        <div className={`big-number ${String(number).length > 3 ? 'is-long' : ''}`} data-value={number}>{number}</div>
        <div className="counter-caption">
          <span className="unit">
            {status === 'ahead' ? `${U(until)} UNTIL` : status === 'today' ? 'TODAY IS' : `${U(past)} SINCE`}
          </span>
          <span className="incident-label" style={{ fontSize: `${incidentFontSize}em` }}>{label}</span>
        </div>
      </div>

      <div className="record-progress" title={total ? `${total - until} of ${total} ${U(2).toLowerCase()}` : undefined}>
        <div className="record-progress-track">
          <div className="record-progress-fill" style={{ width: `${done}%` }} />
        </div>
        <div className="record-progress-text">
          {status === 'ahead' ? (until === 1 ? `LAST ${U(1)} TO GO` : `${until} ${U(until)} TO GO`) : status === 'today' ? 'TODAY\'S THE DAY' : 'COUNTDOWN COMPLETE'}
        </div>
      </div>

      <div className="stat-tiles">
        <div className="stat-tile">
          <span className="stat-label">TARGET DATE</span>
          <span className="stat-value">{longDate}</span>
        </div>
        {getEdition() === 'security' && <ThreatTile level={threatLevel} />}
      </div>
    </div>
  );
}

function ThreatTile({ level: threatLevel }) {
  if (!threatLevel) return null;
  return (
          <a
            className={`stat-tile threat-tile threat-${threatLevel}`}
            href="https://isc.sans.edu/"
            target="_blank"
            rel="noopener noreferrer"
            title="SANS Internet Storm Center Infocon"
          >
            <span className="stat-label">SANS ISC THREAT</span>
            <span className="stat-value threat-level"><span className="threat-dot" />{threatLevel === 'unknown' ? 'CHECKING…' : threatLevel.toUpperCase()}</span>
          </a>
  );
}
