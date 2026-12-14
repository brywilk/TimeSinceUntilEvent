// The US state and country themes' extras (flag, title icons, fun things), loaded once from /api/places,
// and which place the current theme is. Used by the Place Flag effect and the title icons.
import { useEffect, useSyncExternalStore } from 'react';

let places = null;      // { [theme name]: { flag, icons, fun } }
let current = null;     // the current theme's name
const listeners = new Set();
const emit = () => listeners.forEach(fn => fn());

let loading = null;
function load() {
  if (places || loading) return;
  loading = fetch('/api/places').then(r => (r.ok ? r.json() : {})).catch(() => ({}))
    .then(data => { places = data || {}; emit(); });
}

export function setPlaceTheme(name) {
  if (name === current) return;
  current = name || null;
  load();
  emit();
}
export const currentPlace = () => (places && current ? places[current] || null : null);

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
let snapshotKey = '';
let snapshot = null;
const getSnapshot = () => {
  const key = `${current}|${places ? 1 : 0}`;
  if (key !== snapshotKey) { snapshotKey = key; snapshot = currentPlace(); }
  return snapshot;
};
// React hook: the current place (re-renders when the theme changes or the data arrives)
export const usePlace = () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

// React hook: every place's extras ({ [theme name]: { flag, icons, fun, region, rank } }), or null while loading
const getAll = () => places;
export function usePlaces() {
  useEffect(load, []);
  return useSyncExternalStore(subscribe, getAll, getAll);
}
