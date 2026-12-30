// Only when the page runs inside Claude: keeps a private copy of the save there, so it survives a change of phone or a cleared browser.
// In the store apps window.claude does not exist and this file does nothing.
import { dump, replace, merge, onSave } from './store.js';
const slim = d => JSON.stringify({ ...d, games: d.games.slice(0, 80).map(({ rv, ...g }) => g) });
export async function startSync(changed) {
  try {
    if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const ref = db.doc(`data/users/${id}/save`);
    const snap = await ref.get(); if (snap.metadata && snap.metadata.fromCache && !snap.exists) return; let sent = '';
    if (snap.exists) { const far = JSON.parse(snap.data().s), here = dump(); sent = snap.data().s; if (far && far.v === 1 && far.start) { const m = merge(here, far); if (JSON.stringify({ ...m, at: 0 }) !== JSON.stringify({ ...here, at: 0 })) { replace(m); changed(); } } }
    let timer = 0, busy = false; const push = async () => { if (busy) { timer = setTimeout(push, 4000); return; } const s = slim(dump()); if (s === sent || !dump().start) return; busy = true; try { await ref.set({ s, at: Date.now() }); sent = s; } catch {} busy = false; };
    const later = () => { clearTimeout(timer); timer = setTimeout(push, 5000); }; onSave(later); later(); document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); push(); } });
  } catch (e) { console.warn('sync', e); }
}
