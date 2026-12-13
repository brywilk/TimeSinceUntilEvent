import { useState, useEffect } from 'react';
import axios from 'axios';
import './GlobalCounter.css';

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
  onData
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
    return () => clearInterval(interval);
  }, [source]);

  if (loading) {
    return <div className="global-counter card loading">[ L O A D I N G . . . ]</div>;
  }

  const days = counter?.days_since ?? 0;
  const record = Math.max(counter?.longest_streak || 0, days);
  const onRecordRun = days > 0 && days >= record;
  const progress = record > 0 ? Math.min(100, Math.round((days / record) * 100)) : 0;
  const critical = days === 0;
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
        <div className="big-number" data-value={days}>{days}</div>
        <div className="counter-caption">
          <span className="unit">{days === 1 ? 'DAY' : 'DAYS'} SINCE LAST</span>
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
        <div className="stat-tile">
          <span className="stat-label">LAST INCIDENT</span>
          <span className="stat-value">{lastReset || 'NEVER'}</span>
        </div>
        {threatLevel && (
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
        )}
      </div>
    </div>
  );
}
