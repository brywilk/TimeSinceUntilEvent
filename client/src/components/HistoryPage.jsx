import { useState, useEffect } from 'react';
import axios from 'axios';
import './HistoryPage.css';
import { say } from '../siteConfig';

// SQLite timestamps are UTC with no zone marker
const formatDate = (raw) => {
  if (!raw) return '';
  const date = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(raw) ? raw : raw.replace(' ', 'T') + 'Z');
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function HistoryPage({ counterId, token, onClose, onChanged }) {
  const [data, setData] = useState({ entries: [], periods: [], page: 1, pages: 1, total: 0, can_undo: false, can_clear_record: false, longest_streak: 0 });
  // view: 'all' | 'year' | 'month'; year/month pick the period; page is 1-based
  const [view, setView] = useState({ scope: 'all', year: null, month: null, page: 1 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchHistory = async () => {
    try {
      const params = { page: view.page };
      if (view.scope !== 'all' && view.year) params.year = view.year;
      if (view.scope === 'month' && view.month) params.month = view.month;
      const res = await axios.get(`/api/counter/${counterId}/history`, { params });
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (counterId) fetchHistory();
  }, [counterId, token, view]);

  const act = async (fn, done) => {
    setBusy(true);
    setError('');
    try {
      const res = await fn();
      setNotice(done(res.data));
      await fetchHistory();
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  const undo = (entry) => {
    if (!confirm(`Undo the reset from ${formatDate(entry.reset_at)}?\n\n"${entry.reason || 'No reason'}"\n\nThe entry is removed and the day count goes back to where it was.`)) return;
    act(() => axios.delete(`/api/counter/${counterId}/history/${entry.id}`),
      r => `Reset undone. Counter is back to ${r.days_since} day${r.days_since === 1 ? '' : 's'}.`);
  };

  const clearRecord = () => {
    if (!confirm(`Clear the longest-streak record (${data.longest_streak} days)? It will start over from the current streak.`)) return;
    act(() => axios.post(`/api/counter/${counterId}/streak/clear`), () => 'Longest streak record cleared.');
  };

  const entries = data.entries || [];
  const periods = data.periods || [];                       // newest first
  const years = [...new Set(periods.map(p => p.year))];     // newest first
  const yearCount = (y) => periods.filter(p => p.year === y).reduce((n, p) => n + p.count, 0);
  const monthCount = (y, m) => periods.find(p => p.year === y && p.month === m)?.count || 0;

  const pick = (scope) => {
    const latest = periods[0];
    if (scope === 'all' || !latest) return setView({ scope: 'all', year: null, month: null, page: 1 });
    const year = view.year && years.includes(view.year) ? view.year : latest.year;
    const month = scope === 'month'
      ? (view.month && monthCount(year, view.month) ? view.month : periods.find(p => p.year === year).month)
      : null;
    setView({ scope, year, month, page: 1 });
  };
  // Step to the next period that actually has incidents (older = +1 in the newest-first lists)
  const yearIdx = years.indexOf(view.year);
  const monthIdx = periods.findIndex(p => p.year === view.year && p.month === view.month);
  const stepYear = (d) => { const y = years[yearIdx + d]; if (y) setView({ scope: 'year', year: y, month: null, page: 1 }); };
  const stepMonth = (d) => { const p = periods[monthIdx + d]; if (p) setView({ scope: 'month', year: p.year, month: p.month, page: 1 }); };
  const goPage = (page) => setView(v => ({ ...v, page }));

  const periodLabel = view.scope === 'month' ? `${MONTHS_LONG[view.month - 1]} ${view.year}`
    : view.scope === 'year' ? String(view.year) : 'All time';
  const first = (data.page - 1) * (data.per_page || 10) + 1;
  const last = first + entries.length - 1;

  return (
    <div className="history-overlay" onClick={onClose}>
      <div className="history-modal card" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>✕</button>

        <h2>{say('INCIDENT HISTORY')}</h2>

        {error && <div className="error-message">{error}</div>}
        {notice && <div className="history-notice">{notice}</div>}

        {periods.length > 0 && (
          <div className="history-nav">
            <div className="history-scope" role="tablist" aria-label="Show">
              {[['all', 'All'], ['year', 'By year'], ['month', 'By month']].map(([k, label]) => (
                <button key={k} role="tab" aria-selected={view.scope === k}
                  className={view.scope === k ? 'active' : ''} onClick={() => pick(k)}>{label}</button>
              ))}
            </div>

            {view.scope === 'year' && (
              <>
                <div className="history-stepper">
                  <button onClick={() => stepYear(1)} disabled={yearIdx < 0 || yearIdx >= years.length - 1} aria-label="Previous year">‹</button>
                  <span>{view.year} <small>{yearCount(view.year)} {say(yearCount(view.year) === 1 ? 'incident' : 'incidents')}</small></span>
                  <button onClick={() => stepYear(-1)} disabled={yearIdx <= 0} aria-label="Next year">›</button>
                </div>
                <div className="history-months">
                  {MONTHS.map((m, i) => {
                    const n = monthCount(view.year, i + 1);
                    return (
                      <button key={m} disabled={!n} onClick={() => setView({ scope: 'month', year: view.year, month: i + 1, page: 1 })}
                        title={n ? `${n} in ${MONTHS_LONG[i]}` : `None in ${MONTHS_LONG[i]}`}>
                        {m}{n > 0 && <b>{n}</b>}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {view.scope === 'month' && (
              <div className="history-stepper">
                <button onClick={() => stepMonth(1)} disabled={monthIdx < 0 || monthIdx >= periods.length - 1} aria-label="Previous month">‹</button>
                <span>
                  <button className="link-btn" onClick={() => setView({ scope: 'year', year: view.year, month: null, page: 1 })} title="See the whole year">
                    {MONTHS_LONG[view.month - 1]} {view.year}
                  </button>
                  <small>{monthCount(view.year, view.month)} {say(monthCount(view.year, view.month) === 1 ? 'incident' : 'incidents')}</small>
                </span>
                <button onClick={() => stepMonth(-1)} disabled={monthIdx <= 0} aria-label="Next month">›</button>
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="loading-state"><p>LOADING HISTORY...</p></div>
        ) : entries.length === 0 && periods.length > 0 ? (
          <div className="empty-state">
            <p>[{say('NO INCIDENTS')} IN {periodLabel.toUpperCase()}]</p>
            <button className="link-btn" onClick={() => pick('all')}>{say('Show all incidents')}</button>
          </div>
        ) : entries.length === 0 ? (
          <div className="empty-state">
            <p>[{say('NO INCIDENTS LOGGED')}]</p>
            <p className="hint">This counter hasn't been reset yet</p>
          </div>
        ) : (
          <div className="history-container">
            <div className="history-table">
              <div className="table-header">
                <div className="col-date">DATE</div>
                <div className="col-user">USER</div>
                <div className="col-reason">REASON</div>
              </div>

              <div className="table-body">
                {entries.map((entry, index) => (
                  <div key={entry.id ?? index} className={`table-row${entry.id === data.latest_id ? " is-latest" : ""}`}>
                    <div className="col-date">{formatDate(entry.reset_at)}</div>
                    <div className="col-user">{entry.username || '—'}</div>
                    <div className="col-reason">
                      {entry.reason ? (
                        <span className="reason-text">{entry.reason}</span>
                      ) : (
                        <span className="reason-empty">[No reason provided]</span>
                      )}
                      {entry.id === data.latest_id && data.can_undo && (
                        <button className="undo-btn" onClick={() => undo(entry)} disabled={busy} title="Remove this reset and restore the count">
                          ↩ UNDO
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {data.pages > 1 && (
              <div className="history-pager">
                <button onClick={() => goPage(data.page - 1)} disabled={data.page <= 1}>‹ Newer</button>
                <span>{first}–{last} of {data.total} · page {data.page} of {data.pages}</span>
                <button onClick={() => goPage(data.page + 1)} disabled={data.page >= data.pages}>Older ›</button>
              </div>
            )}
            {data.pages <= 1 && data.total > 0 && (
              <p className="history-count">{data.total} {say(data.total === 1 ? 'incident' : 'incidents')}{view.scope !== 'all' ? ` in ${periodLabel}` : ''}</p>
            )}
            {data.can_undo && entries.some(e => e.id === data.latest_id) && (
              <p className="history-hint">Logged by mistake? Undo the latest reset to put the days back.</p>
            )}
          </div>
        )}

        <div className="history-footer">
          {data.can_clear_record && data.longest_streak > 0 && (
            <button className="close-btn-footer clear-record-btn" onClick={clearRecord} disabled={busy}>
              🏆 CLEAR RECORD ({data.longest_streak}d)
            </button>
          )}
          <button className="close-btn-footer" onClick={onClose}>✕ CLOSE</button>
        </div>
      </div>
    </div>
  );
}
