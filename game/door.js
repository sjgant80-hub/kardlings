// game/door.js — here before the game's own files are, as a plain script. Nothing in it decides anything of the game.
//
// A press on PLAY before the game has finished loading is kept: the button answers at once, and the match is dealt the
// moment there is one.
//
// And a page and its files are of one version. The page names the SHA-256 of every file it loads, so the browser refuses
// one left over from an older release. Then what was kept is let go, the files are asked for anew, a few times if one is
// still the old one, and the page opens again: once.
{
  const V = document.querySelector('meta[name="version"]').content, game = document.querySelector('script[type="module"]'), css = document.querySelector('link[rel="stylesheet"]'), play = document.getElementById('play');
  const note = (k, v) => { try { const was = sessionStorage.getItem(k); if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); return was; } catch { return v; } };
  const early = () => { window.early = true; document.body.classList.add('early'); play.textContent = 'DEALING'; };
  if (play) { play.addEventListener('click', () => { if (!document.body.classList.contains('open')) early(); }); if (note('early')) early(); }
  // the browser's offer to install the game can come before the game does: it waits behind the menu's Install button
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.installer = e; });

  let begun = false;
  /** let go of the copies this game kept, but for this version's own */
  const clear = async (which) => { if (window.caches) for (const k of await caches.keys()) if (which.test(k) && k !== 'kardlings/' + V) await caches.delete(k); };
  async function again() {
    if (begun) return; begun = true;
    if (note('opened again', V) === V) { if (play) { play.textContent = 'OPEN AGAIN'; play.addEventListener('click', () => location.reload()); } return; }
    if (window.early) note('early', '1'); await clear(/^(kardlings|digi-card)[-/]/).catch(() => {});
    const anew = async (x) => { for (let k = 0; k < 6; k++) { try { return await fetch(x.href || x.src, { cache: 'reload', integrity: x.integrity }); } catch { await new Promise((go) => { setTimeout(go, 900); }); } } };
    await Promise.all([...document.querySelectorAll('link[rel="modulepreload"], link[rel="stylesheet"], script[src]')].map(anew)); location.reload();
  }
  game.addEventListener('load', () => { begun = true; }); game.addEventListener('error', again);
  addEventListener('error', (e) => { if (e.error instanceof SyntaxError) again(); });      // a browser that checks no sums: the files do not fit each other
  if (css && !css.sheet) again();
  // until 29 December 2026 the offline copy could hand old files to a new page on a slow line: a copy of that kind goes at once
  clear(/^(kardlings|digi-card)-/).catch(() => {});
}
