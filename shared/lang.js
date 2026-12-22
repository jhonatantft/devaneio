// Language of the texts on screen: ?lang=, then the last choice, then the browser. Everything else in the code is English.
const KEY = 'devaneio.lang', known = l => ['en', 'pt'].includes(l) ? l : null, save = l => { try { localStorage.setItem(KEY, l); } catch { } };
export const savedLang = () => { try { return known(localStorage.getItem(KEY)); } catch { return null; } };
const asked = known(new URLSearchParams(location.search).get('lang')); if (asked) save(asked);
export let lang = asked || savedLang() || (/^pt/i.test(navigator.language || '') ? 'pt' : 'en');

// [data-t="key"] gets the text, [data-t-label="key"] gets it as an accessible name.
export const texts = all => { const say = k => all[lang][k]; return { say, fill: (root = document) => { for (const e of root.querySelectorAll('[data-t]')) e.innerHTML = say(e.dataset.t); for (const e of root.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', say(e.dataset.tLabel)); mark(); } }; };

// The PT | EN switch. Whoever is listening to "lang" writes its texts again.
export const langSwitch = '<div class="lang" role="group" aria-label="Idioma / Language"><button type="button" data-lang="pt" lang="pt-BR" aria-label="Português">PT</button><button type="button" data-lang="en" lang="en" aria-label="English">EN</button></div>';
const mark = () => { document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'; for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === lang); };
export const setLang = l => { if (!known(l) || l === lang) return; lang = l; save(l); const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u); } mark(); dispatchEvent(new Event('lang')); };
for (const type of ['pointerdown', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown', 'click']) addEventListener(type, e => {
  const b = e.target.closest?.('[data-lang]'); if (!b) return; e.stopImmediatePropagation(); if (type === 'click') setLang(b.dataset.lang);   // the game must not read this press as a strike or as "start"
}, true);
mark();
