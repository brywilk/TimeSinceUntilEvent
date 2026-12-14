import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import HolidayBlend from './HolidayBlend';
import ApiTokens from './ApiTokens';
import PeoplePanel from './PeoplePanel';
import StartDatePanel from './StartDatePanel';
import EffectPicker from './EffectPicker';
import CountModePanel from './CountModePanel';
import { BACKGROUND_EFFECTS, DEFAULT_BACKGROUND } from './HeaderEffects';
import { TITLE_STYLES, TITLE_ICON_MODES, DEFAULT_TITLE_STYLE, DEFAULT_TITLE_ICONS } from './TitleStyles';
import { getDefaultTheme, say } from '../siteConfig';

const MAX_LINKS = 3;
const CATEGORY_ORDER = ['Big Ten', 'Sports', 'Nature', 'Spooky', 'Holiday', 'Fun & Travel', 'US States', 'Countries', 'Cyberpunk', 'Retro Gaming', 'Terminal', 'Classic'];

const toForm = (t) => ({
  name: t.name,
  subtitle: t.subtitle || '',
  incident_type: t.incident_type || '',
  slug: t.slug || '',
  theme_name: t.theme_name || '',
  is_public: !!t.is_public,
  holiday_themes: !!t.holiday_themes,
  holiday_blend: t.holiday_blend ?? 50,
  holiday_colors: !!t.holiday_colors,
  header_effect: t.header_effect || 'lightning',
  header_effect_level: t.header_effect_level || 'normal',
  background_effect: t.background_effect || DEFAULT_BACKGROUND,
  title_style: t.title_style || DEFAULT_TITLE_STYLE,
  title_icons: t.title_icons || DEFAULT_TITLE_ICONS,
  background_effect_level: t.background_effect_level || 'normal',
  links: [...(t.links || []), { label: '', url: '' }, { label: '', url: '' }, { label: '', url: '' }].slice(0, MAX_LINKS)
});

function TrackerEditor({ tracker, themes, onSaved, onDeleted, flash, fail }) {
  const [form, setForm] = useState(() => toForm(tracker));
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('details');
  const canEdit = !!tracker.can_edit;
  const off = !!tracker.disabled;
  useEffect(() => setForm(toForm(tracker)), [tracker.id]);
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(tracker));
  const countingDown = tracker.count_mode === 'until';

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }));
  const setLink = (i, field, value) => setForm(f => ({ ...f, links: f.links.map((l, j) => (j === i ? { ...l, [field]: value } : l)) }));

  const grouped = useMemo(() => {
    const groups = {};
    for (const t of themes) (groups[t.category || 'Classic'] ||= []).push(t);
    return CATEGORY_ORDER.filter(c => groups[c]).map(c => [c, groups[c]]);
  }, [themes]);

  const save = async () => {
    setBusy(true);
    try {
      const body = { ...form, links: form.links.filter(l => l.url.trim()) };
      if (!body.theme_name) delete body.theme_name;
      await axios.put(`/api/counter/${tracker.id}`, body);
      await onSaved();
      flash('Tracker saved');
    } catch (err) {
      fail(err, 'Failed to save tracker');
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    const reason = prompt(say(`Log an incident on "${tracker.name}"? Describe what happened:`));
    if (reason === null) return;
    try {
      await axios.post(`/api/counter/${tracker.id}/reset`, { reason: reason.trim() || 'No reason provided' });
      await onSaved();
      flash('Tracker reset to 0');
    } catch (err) {
      fail(err, 'Reset failed');
    }
  };

  const remove = async () => {
    if (!confirm(`Delete "${tracker.name}" permanently? Its history and API tokens go with it.`)) return;
    try {
      await axios.delete(`/api/counter/${tracker.id}`);
      await onDeleted();
      flash('Tracker deleted');
    } catch (err) {
      fail(err, 'Delete failed');
    }
  };

  if (!canEdit) {
    return (
      <div className="tracker-editor">
        <p className="api-hint">You're a member of this tracker: you can view it and log {say('incidents')}. Its owner or a manager changes its settings.</p>
        {off ? <p className="off-note">⏸ {tracker.disabled_reason}</p> : (
          <div className="tracker-actions">
            <button className="reset-btn danger" onClick={reset}>🚨 {say('LOG INCIDENT')}</button>
          </div>
        )}
      </div>
    );
  }

  // Only admins can change a tracker that's been turned off
  if (off && tracker.role !== 'admin') {
    return (
      <div className="tracker-editor">
        <p className="off-note">⏸ {tracker.disabled_reason}. Its page says it's off; resets, edits, people and its API keys don't work until an admin turns it back on. Nothing has been deleted.</p>
        {tracker.can_delete && <div className="tracker-actions"><button className="reset-btn" onClick={remove}>🗑 DELETE</button></div>}
      </div>
    );
  }

  const TABS = [['details', 'Details'], ['count', 'Count'], ['look', 'Look'], ['links', 'Links'], ['people', 'People'], ['keys', 'API']];
  return (
    <div className="tracker-editor">
      {off && <p className="off-note">⏸ {tracker.disabled_reason}. Its page says it's off; resets, edits and its API keys don't work until an admin turns it back on.</p>}
      <div className="tabs tabs-wrap" role="tablist" aria-label="Tracker settings">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === 'details' && (
        <>
          <div className="settings-group">
            <label>Name</label>
            <input type="text" value={form.name} maxLength={80} onChange={e => set('name', e.target.value)} disabled={busy} />
          </div>
          <div className="settings-group">
            <label>Subtitle</label>
            <input type="text" value={form.subtitle} maxLength={120} onChange={e => set('subtitle', e.target.value)} disabled={busy} />
          </div>
          <div className="settings-group">
            <label>Tracker type</label>
            <input type="text" value={form.incident_type} maxLength={80} onChange={e => set('incident_type', e.target.value)} disabled={busy} />
          </div>
          <div className="settings-group">
            <label>Share link</label>
            <div className="slug-input">
              <span>/t/</span>
              <input type="text" value={form.slug} onChange={e => set('slug', e.target.value.toLowerCase())} disabled={busy} />
            </div>
          </div>
          <label className="switch-row">
            <input type="checkbox" checked={form.is_public} onChange={e => set('is_public', e.target.checked)} disabled={busy} />
            <span className="switch" aria-hidden="true" />
            <span><strong>Public</strong><span className="api-hint">Anyone with the link can view it</span></span>
          </label>
          {tracker.can_delete && (
            <details className="card-block danger-zone">
              <summary>Danger zone</summary>
              <button className="reset-btn" onClick={remove}>🗑 DELETE THIS TRACKER</button>
            </details>
          )}
        </>
      )}

      {tab === 'count' && (
        <>
          <CountModePanel counterId={tracker.id} current={tracker} fallbackLabel={tracker.incident_type} onSaved={onSaved} flash={flash} fail={fail} />
          {countingDown ? (
            <p className="api-hint">{say('Logging incidents and the start date apply when counting days since.')}</p>
          ) : (
            <>
              {!off && <button className="reset-btn danger" onClick={reset}>🚨 {say('LOG INCIDENT')}</button>}
              <StartDatePanel counterId={tracker.id} name={`"${tracker.name}"`} onDone={onSaved} flash={flash} fail={fail} />
            </>
          )}
        </>
      )}

      {tab === 'look' && (
        <>
          <div className="settings-group">
            <label>Theme</label>
            <select value={form.theme_name} onChange={e => set('theme_name', e.target.value)} disabled={busy}>
              {!form.theme_name && <option value="">Default ({getDefaultTheme()})</option>}
              {grouped.map(([cat, list]) => (
                <optgroup key={cat} label={cat}>
                  {list.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <label className="switch-row">
            <input type="checkbox" checked={form.holiday_themes} onChange={e => set('holiday_themes', e.target.checked)} disabled={busy} />
            <span className="switch" aria-hidden="true" />
            <span><strong>Holiday mode</strong><span className="api-hint">During a holiday the header effect switches to the holiday's, in this tracker's colors{tracker.holiday ? ` (now: ${tracker.holiday.emoji} ${tracker.holiday.name})` : ''}</span></span>
          </label>
          {form.holiday_themes && (
            <label className="check-row">
              <input type="checkbox" checked={form.holiday_colors} onChange={e => set('holiday_colors', e.target.checked)} disabled={busy} />
              <span><strong>Use holiday colors</strong><span className="api-hint">Also change the colors to the holiday's</span></span>
            </label>
          )}
          {form.holiday_themes && form.holiday_colors && (
            <HolidayBlend value={form.holiday_blend} onChange={(v) => set('holiday_blend', v)} disabled={busy}
              base={form.theme_name || getDefaultTheme()} holiday={tracker.holiday?.theme} />
          )}
          <label className="tracker-sub-label">Header effect</label>
          <EffectPicker
            effect={form.header_effect}
            level={form.header_effect_level}
            onPick={(effect, level) => setForm(f => ({ ...f, header_effect: effect, header_effect_level: level }))}
            disabled={busy}
          />
          <label className="tracker-sub-label">Title wording</label>
          <EffectPicker options={TITLE_STYLES} defaultId={DEFAULT_TITLE_STYLE} levels={false} effect={form.title_style}
            onPick={(v) => setForm(f => ({ ...f, title_style: v }))} disabled={busy} />
          <label className="tracker-sub-label">Title icons</label>
          <EffectPicker options={TITLE_ICON_MODES} defaultId={DEFAULT_TITLE_ICONS} levels={false} showGroups={false} effect={form.title_icons}
            onPick={(v) => setForm(f => ({ ...f, title_icons: v }))} disabled={busy} />
          <label className="tracker-sub-label">Background</label>
          <EffectPicker
            options={BACKGROUND_EFFECTS}
            defaultId={DEFAULT_BACKGROUND}
            effect={form.background_effect}
            level={form.background_effect_level}
            onPick={(effect, level) => setForm(f => ({ ...f, background_effect: effect, background_effect_level: level }))}
            disabled={busy}
          />
        </>
      )}

      {tab === 'links' && (
        <>
          <p className="api-hint">Up to {MAX_LINKS} links shown in this tracker's menu.</p>
          {form.links.map((l, i) => (
            <div key={i} className="status-page-item">
              <input type="text" placeholder={`Label ${i + 1}`} value={l.label} maxLength={40} onChange={e => setLink(i, 'label', e.target.value)} disabled={busy} />
              <input type="text" placeholder="https://..." value={l.url} onChange={e => setLink(i, 'url', e.target.value)} disabled={busy} />
            </div>
          ))}
        </>
      )}

      {tab === 'people' && <PeoplePanel tracker={tracker} flash={flash} fail={fail} />}
      {tab === 'keys' && <ApiTokens counterId={tracker.id} />}

      {dirty && (
        <div className="sticky-actions">
          <span className="unsaved-dot">Unsaved changes</span>
          <div className="pw-row">
            <button type="button" onClick={() => setForm(toForm(tracker))} disabled={busy}>✕ Discard</button>
            <button type="button" className="primary" onClick={save} disabled={busy || !form.name.trim()}>{busy ? 'Saving…' : '✓ Save'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

const ROLE_BADGE = { manager: 'MANAGER', member: 'MEMBER' };

export default function MyTrackers({ themes, user, flash, fail }) {
  const [trackers, setTrackers] = useState([]);
  const [editing, setEditing] = useState(null);
  const [newName, setNewName] = useState('');
  const [copied, setCopied] = useState(null);

  const [allow, setAllow] = useState(user || {});
  // The tracker count and limit change as trackers are made or deleted, so read them fresh
  const load = () => Promise.all([axios.get('/api/my-counters'), axios.get('/api/me')])
    .then(([t, me]) => { setTrackers(t.data); setAllow(me.data); })
    .catch(err => fail(err, 'Failed to load trackers'));
  useEffect(() => { load(); }, []);

  const create = async () => {
    try {
      const res = await axios.post('/api/counters', { name: newName.trim() });
      setNewName('');
      await load();
      setEditing(res.data.id);
      flash('Tracker created');
    } catch (err) {
      fail(err, 'Failed to create tracker');
    }
  };

  const shareUrl = (t) => `${window.location.origin}/t/${t.slug}`;
  const copy = async (t) => {
    try {
      await navigator.clipboard.writeText(shareUrl(t));
      setCopied(t.id);
      setTimeout(() => setCopied(null), 1500);
    } catch { /* clipboard blocked */ }
  };

  return (
    <div className="my-trackers">
      <p className="api-hint">{allow.scopeCounterId
        ? 'The tracker your account belongs to.'
        : 'Your own trackers, and ones you were added to. Each has its own page, theme and links.'}</p>

      {trackers.length === 0 && <p className="no-feeds">{allow.canCreateTrackers ? 'No trackers yet. Create one below.' : 'No trackers yet.'}</p>}

      {trackers.map(t => (
        <div key={t.id} className={`tracker-card ${editing === t.id ? 'open' : ''}`}>
          <div className="tracker-row">
            {t.count_mode === 'until'
              ? <div className="tracker-days countdown" title="Days until the target date">{t.target_status === 'passed' ? t.days_past : t.days_until}</div>
              : <div className="tracker-days" title={say('Days since last incident')}>{t.days_since}</div>}
            <div className="tracker-meta">
              <div className="tracker-name">
                <span className="tracker-name-text" title={t.name}>{t.name}</span>
                {ROLE_BADGE[t.role] && <span className="private-badge role-badge">{ROLE_BADGE[t.role]}</span>}
                {!t.is_public && <span className="private-badge">PRIVATE</span>}
                {t.disabled && <span className="private-badge off-badge">OFF</span>}
              </div>
              <div className="tracker-sub">
                {t.count_mode === 'until'
                  ? `⏳ ${t.target_status === 'ahead' ? 'until' : t.target_status === 'today' ? 'today:' : 'since'} ${new Date(`${t.target_date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                  : `🏆 record ${Math.max(t.longest_streak || 0, t.days_since)}d`} · /t/{t.slug}
              </div>
            </div>
          </div>
          <div className="tracker-buttons">
            <a href={`/t/${t.slug}`} target="_blank" rel="noopener noreferrer">↗ Open</a>
            <button onClick={() => copy(t)}>{copied === t.id ? '✓ Copied' : '🔗 Copy link'}</button>
            <button onClick={() => setEditing(editing === t.id ? null : t.id)}>{editing === t.id ? '▾ Close' : t.can_edit ? '✎ Edit' : '▸ More'}</button>
          </div>
          {editing === t.id && (
            <TrackerEditor
              tracker={t}
              themes={themes}
              onSaved={load}
              onDeleted={async () => { setEditing(null); await load(); }}
              flash={flash}
              fail={fail}
            />
          )}
        </div>
      ))}

      {allow.canCreateTrackers ? (
        <>
          <div className="add-feed new-tracker">
            <input type="text" placeholder="New tracker name" value={newName} maxLength={80} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && newName.trim() && create()} />
            <button onClick={create} disabled={!newName.trim()}>➕ New</button>
          </div>
          {allow.trackerLimit != null && <p className="api-hint">You've made {allow.trackerCount} of {allow.trackerLimit}.</p>}
        </>
      ) : allow.createBlockedReason && !allow.scopeCounterId && (
        <p className="api-hint">{allow.createBlockedReason}{allow.trackerLimit ? ` (${allow.trackerCount} of ${allow.trackerLimit})` : ''}.</p>
      )}
    </div>
  );
}
