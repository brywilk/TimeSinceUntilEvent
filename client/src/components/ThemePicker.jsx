import { useEffect, useMemo, useRef, useState } from 'react';
import { readable } from '../contrast';
import { getDefaultTheme } from '../siteConfig';
import { usePlaces } from '../places';
import { paintFlag } from './FunEffects';
import './ThemePicker.css';

export const CATEGORY_ORDER = ['Big Ten', 'Sports', 'Nature', 'Spooky', 'Holiday', 'Fun & Travel', 'Anime', 'Comics', 'Sci-Fi', 'US States', 'Countries', 'Cyberpunk', 'Retro Gaming', 'Terminal', 'Classic'];
const CATEGORY_ICONS = {
  'Big Ten': '🏈', Sports: '🏆', Nature: '🌿', Spooky: '🎃', Holiday: '🎄', 'Fun & Travel': '🎪', Anime: '🍥', Comics: '💥', 'Sci-Fi': '🛸', 'US States': '🗺️',
  Countries: '🌍', Cyberpunk: '🌆', 'Retro Gaming': '👾', Terminal: '💻', Classic: '🎨'
};
const REGIONS = {
  'US States': ['Northeast', 'Midwest', 'South', 'West'],
  Countries: ['Europe', 'Asia', 'Middle East', 'Africa', 'Americas', 'Oceania']
};
const RECENT_KEY = 'dsli.recentThemes';
const readRecent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; } };
const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const catOf = (t) => t.category || 'Custom';
const orderOf = (c) => { const i = CATEGORY_ORDER.indexOf(c); return i < 0 ? 99 : i; };

// A US state or country flag, small, for its tile
function FlagThumb({ flag }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = 32, H = 20;
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    try { paintFlag(g, flag, W, H); } catch { /* a bad flag spec just leaves the box empty */ }
  }, [flag]);
  return <canvas ref={ref} className="theme-flag" aria-hidden="true" />;
}

// The theme chooser: search, a chip per category (with regions for the US states and countries),
// recently used themes, and a random pick from what's showing.
//   activeId / activeName: the theme that's on now
export default function ThemePicker({ themes, activeId, activeName, onPick, disabled }) {
  const DEFAULT_THEME = getDefaultTheme();
  const places = usePlaces();
  const isActive = (t) => (activeId != null && t.id === activeId) || (activeName && t.name === activeName);
  const active = themes.find(isActive);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState(() => (active ? catOf(active) : 'All'));
  const [region, setRegion] = useState('All');
  const [byRank, setByRank] = useState(false);
  const [recent, setRecent] = useState(readRecent);

  const categories = useMemo(() => {
    const counts = {};
    for (const t of themes) counts[catOf(t)] = (counts[catOf(t)] || 0) + 1;
    return Object.keys(counts).sort((a, b) => orderOf(a) - orderOf(b) || a.localeCompare(b)).map(c => [c, counts[c]]);
  }, [themes]);

  const rankSort = byRank && cat === 'Countries' && !query.trim();
  const sortList = (list) => [...list].sort((a, b) =>
    (rankSort && places ? (places[a.name]?.rank || 999) - (places[b.name]?.rank || 999) : 0)
    || (b.name === DEFAULT_THEME) - (a.name === DEFAULT_THEME) || a.name.localeCompare(b.name));

  // What's showing, as [heading, themes] sections
  const sections = useMemo(() => {
    const q = plain(query.trim());
    if (q) {
      const hits = themes.filter(t => [t.name, catOf(t), places?.[t.name]?.region].some(s => plain(s).includes(q)));
      const groups = {};
      for (const t of hits) (groups[catOf(t)] ||= []).push(t);
      return Object.keys(groups).sort((a, b) => orderOf(a) - orderOf(b)).map(c => [c, sortList(groups[c])]);
    }
    if (cat === 'Recent') return [[null, recent.map(n => themes.find(t => t.name === n)).filter(Boolean)]];
    const inCat = themes.filter(t => cat === 'All' || catOf(t) === cat);
    if (cat === 'All') return categories.map(([c]) => [c, sortList(inCat.filter(t => catOf(t) === c))]);
    const regions = REGIONS[cat];
    if (regions && places) {
      const regionOf = (t) => places[t.name]?.region || 'Other';
      if (region !== 'All') return [[null, sortList(inCat.filter(t => regionOf(t) === region))]];
      if (rankSort) return [[null, sortList(inCat)]];
      return [...regions, 'Other'].map(r => [r, sortList(inCat.filter(t => regionOf(t) === r))]).filter(([, l]) => l.length);
    }
    return [[null, sortList(inCat)]];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themes, query, cat, region, byRank, places, recent, categories]);
  const showing = sections.flatMap(([, l]) => l);

  const pick = (t) => {
    const next = [t.name, ...recent.filter(n => n !== t.name)].slice(0, 12);
    setRecent(next);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* private mode */ }
    onPick(t);
  };
  const surprise = () => {
    const pool = showing.filter(t => !isActive(t));
    if (pool.length) pick(pool[Math.floor(Math.random() * pool.length)]);
  };
  const chooseCat = (c) => { setCat(c); setRegion('All'); setQuery(''); };
  const regions = !query && REGIONS[cat];

  return (
    <div className="theme-picker">
      <div className="theme-search">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={`🔍 Search ${themes.length} themes…`} aria-label="Search themes" />
        <button type="button" className="theme-surprise" onClick={surprise} disabled={disabled || !showing.length} title="Pick one of the themes showing at random">🎲</button>
      </div>
      {active && (
        <div className="theme-now">Now: <strong>{active.name}</strong> <span className="theme-now-cat">{CATEGORY_ICONS[catOf(active)] || '🎨'} {catOf(active)}</span></div>
      )}
      {!query && (
        <div className="theme-chips" role="tablist" aria-label="Theme groups">
          <button type="button" role="tab" aria-selected={cat === 'All'} className={cat === 'All' ? 'on' : ''} onClick={() => chooseCat('All')}>All <span>{themes.length}</span></button>
          {recent.length > 0 && (
            <button type="button" role="tab" aria-selected={cat === 'Recent'} className={cat === 'Recent' ? 'on' : ''} onClick={() => chooseCat('Recent')}>🕘 Recent</button>
          )}
          {categories.map(([c, n]) => (
            <button key={c} type="button" role="tab" aria-selected={cat === c} className={cat === c ? 'on' : ''} onClick={() => chooseCat(c)}>
              {CATEGORY_ICONS[c] || '🎨'} {c} <span>{n}</span>
            </button>
          ))}
        </div>
      )}
      {regions && places && (
        <div className="theme-regions">
          {['All', ...regions].map(r => (
            <button key={r} type="button" className={region === r ? 'on' : ''} onClick={() => setRegion(r)}>{r}</button>
          ))}
          {cat === 'Countries' && (
            <button type="button" className={`theme-sort ${byRank ? 'on' : ''}`} onClick={() => setByRank(b => !b)}
              title="Sort by place in the U.S. News Best Countries ranking">{byRank ? '🏅 By rank' : '🔤 A–Z'}</button>
          )}
        </div>
      )}
      {query && !showing.length && <p className="theme-empty">No themes match "{query}".</p>}
      {cat === 'Recent' && !query && !showing.length && <p className="theme-empty">Themes you pick show up here.</p>}
      <div className="theme-sections">
        {sections.map(([heading, list], i) => list.length > 0 && (
          <div key={heading || i} className="theme-group">
            {heading && <div className="theme-group-title">{CATEGORY_ICONS[heading] ? `${CATEGORY_ICONS[heading]} ` : ''}{heading} <span>{list.length}</span></div>}
            <div className="theme-grid">
              {list.map(t => {
                const place = places?.[t.name];
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`theme-option ${isActive(t) ? 'active' : ''}`}
                    onClick={() => pick(t)}
                    disabled={disabled}
                    title={place?.rank ? `${t.name}: #${place.rank} in the U.S. News Best Countries ranking` : t.name}
                    style={{ background: t.background_color, color: readable(t.text_color, t.background_color, 7), borderColor: readable(t.primary_color, t.background_color, 3) }}
                  >
                    <span className="theme-swatches">
                      {place?.flag && <FlagThumb flag={place.flag} />}
                      {[t.primary_color, t.accent_color, t.secondary_color, t.danger_color].map((c, j) => (
                        <span key={j} style={{ background: c }} />
                      ))}
                      {rankSort && place?.rank && <em className="theme-rank">#{place.rank}</em>}
                    </span>
                    <span className="theme-name">{t.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
