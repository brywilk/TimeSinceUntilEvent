import { useState, useEffect } from 'react';
import axios from 'axios';
import './HistoryPage.css';

// SQLite timestamps are UTC with no zone marker
const formatDate = (raw) => {
  if (!raw) return '';
  const date = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(raw) ? raw : raw.replace(' ', 'T') + 'Z');
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};

export default function HistoryPage({ counterId, token, onClose, onChanged }) {
  const [data, setData] = useState({ entries: [], can_undo: false, can_clear_record: false, longest_streak: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`/api/counter/${counterId}/history`);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (counterId) fetchHistory();
  }, [counterId, token]);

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

  return (
    <div className="history-overlay" onClick={onClose}>
      <div className="history-modal card" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>✕</button>

        <h2>INCIDENT HISTORY</h2>

        {error && <div className="error-message">{error}</div>}
        {notice && <div className="history-notice">{notice}</div>}

        {loading ? (
          <div className="loading-state"><p>LOADING HISTORY...</p></div>
        ) : entries.length === 0 ? (
          <div className="empty-state">
            <p>[NO INCIDENTS LOGGED]</p>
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
                  <div key={entry.id ?? index} className="table-row">
                    <div className="col-date">{formatDate(entry.reset_at)}</div>
                    <div className="col-user">{entry.username || '—'}</div>
                    <div className="col-reason">
                      {entry.reason ? (
                        <span className="reason-text">{entry.reason}</span>
                      ) : (
                        <span className="reason-empty">[No reason provided]</span>
                      )}
                      {index === 0 && data.can_undo && (
                        <button className="undo-btn" onClick={() => undo(entry)} disabled={busy} title="Remove this reset and restore the count">
                          ↩ UNDO
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {data.can_undo && (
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
