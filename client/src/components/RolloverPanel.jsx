import { useEffect, useState } from 'react';
import axios from 'axios';
import { useRollover, setRollover, formatRollover } from '../rollover';

// When the number goes up each day, for every tracker on the site
export default function RolloverPanel({ flash, fail }) {
  const saved = useRollover();
  const [time, setTime] = useState(saved);
  const [busy, setBusy] = useState(false);
  useEffect(() => setTime(saved), [saved]);

  const save = async () => {
    setBusy(true);
    try {
      const res = await axios.put('/api/rollover', { time });
      setRollover(res.data.time);
      flash(`The count now goes up at ${formatRollover(res.data.time)}`);
    } catch (err) {
      fail(err.response?.data?.error || 'Could not change the time');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rollover-panel">
      <div className="settings-group">
        <label htmlFor="rollover-time">The number goes up at</label>
        <div className="rollover-row">
          <input id="rollover-time" type="time" step="60" value={time} onChange={e => setTime(e.target.value)} disabled={busy} />
          <button className="save-btn" onClick={save} disabled={busy || !time || time === saved}>Save</button>
        </div>
      </div>
      <p className="api-hint">
        Every day at this time (tracker time zone) for all trackers, and when a countdown's day arrives.
        Changing it never adds or skips a day: if today's has already happened, the next is tomorrow at the new time.
      </p>
    </div>
  );
}
