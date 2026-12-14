import { useState } from 'react';
import axios from 'axios';

const INTERVALS = [
  [5, 'Every 5 minutes'], [15, 'Every 15 minutes'], [30, 'Every 30 minutes'], [60, 'Every hour'],
  [180, 'Every 3 hours'], [360, 'Every 6 hours'], [720, 'Every 12 hours'], [1440, 'Once a day']
];
const GROUP_ORDER = ['Big Ten', 'Sports', 'Nature', 'Spooky', 'Holiday', 'Fun & Travel', 'US States', 'Countries', 'Cyberpunk', 'Retro Gaming', 'Terminal', 'Classic'];

// Random theme rotation for the main tracker, with how often it changes and which themes it draws from
export default function ThemeRotation({ rotation, themes, onChanged, flash, fail }) {
  const [busy, setBusy] = useState(false);
  const groups = GROUP_ORDER.filter(g => themes.some(t => (t.category || 'Classic') === g));

  const update = async (changes, message) => {
    setBusy(true);
    try {
      await axios.put('/api/theme-rotation', changes);
      await onChanged();
      if (message) flash(message);
    } catch (err) {
      fail(err, 'Failed to update rotation');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`theme-rotation ${rotation.enabled ? 'on' : ''}`}>
      <label className="rotation-toggle">
        <input
          type="checkbox"
          checked={rotation.enabled}
          onChange={e => update({ enabled: e.target.checked }, e.target.checked ? 'Random themes on' : 'Random themes off')}
          disabled={busy}
        />
        <span>🎲 Random theme</span>
      </label>
      <div className="rotation-fields">
        <select value={rotation.minutes} onChange={e => update({ minutes: Number(e.target.value) }, 'Interval saved')} disabled={busy} aria-label="How often the theme changes">
          {INTERVALS.map(([m, label]) => <option key={m} value={m}>{label}</option>)}
        </select>
        <select value={rotation.pool} onChange={e => update({ pool: e.target.value }, 'Theme group saved')} disabled={busy} aria-label="Which themes to pick from">
          <option value="all">From all themes</option>
          {groups.map(g => <option key={g} value={g}>From {g}</option>)}
        </select>
        <button onClick={() => update({ shuffleNow: true }, 'Shuffled')} disabled={busy}>🔀 Shuffle now</button>
      </div>
    </div>
  );
}
