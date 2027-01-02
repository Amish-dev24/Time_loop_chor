import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import { LEVELS } from './levels.js';
import { STORY, INTRO } from './story.js';
import { Sim, HZ, LOOP, stars } from './sim.js';
import { View } from './scene.js';
import * as snd from './audio.js';
import { API, flush, bestRun, sendIdea, topTen, me, signup, login, logout, delAccount, setLocation } from './online.js';
import { ICON, LEGEND } from './icons.js';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

const VERSION = '0.2.0', $ = id => document.getElementById(id), GC = ['#37d8ff', '#b77bff', '#5dffa6', '#ffc14d', '#ff77b7'];
const save = { data: { lang: 'ur', sound: true, quality: 'auto', stars: {}, tut: false, tips: {}, auto: null, name: '', guest: false, runs: {}, sent: {}, ideas: [], acct: null, located: null, heardStory: false, starsDirty: false }, write() { try { localStorage.tlc = JSON.stringify(this.data); } catch { /* private mode */ } } };
try { Object.assign(save.data, JSON.parse(localStorage.tlc || '{}')); } catch { /* start fresh */ }
const T = {
  ur: { account: 'Account', signup: 'Naya account', login: 'Login', logout: 'Logout', username: 'Username', email: 'Email', password: 'Password', bademail: 'Theek email likhein.', badname: 'Naam kam az kam 2 harf ka ho.', makeAcc: 'Account banayein', haveAcc: 'Pehle se account hai? Login', noAcc: 'Account nahi? Banayein', loggedIn: n => `Aap: ${n}`, delAcc: 'Account delete karein', delAsk: 'Pakka delete karna hai? Aap ka account aur saare records hamesha ke liye mit jayenge.', delYes: 'Haan, delete karein', locate: 'Area khud pata lagayein', locating: 'Dhoondh rahe...', located: 'Mil gaya', locDenied: 'Ijazat nahi mili, area khud likhein', locFail: 'Nahi mila, area khud likhein', areaH: 'Area, misal: Lahore, Johar Town', acctFine: 'Email aur password mehfooz rahenge, password chhupa kar.', consentT: 'Behtar tajurba', consentP: 'Time Loop Chor ko aap ke liye behtar banane ke liye hum thodi maloomat istemal karte hain, taake aap ke mutabiq scenes aur kahani dikha sakein. Ye sirf game behtar karne ke liye hai, kisi ghalat kaam ke liye nahi. Aap ko kuch likhna ya karna nahi parta.', consentYes: 'I agree', consentNo: 'Not Now', consentWork: 'Thodi der...', shareLoc: 'Area share karein', taken: 'Ye email pehle se istemal ho chuka hai.', baduser: 'Username 3 se 16 harf: a-z, 0-9, . _ -', badpass: 'Password kam az kam 6 harf ho.', wrong: 'Username ya password ghalat hai.', netErr: 'Internet nahi mila. Dobara koshish karein.', records: 'Records', idea: 'Suggestion dein', ideaT: 'Game behtar kaise ho?', ideaP: 'Jo pasand na aaye ya jo naya chahiye, likh dein. Ye seedha game banane wale ko jata hai.', ideaH: 'Yahan likhein...', send: 'Bhejein', thanks: 'Shukriya! Suggestion mil gayi.', later: 'Internet nahi mila. Net aate hi khud chali jayegi.', nameT: 'Record mein kya naam ho?', nameP: 'Ye naam aur aap ka waqt sab players ko nazar aayega. Asli naam zaroori nahi.', nameH: 'Naam (2 se 16 harf)', saveN: 'Theek hai', rename: 'Naam badlein', join: 'Online record mein aayein', none: 'Is level par abhi koi record nahi. Pehle aap banein!', load: 'Aa raha hai...', noNet: 'Record nahi khul saka. Internet check karein.', rank: n => `Online number ${n}`, player: 'Khilari',
    play: 'Khelo', levels: 'Levels', settings: 'Settings', back: 'Wapas', intro: '30 second. Aap aur aap ke ghosts. Poori haveli loot lein!', commit: 'Ghost banao', getLoot: 'Khazana uthao', getOut: 'Ab hare nishan par wapas bhaago!',
    caughtT: 'Pakre gaye!', seen: 'Chowkidar ya camera ne dekh liya.', laser: 'Laser lag gayi.', decoy: 'Isay ghost banao', again: 'Dobara koshish', timeT: 'Waqt khatam!', timeP: 'Is loop ko ghost bana lein ya dobara koshish karein.', full: 'Ghosts ki had poori ho gayi. Loop dobara karein ya level naye siray se shuru karein.', restart: 'Level naye siray se', undo: 'Aakhri ghost hatao', resume: 'Jaari rakho', paused: 'Ruka hua',
    winT: 'Chori kamyab!', next: 'Agla level', winP: (g, s) => `${g} ghost, ${s} second.`, goal: l => `3 stars: ${l.par} ghost tak, ${l.time} second mein`, done: 'Poori haveli saaf! Aap asli Time Loop Chor hain.', lang: 'Zuban', sound: 'Awaaz', quality: 'Graphics', on: 'On', off: 'Off', auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High', turn: 'Phone ko lita kar khelein', help: 'Kaise khelein', skip: 'Chhorein', start: 'Shuru karein', playTut: 'Tutorial khelein', naya: 'Nayi cheez!', playStory: 'Kahani sunein',
    tut: ['Screen ke baayein hisse par ungli rakh kar ghasitein. Chor chalega.', 'Shabash! Ab teer wali sunehri plate par khare hon.', 'Darwaza khul gaya, lekin hatte hi band ho jayega. Yahin khare reh kar "Ghost banao" dabayein.', 'Wo raha aap ka ghost! Wo plate daba kar rakhega. Aap khule darwaze se guzrein.', 'Bohat khoob! Ab sandooq tak jaa kar khazana uthayein.', 'Khazana mil gaya! Ab hare nishan par wapas bhaagein.'], tutKeys: 'Arrow keys ya W A S D se chor ko chalayein.', tutLate: 'Waqt khatam, koi baat nahi! Ghost ke saath dobara: darwaze se guzrein.', tutDone: 'Tutorial mukammal! Yehi raaz hai: pehle ghost se kaam karwayein, phir khud chori karein.',
    legend: ['Ghost banao: aap ki harkatein dohrane wala saathi', 'Plate: khare hon to usi rang ka darwaza khulta hai', 'Chowkidar: peeli roshni se bachein', 'Camera: laal roshni se bachein', 'Laser: band ho tab guzrein', 'Khazana uthayein, hare nishan par wapas aayein'],
    quit: 'Khatam karein', guestPlay: 'Abhi account nahi, baad mein' },
  en: { account: 'Account', signup: 'New account', login: 'Log in', logout: 'Log out', username: 'Username', email: 'Email', password: 'Password', bademail: 'Enter a valid email.', badname: 'Name must be at least 2 letters.', makeAcc: 'Create account', haveAcc: 'Already have an account? Log in', noAcc: 'No account? Create one', loggedIn: n => `You: ${n}`, delAcc: 'Delete account', delAsk: 'Delete for good? Your account and all your records will be gone.', delYes: 'Yes, delete', locate: 'Find my area', locating: 'Finding...', located: 'Found', locDenied: 'Permission denied, type your area', locFail: 'Not found, type your area', areaH: 'Area, e.g. Lahore, Johar Town', acctFine: 'Your email and password are kept, the password hidden.', consentT: 'A better experience', consentP: 'To make Time Loop Chor better for you, we use a little information to show scenes and a story that suit you. This is used only to improve the game, nothing else. You do not need to type or do anything.', consentYes: 'I agree', consentNo: 'Not now', consentWork: 'Getting your Info...', shareLoc: 'Share my area', taken: 'That email is already in use.', baduser: 'Username 3 to 16 of a-z, 0-9, . _ -', badpass: 'Password must be at least 6 characters.', wrong: 'Wrong username or password.', netErr: 'No internet. Please try again.', records: 'Records', idea: 'Send a suggestion', ideaT: 'How can the game be better?', ideaP: 'Tell us what you do not like or what is missing. It goes straight to the maker of the game.', ideaH: 'Write here...', send: 'Send', thanks: 'Thank you! We got your suggestion.', later: 'No internet. It will be sent by itself once you are online.', nameT: 'What name goes on the board?', nameP: 'All players will see this name and your times. It does not have to be your real name.', nameH: 'Name (2 to 16 letters)', saveN: 'OK', rename: 'Change name', join: 'Join the online records', none: 'No record on this level yet. Be the first!', load: 'Loading...', noNet: 'Could not open the records. Check your internet.', rank: n => `Online rank ${n}`, player: 'Player',
    play: 'Play', levels: 'Levels', settings: 'Settings', back: 'Back', intro: '30 seconds. You and your ghosts. Rob the whole haveli!', commit: 'Make ghost', getLoot: 'Grab the treasure', getOut: 'Now run back to the green mark!',
    caughtT: 'Caught!', seen: 'A guard or camera spotted you.', laser: 'The laser got you.', decoy: 'Keep as ghost', again: 'Try again', timeT: 'Time is up!', timeP: 'Keep this loop as a ghost, or try it again.', full: 'No ghosts left. Retry this loop or restart the level.', restart: 'Restart level', undo: 'Remove last ghost', resume: 'Resume', paused: 'Paused',
    winT: 'Clean getaway!', next: 'Next level', winP: (g, s) => `${g} ghost${g === 1 ? '' : 's'}, ${s} seconds.`, goal: l => `3 stars: up to ${l.par} ghost${l.par === 1 ? '' : 's'}, within ${l.time} seconds`, done: 'The whole haveli is empty! You are the true Time Loop Chor.', lang: 'Language', sound: 'Sound', quality: 'Graphics', on: 'On', off: 'Off', auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High', turn: 'Turn your phone sideways', help: 'How to play', skip: 'Skip', start: 'Start', playTut: 'Play the tutorial', naya: 'Something new!', playStory: 'Play the story',
    tut: ['Put your finger on the left side of the screen and drag. The thief will move.', 'Nice! Now stand on the gold plate under the arrow.', 'The door is open, but it shuts if you step off. Stay here and press "Make ghost".', 'There is your ghost! It will hold the plate. Walk through the open door.', 'Great! Now go to the chest and grab the treasure.', 'You have it! Now run back to the green mark.'], tutKeys: 'Move the thief with the arrow keys or W A S D.', tutLate: 'Out of time, no problem! Go again with your ghost: walk through the door.', tutDone: 'Tutorial complete! That is the trick: let your ghost do the work first, then steal.',
    legend: ['Make ghost: a helper that repeats what you did', 'Plate: stand on it to open the door of that colour', 'Watchman: stay out of the yellow light', 'Camera: stay out of the red light', 'Laser: cross when it is off', 'Grab the treasure, then return to the green mark'],
    quit: 'Quit', guestPlay: 'No account yet, later' },
};
const TIPS = {
  ur: ['Sunehri plate par khare hon, phir "Ghost banao" dabayein. Ghost darwaza khula rakhega.', 'Har rang ki plate usi rang ka darwaza kholti hai.', 'Laal laser band hone ka intezar karein. Patti jhapke to laser on hone wali hai.', 'Chowkidar ki roshni se bachein. Agar wo ghost dekh le to usi ko ghoorta rehta hai!', 'Ek rang ki do plates hon to dono dabani hongi.', 'Pakre jaana bhi chaal hai: us loop ko ghost bana kar chowkidar ko uljhayein.'],
  en: ['Stand on the gold plate, then press "Make ghost". Your ghost will hold the door open.', 'Each plate opens the door of the same colour.', 'Wait for the red laser to switch off. A blinking strip means it is about to fire.', 'Stay out of the watchman\'s light. If he sees a ghost, he keeps staring at it!', 'Two plates of one colour? Both must be held.', 'Getting caught can be a trick: keep that loop as a ghost to distract the watchman.'],
};
const t = k => T[save.data.lang][k];
let view, level = 0, ghosts = [], sim, prev, mode = 'menu', acc = 0, lastT = 0, input = [0, 0], tut = null, walked = 0;
// Auto graphics: start good, step down whenever the phone cannot keep up, and remember the answer.
const coarse = matchMedia('(pointer:coarse)').matches, STEPS = [['high', 1], ['medium', 1], ['medium', 0.75], ['low', 1], ['low', 0.75], ['low', 0.6]], first = coarse ? 1 : 0;
const autoQ = { i: save.data.auto ?? first, n: 0, sum: 0, skip: 30 };
const grade = () => save.data.quality === 'auto' ? STEPS[autoQ.i] : [save.data.quality, 1], applyQ = () => { autoQ.n = autoQ.sum = 0; autoQ.skip = 30; view.setQuality(...grade()); };
function load() { sim = new Sim(LEVELS[level], ghosts); prev = { ...sim.p }; acc = 0; view.load(sim); hud(); }
function begin(i, quiet) {
  if (i === 0 && !save.data.tut && !quiet) return startTut();
  tut = null; level = i; ghosts = [];
  if (quiet) return go();
  load(); // build this level's haveli so the cutscene has the right backdrop
  const tip = TIPS[save.data.lang][i], tale = STORY[save.data.lang][i];
  const afterCine = () => {
    if (i !== 0 && tip && !save.data.tips[i]) { mode = 'intro'; panel(`<div class="new">${t('naya')}</div><h2>${i + 1}. ${LEVELS[i][save.data.lang]}</h2><div class="show">${LEGEND[[0, 1, 4, 2, 3, 2][i]]}</div><p>${tip}</p><div class="row">${btn('start', t('start'), 1, 'play')}</div>`); }
    else go();
  };
  if (tale) cutscene([tale.in], { mood: moodFor(i), onDone: afterCine }); else afterCine();
}
let cineTimer = null, cineDone = null;
const moodFor = i => i <= 2 ? 'calm' : i <= 5 ? 'tense' : 'dark';
// A GTA-style cinematic: the camera drifts over the haveli while story lines fade in, with optional narration.
function cutscene(lines, { audio = false, mood = 'calm', onDone } = {}) {
  mode = 'cine'; stick(null); snd.stopNarr(); view.cineStart();
  const p = $('panel'); p.className = `on cine m-${mood}`; p.scrollTop = 0;
  p.innerHTML = `<div class="cinebar top"></div><div class="cinebar bot"></div><div class="cinelines" id="cl"></div><button class="cineskip" data-act="cine-skip">${t('skip')} \u203a</button>`;
  hud(); if (audio) snd.narrate(save.data.lang);
  const cl = $('cl'); let i = 0; const gap = audio ? 4600 : 2600, tail = audio ? 2800 : 1100;
  cineDone = onDone;
  const step = () => {
    if (i >= lines.length) { cineTimer = setTimeout(finishCine, tail); return; }
    const d = document.createElement('p'); d.className = 'cineline'; d.textContent = lines[i]; cl.appendChild(d); requestAnimationFrame(() => d.classList.add('in'));
    i++; cineTimer = setTimeout(step, gap);
  };
  step();
}
function finishCine() { clearTimeout(cineTimer); cineTimer = null; snd.stopNarr(); view.cineStop(); const cb = cineDone; cineDone = null; if (cb) cb(); }
function startTut() { level = 0; ghosts = []; tut = 0; walked = 0; go(); }
function go() { snd.stopNarr(); stick(null); keys.clear(); load(); mode = 'play'; panel(); aim(); autoQ.skip = 30; }
function keep() {
  let rec = sim.rec; if (tut !== null) { tut = 3; rec = rec.slice(-2 * 6 * HZ); } // a long wander in the tutorial is trimmed, so the ghost arrives soon
  ghosts.push(rec); snd.play('rewind'); go(); view.fx('ghost'); buzz(30);
}
const buzz = ms => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };
// Where the arrow points: the tutorial's next stop, otherwise the treasure and then the way out.
function aim() {
  const at = (o, color) => ({ x: o.x, y: o.y, color }), gold = 0xffc62e, green = 0x3dff96, s = sim;
  view.target = tut === null ? (s.hasLoot ? at(s.start, green) : at(s.loot, gold)) : [null, at(s.plates[0], 0xffffff), null, at(s.doors[0], 0xffffff), at(s.loot, gold), at(s.start, green)][tut]; coach();
}
function coach(text) {
  const on = tut !== null && mode === 'play'; $('coach').hidden = !on; $('hand').hidden = !(on && tut === 0 && coarse); $('commit').classList.toggle('pulse', on && tut === 2); if (!on) return;
  $('say').textContent = text || (tut === 0 && !coarse ? t('tutKeys') : t('tut')[tut]); $('skip').textContent = t('skip'); $('dots').innerHTML = t('tut').map((_, i) => `<i class="${i < tut ? 'done' : i === tut ? 'now' : ''}"></i>`).join('');
}
function lesson() {
  const was = tut, p = sim.plates[0];
  if (tut === 0 && walked > 1.2) tut = 1; if (tut === 1 && p.down) tut = 2; else if (tut === 2 && !p.down) tut = 1;
  if (tut === 3 && sim.p.x > sim.doors[0].x + 0.4) tut = 4; if (tut >= 3 && sim.hasLoot) tut = 5;
  if (tut !== was) { if (tut > was) snd.play('tap'); aim(); hud(); }
}
function hud() {
  const playing = mode === 'play', l = LEVELS[level]; $('hud').hidden = !playing; view.menu = !playing;
  $('lname').textContent = `${level + 1}. ${l[save.data.lang]}`; $('commit').innerHTML = ICON.ghost + `<span>${t('commit')}</span>`; $('commit').hidden = !playing || ghosts.length >= l.max || (tut !== null && tut !== 2); $('turn').textContent = t('turn');
  $('redo').setAttribute('aria-label', t('again')); $('pause').setAttribute('aria-label', t('paused')); shown = {}; if (!playing) coach();
  $('slots').innerHTML = GC.slice(0, l.max).map((c, i) => `<i style="color:${i < ghosts.length ? c : '#ffffff40'}">${ICON.ghost}</i>`).join('');
}
function panel(html, cls = '') { const p = $('panel'); p.className = html ? 'on ' + cls : ''; p.innerHTML = html ? `<div class="box">${html}</div>` : ''; if (html) p.scrollTop = 0; hud(); }
const btn = (act, label, main, icon) => `<button class="btn${main ? ' main' : ''}" data-act="${act}">${icon ? ICON[icon] : ''}<span>${label}</span></button>`;
const starRow = n => [0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}">${ICON.star}</i>`).join('');
const open = () => { let n = 0; while (save.data.stars[n]) n++; return Math.min(n, LEVELS.length - 1); };
function home() {
  mode = 'menu'; tut = null;
  // Account-first: on the online build, a fresh player makes or joins an account before playing (they can still skip).
  if (API && !me(save) && !save.data.guest) { after = 'menu'; return auth('signup'); }
  panel(`<h1><span>Time Loop</span><b>Chor</b></h1><p>${t('intro')}</p><div class="stack">${btn('play', t('play'), 1, 'play')}<div class="row">${btn('levels', t('levels'), 0, 'grid')}${btn('help', t('help'), 0, 'help')}${btn('settings', t('settings'), 0, 'gear')}</div>${API ? `<div class="row">${btn('records', t('records'), 0, 'cup')}${btn('idea', t('idea'), 0, 'chat')}</div>` : ''}${native() ? `<div class="row">${btn('quit', t('quit'), 0, 'out')}</div>` : ''}</div>`, 'home');
}
// Online pages. Names come from other people, so they are always escaped.
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
import { Geolocation } from '@capacitor/geolocation';
// True only inside the installed Android app (Capacitor), so the Quit button never shows on the website.
const native = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
let recLevel = 0, back = home, won = '', after = null;
function records(i = level) {
  recLevel = (i + LEVELS.length) % LEVELS.length; const n = recLevel; back = home;
  panel(`<div class="pick"><button class="round" data-act="rec-prev" aria-label="-">${ICON.back}</button><h2>${n + 1}. ${LEVELS[n][save.data.lang]}</h2><button class="round flip" data-act="rec-next" aria-label="+">${ICON.back}</button></div><div id="board"><p>${t('load')}</p></div><div class="row">${me(save) ? btn('account', t('loggedIn')(esc(me(save).name))) : btn('account', t('join'), 1, 'cup')}${btn('back', t('back'), 0, 'back')}</div>`, 'wide');
  topTen(n).then(top => { const b = $('board'); if (b && recLevel === n) b.innerHTML = top.length ? `<ol>${top.map((r, k) => `<li><b>${k + 1}</b><span class="${me(save) && r.name === me(save).name ? 'you' : ''}">${esc(r.name)}</span><i>${ICON.ghost}${+r.ghosts}</i><em>${(+r.time).toFixed(2)}s</em></li>`).join('')}</ol>` : `<p>${t('none')}</p>`; }, () => { const b = $('board'); if (b && recLevel === n) b.innerHTML = `<p>${t('noNet')}</p>`; });
}
// Account pages. The username is fixed; there is no name to re-type after signup.
function account() {
  back = mode === 'end' && won ? () => panel(won, 'wide') : home; const u = me(save);
  if (!u) return auth('signup');
  panel(`<div class="who">${ICON.user}<h2>${esc(u.name)}</h2></div><div class="stack">${btn('records', t('records'), 1, 'cup')}${save.data.located !== 'yes' ? `<div class="row">${btn('reloc', t('shareLoc'), 0, 'pin')}</div>` : ''}<div class="row">${btn('logout', t('logout'), 0, 'out')}${btn('del-acct', t('delAcc'), 0, 'trash')}</div>${btn('back', t('back'), 0, 'back')}</div>`, 'wide');
}
function auth(kind) {
  const s = kind === 'signup';
  panel(`<h2>${t(s ? 'signup' : 'login')}</h2><input id="em" type="email" maxlength="120" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="${t('email')}"><input id="pw" type="password" maxlength="64" autocomplete="${s ? 'new-password' : 'current-password'}" placeholder="${t('password')}">${s ? `<input id="nm" maxlength="16" autocomplete="nickname" placeholder="${t('nameH')}"><p class="fine">${t('acctFine')}</p>` : ''}<p id="err" class="err"></p><div class="row">${btn(s ? 'do-signup' : 'do-login', t(s ? 'makeAcc' : 'login'), 1, s ? 'user' : 'out')}${btn(s ? 'auth-login' : 'auth-signup', t(s ? 'haveAcc' : 'noAcc'))}${after === 'menu' ? btn('guest', t('guestPlay')) : btn('back', t('back'), 0, 'back')}</div>`);
  setTimeout(() => $('em')?.focus(), 50);
}
// The consent screen, shown once after making or joining an account. The player types nothing.
function consent() { panel(`<h2>${t('consentT')}</h2><p>${t('consentP')}</p><div class="row">${btn('consent-yes', t('consentYes'), 1)}${btn('consent-no', t('consentNo'))}</div>`); }
const goDest = () => after === 'menu' ? home() : after === 'home' ? account() : records(after);
const afterAuth = () => (!save.data.located && me(save)) ? consent() : goDest();
// GPS gives the point; it is rounded to ~1 km here before it ever leaves the phone. BigDataCloud turns it into an area name.
async function grabLocation() {
  // Native GPS via Capacitor on the phone (reliable), the browser's own geolocation on the web - same API either way.
  try { await Geolocation.requestPermissions(); } catch { /* web, or already answered */ }
  let pos;
  // GPS first (accurate, ~tens of metres), fresh fix - no stale cache. Only if that fails (indoors, no fix) fall back to coarse network location.
  try { pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }); }
  catch { pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }); }
  const lat = Math.round(pos.coords.latitude * 100) / 100, lng = Math.round(pos.coords.longitude * 100) / 100; let area = '';
  try { const g = await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`, { signal: AbortSignal.timeout?.(8000) })).json(); area = [g.locality || g.city, g.principalSubdivision, g.countryName].filter(Boolean).join(', ').slice(0, 48); } catch { /* coords still fine without a name */ }
  return { area, lat, lng };
}
async function shareLocation() {
  panel(`<h2>${t('consentWork')}</h2>`);
  try { await setLocation(save, await grabLocation()); }
  catch (e) { if (e && e.code === 1) { save.data.located = 'no'; save.write(); } } // denied: do not ask again. Other errors (timeout, no fix): ask again next time.
  goDest();
}
async function doAuth(kind) {
  const email = $('em').value.trim(), pass = $('pw').value, name = ($('nm')?.value || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ($('err').textContent = t('bademail'), $('em').focus());
  if (pass.length < 6) return ($('err').textContent = t('badpass'), $('pw').focus());
  if (kind === 'signup' && name.length < 2) return ($('err').textContent = t('badname'), $('nm').focus());
  panel(`<h2>${t('load')}</h2>`);
  const r = await (kind === 'signup' ? signup : login)(save, { email, pass, name, v: VERSION });
  if (r.ok) return afterAuth();
  auth(kind); if ($('em')) $('em').value = email; if (kind === 'signup' && $('nm')) $('nm').value = name; $('err').textContent = t(r.error === 'net' ? 'netErr' : r.error);
}
function idea() { back = home; panel(`<h2>${t('ideaT')}</h2><p>${t('ideaP')}</p><textarea id="tx" maxlength="500" rows="3" placeholder="${t('ideaH')}"></textarea><div class="row">${btn('idea-ok', t('send'), 1)}${btn('back', t('back'), 0, 'back')}</div>`); }
function submitRun() { flush(save, VERSION, level).then(r => { const e = $('rank'); if (r && e) e.textContent = t('rank')(r.rank); }); }
function help() { panel(`<h2>${t('help')}</h2><div class="legend">${t('legend').map((x, i) => `<div>${LEGEND[i]}<span>${x}</span></div>`).join('')}</div><div class="row">${btn('tutorial', t('playTut'), 1, 'play')}${btn(mode === 'pause' ? 'pause' : 'home', t('back'), 0, 'back')}</div>`, 'wide'); }
function levels() { const o = open(); panel(`<h2>${t('levels')}</h2><div class="levels">${LEVELS.map((l, i) => `<button class="c${i % 4}" data-act="lv" data-i="${i}" aria-label="${i + 1}. ${l[save.data.lang]}" ${i > o ? 'disabled' : ''}><b>${i > o ? ICON.lock : i + 1}</b><small>${starRow(save.data.stars[i] || 0)}</small></button>`).join('')}</div><div class="row">${btn('home', t('back'), 0, 'back')}</div>`, 'wide'); }
function settings() { const d = save.data, row = (a, l, v, s = '') => `<div class="set"><span>${l}${s && `<small>${s}</small>`}</span>${btn(a, v)}</div>`; panel(`<h2>${t('settings')}</h2><div class="sets">${row('lang', t('lang'), d.lang === 'ur' ? 'Roman Urdu' : 'English')}${row('sound', t('sound'), t(d.sound ? 'on' : 'off'))}${row('quality', t('quality'), t(d.quality))}</div>${me(save) ? `<div class="set who"><span>${t('account')}<small>${esc(me(save).name)}</small></span></div><div class="row">${btn('logout', t('logout'), 0, 'out')}${btn('del-acct', t('delAcc'), 0, 'trash')}</div>` : ''}<div class="row">${btn('story', t('playStory'), 0, 'chat')}</div><div class="row">${btn(mode === 'pause' ? 'pause' : 'home', t('back'), 0, 'back')}</div>`, 'wide'); }
function pause() { mode = 'pause'; stick(null); panel(`<h2>${t('paused')}</h2><p>${t('goal')(LEVELS[level])}</p><div class="stack">${btn('resume', t('resume'), 1, 'play')}<div class="row">${btn('again', t('again'), 0, 'redo')}${ghosts.length && tut === null ? btn('undo', t('undo'), 0, 'undo') : ''}${btn('restart', t('restart'), 0, 'first')}</div><div class="row">${btn('levels', t('levels'), 0, 'grid')}${btn('help', t('help'), 0, 'help')}${btn('settings', t('settings'), 0, 'gear')}</div>${native() ? `<div class="row">${btn('quit', t('quit'), 0, 'out')}</div>` : ''}</div>`, 'wide'); }
function ended() {
  const l = LEVELS[level], room = ghosts.length < l.max;
  if (tut !== null && sim.state !== 'won') { if (tut < 3) return go(); tut = 3; go(); return coach(t('tutLate')); }
  mode = 'end'; stick(null);
  if (sim.state === 'won') {
    const n = stars(l, ghosts.length, sim.tick), was = tut !== null; tut = null; if (was) save.data.tut = true; if (n > (save.data.stars[level] || 0)) { save.data.stars[level] = n; save.data.starsDirty = true; } bestRun(save, level, sim.tick, ghosts.length); save.write(); snd.play('win'); view.fx('win'); buzz([30, 40, 60]); const last = level === LEVELS.length - 1;
    won = `<div class="stars" role="img" aria-label="${n}/3">${starRow(n)}</div><h2>${t('winT')}</h2><p>${was ? t('tutDone') : STORY[save.data.lang][level].win}</p>${was ? '' : `<p class="mini">${t('winP')(ghosts.length, (sim.tick / HZ).toFixed(1))} ${last ? t('done') : t('goal')(l)}</p>`}<div class="stack">${last ? '' : btn('next', t('next'), 1, 'play')}<div class="row">${btn('restart', t('restart'), 0, 'first')}${btn('levels', t('levels'), 0, 'grid')}${API ? (me(save) ? `<button class="btn" data-act="records">${ICON.cup}<span id="rank">${t('records')}</span></button>` : btn('account', t('join'), 0, 'cup')) : ''}</div></div>`; panel(won, 'late'); if (me(save)) submitRun();
  } else {
    const c = sim.state === 'caught'; snd.play('caught'); view.fx('caught'); buzz(120);
    panel(`<h2 class="bad">${t(c ? 'caughtT' : 'timeT')}</h2><p>${c ? t(sim.cause) : ''} ${room ? (c ? '' : t('timeP')) : t('full')}</p><div class="stack">${btn('again', t('again'), 1, 'redo')}<div class="row">${room ? btn('keep', t('decoy'), 0, 'ghost') : ''}${ghosts.length ? btn('undo', t('undo'), 0, 'undo') : ''}${btn('restart', t('restart'), 0, 'first')}</div></div>`, 'late');
  }
}
const ACT = {
  play: () => { if (!save.data.heardStory) { save.data.heardStory = true; save.write(); cutscene(INTRO[save.data.lang], { audio: true, mood: 'calm', onDone: () => begin(open()) }); } else begin(open()); }, 'cine-skip': finishCine, records: () => records(), 'rec-prev': () => records(recLevel - 1), 'rec-next': () => records(recLevel + 1), back: () => back(), idea,
  account: () => { after = $('board') ? recLevel : (mode === 'end' ? level : 'home'); account(); }, 'auth-signup': () => auth('signup'), 'auth-login': () => auth('login'), 'do-signup': () => doAuth('signup'), 'do-login': () => doAuth('login'), 'consent-yes': shareLocation, 'consent-no': () => { save.data.located = 'no'; save.write(); goDest(); }, reloc: () => { after = 'home'; consent(); }, guest: () => { save.data.guest = true; save.write(); home(); }, quit: () => { try { window.Capacitor?.Plugins?.App?.exitApp?.(); } catch { /* web */ } }, logout: async () => { await logout(save); save.data.guest = true; save.write(); home(); }, 'del-acct': () => panel(`<h2 class="bad">${t('delAcc')}</h2><p>${t('delAsk')}</p><div class="row">${btn('del-yes', t('delYes'), 1, 'trash')}${btn('account', t('back'), 0, 'back')}</div>`), 'del-yes': async () => { panel(`<h2>${t('load')}</h2>`); await delAccount(save); home(); },
  'idea-ok': () => { const v = $('tx').value.trim(); if (v.length < 3) return $('tx').focus(); panel(`<h2>${t('load')}</h2>`); sendIdea(save, v, VERSION).then(ok => panel(`<h2>${t(ok ? 'thanks' : 'later')}</h2><div class="row">${btn('home', t('back'), 1, 'back')}</div>`)); }, levels: () => { mode = 'menu'; tut = null; levels(); }, settings, home, help, tutorial: startTut, story: () => snd.narrate(save.data.lang), start: () => { save.data.tips[level] = true; go(); }, lv: e => begin(+e.dataset.i), resume: () => { mode = 'play'; panel(); coach(); }, again: () => { if (tut !== null && !ghosts.length) { tut = 0; walked = 0; } else if (tut !== null) tut = 3; go(); }, keep, pause,
  undo: () => { ghosts.pop(); go(); }, restart: () => tut !== null ? startTut() : begin(level, true), next: () => begin(level + 1),
  lang: () => { save.data.lang = save.data.lang === 'ur' ? 'en' : 'ur'; settings(); }, sound: () => { save.data.sound = !save.data.sound; snd.setSound(save.data.sound); settings(); },
  quality: () => { const q = ['auto', 'low', 'medium', 'high']; save.data.quality = q[(q.indexOf(save.data.quality) + 1) % 4]; if (save.data.quality === 'auto') { save.data.auto = null; autoQ.i = first; } applyQ(); settings(); },
};
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; snd.unlock(); snd.play('tap'); ACT[b.dataset.act](b); save.write(); });
$('pause').innerHTML = ICON.pause; $('redo').innerHTML = ICON.redo;
$('pause').onclick = () => mode === 'play' && pause(); $('redo').onclick = () => mode === 'play' && ACT.again(); $('skip').onclick = () => { save.data.tut = true; save.write(); begin(0); };
$('commit').onclick = () => mode === 'play' && ghosts.length < LEVELS[level].max && sim.tick > 10 && (tut === null || tut === 2) && keep();

// Floating stick: touch anywhere on the left 60% of the screen.
let sid = null, sx = 0, sy = 0; const keys = new Set();
function stick(e) { if (!e) { sid = null; $('stick').hidden = true; input = [0, 0]; return; } let dx = e.clientX - sx, dy = e.clientY - sy; const d = Math.hypot(dx, dy), m = Math.min(d, 50); if (d) { dx /= d; dy /= d; } $('stick').firstChild.style.transform = `translate(${dx * m}px,${dy * m}px)`; const p = m < 9 ? 0 : Math.min(1, m / 38); input = [dx * p, dy * p]; }
addEventListener('pointerdown', e => { snd.unlock(); if (mode !== 'play' || sid !== null || e.target.closest('button') || e.clientX > innerWidth * 0.6) return; sid = e.pointerId; sx = e.clientX; sy = e.clientY; Object.assign($('stick').style, { left: sx + 'px', top: sy + 'px' }); $('stick').hidden = false; stick(e); });
addEventListener('pointermove', e => { if (e.pointerId === sid) stick(e); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === sid) stick(null); });
addEventListener('keydown', e => { if (e.repeat) return; snd.unlock(); if (e.code === 'Escape') mode === 'play' ? pause() : mode === 'pause' && ACT.resume(); if (e.code === 'KeyG') $('commit').click(); if (e.code === 'KeyR' && mode === 'play') ACT.again(); keys.add(e.code); }); addEventListener('keyup', e => keys.delete(e.code));
function move() { const k = (a, b) => (keys.has(a) || keys.has(b)) ? 1 : 0; let x = k('ArrowRight', 'KeyD') - k('ArrowLeft', 'KeyA'), y = k('ArrowDown', 'KeyS') - k('ArrowUp', 'KeyW'); if (!x && !y) return input; const l = Math.hypot(x, y); return [x / l, y / l]; }

let stride = 0;
function tick(ix, iy) {
  const down = sim.plates.filter(p => p.down).length, opened = sim.doors.filter(d => d.open).length, had = sim.hasLoot, seen = sim.seen; prev = { ...sim.p }; sim.step(ix, iy);
  walked += Math.hypot(sim.p.x - prev.x, sim.p.y - prev.y); stride += Math.hypot(sim.p.x - prev.x, sim.p.y - prev.y); if (stride > 0.5) { stride = 0; snd.play('step'); view.fx('step'); }
  if (sim.plates.filter(p => p.down).length > down) { snd.play('plate'); if (sim.plates.some(p => p.down && Math.hypot(p.x - sim.p.x, p.y - sim.p.y) < 0.5)) view.fx('plate'); } if (sim.doors.filter(d => d.open).length !== opened) snd.play('door'); if (sim.hasLoot && !had) { snd.play('loot'); view.fx('loot'); buzz(40); aim(); } if (sim.seen && !seen) snd.play('alert');
  const left = LOOP - sim.tick; if (left <= 5 * HZ && left % HZ === 0) snd.play('tick');
  if (tut !== null) lesson(); if (sim.state !== 'play') ended();
}
let shown = {}, odd = false; const show = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } }; // touch the page only when a value changes
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - lastT) / 1000; if (mode !== 'play' && raw < 0.024 && (odd = !odd)) return; // menus run at half rate to save battery
  const dt = Math.min(0.1, raw); lastT = now;
  // The tutorial's first steps wait for the player: time only runs while moving.
  if (mode === 'play') { acc += dt * HZ * speed; while (acc >= 1 && mode === 'play') { acc--; const m = bot ? bot() : move(); if (tut !== null && tut < 3 && !m[0] && !m[1]) { prev = { ...sim.p }; continue; } tick(...m); } } else acc = 0;
  show('meter', mode === 'play' ? Math.round(sim.meter * 20) / 20 : 0, v => { $('danger').style.opacity = v; });
  if (mode === 'play') { const s = (LOOP - sim.tick) / HZ; show('secs', Math.ceil(s), v => { $('secs').textContent = v; $('clock').className = v < 6 ? 'low' : ''; }); show('arc', Math.round(s * 4), v => { $('arc').style.strokeDashoffset = 163.4 * (1 - v / 120); }); show('goal', sim.hasLoot ? 'getOut' : 'getLoot', v => { $('goal').textContent = t(v); }); }
  view.frame(prev, mode === 'play' ? Math.min(1, acc) : 1, dt || 0.016, now / 1000);
  if (save.data.quality === 'auto' && mode === 'play' && raw < 0.5 && !document.hidden) {
    if (autoQ.skip > 0) autoQ.skip--; else { autoQ.n++; autoQ.sum += raw; }
    if (autoQ.sum > 1.2) { const fps = autoQ.n / autoQ.sum; autoQ.n = autoQ.sum = 0; if (fps < 46 && autoQ.i < STEPS.length - 1) { autoQ.i = Math.min(STEPS.length - 1, autoQ.i + (fps < 24 ? 2 : 1)); save.data.auto = autoQ.i; save.write(); applyQ(); } }
  }
}
let bot = null, speed = 1;
addEventListener('resize', () => view.resize());
document.addEventListener('visibilitychange', () => { snd.sleep(document.hidden); if (document.hidden && mode === 'play') pause(); });
if (Capacitor.isNativePlatform()) App.addListener('backButton', () => { if (mode === 'play') pause(); else if (mode === 'pause') ACT.resume(); else if ($('panel').classList.contains('home')) App.exitApp(); else home(); });
snd.setSound(save.data.sound); view = new View($('c')); [view.q, view.scale] = grade(); level = 0; load(); view.resize(); home(); flush(save, VERSION); addEventListener('online', () => flush(save, VERSION)); requestAnimationFrame(n => { lastT = n; frame(n); });
if (location.hash === '#dev') window.dev = { begin: i => begin(i, true), start: begin, get tut() { return tut; }, move, keep: () => $('commit').click(), view, save, get sim() { return sim; }, get mode() { return mode; }, set bot(f) { bot = f; }, set speed(v) { speed = v; }, autoQ };
