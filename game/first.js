// game/first.js — a press on PLAY before the game has finished loading is kept: the button answers at once, and the match
// is dealt the moment there is one. A plain script, so it is here before the modules are. Nothing in it decides anything.
document.getElementById('play').addEventListener('click', (e) => {
  if (document.body.classList.contains('open')) return;
  window.early = true; document.body.classList.add('early'); e.currentTarget.textContent = 'DEALING';
});
// the browser's offer to install the game can come before the game does: it waits behind the menu's Install button
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.installer = e; });
