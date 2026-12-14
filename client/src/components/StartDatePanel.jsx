import { useEffect, useState } from 'react';
import axios from 'axios';
import { useRollover, formatRollover } from '../rollover';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Pick when the current streak started; the server works out the count with the site's rollover time
export default function StartDatePanel({ counterId, name, onDone, flash, fail }) {
  const [date, setDate] = useState('');
  const rollover = useRollover();
  const [time, setTime] = useState(rollover);
  useEffect(() => setTime(rollover), [rollover]);
  const [preview, setPreview] = useState(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  // Show what the count will be as the date changes
  useEffect(() => {
    setPreview(null); setProblem('');
    if (!date) return;
    const id = setTimeout(() => {
      axios.post(`/api/counter/${counterId}/start-date`, { date, time: time || '06:00', preview: true })
        .then(res => setPreview(res.data))
        .catch(err => setProblem(err.response?.data?.error || 'Could not check that date'));
    }, 250);
    return () => clearTimeout(id);
  }, [date, time, counterId]);

  const apply = async () => {
    if (!confirm(`Set ${name} to ${preview.days} day${preview.days === 1 ? '' : 's'}, counting from ${new Date(preview.start).toLocaleString()}? No incident is logged.`)) return;
    setBusy(true);
    try {
      const res = await axios.post(`/api/counter/${counterId}/start-date`, { date, time: time || '06:00' });
      flash(`Count set to ${res.data.days_since}`);
      setDate('');
      await onDone?.();
    } catch (err) {
      fail(err, 'Failed to set the start date');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="start-date-panel">
      <p className="api-hint">When did the current streak start? The count is worked out from then, ticking over at {formatRollover(rollover)} each day, and the record updates when this streak ends.</p>
      <div className="start-date-row">
        <input type="date" value={date} max={today()} onChange={e => setDate(e.target.value)} disabled={busy} aria-label="Start date" />
        <input type="time" value={time} onChange={e => setTime(e.target.value)} disabled={busy} aria-label="Start time" />
      </div>
      {problem && <div className="pw-hint start-date-problem">{problem}</div>}
      {preview && (
        <div className="start-date-preview">
          = <strong>{preview.days}</strong> day{preview.days === 1 ? '' : 's'}
          {preview.new_record ? ' · a new record' : ` · record stays ${preview.record}`}
        </div>
      )}
      <button className="reset-btn" onClick={apply} disabled={busy || !preview}>📅 SET START DATE</button>
    </div>
  );
}
