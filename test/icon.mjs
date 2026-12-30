// Draws the app icon and writes every Android size.
import { chromium } from 'playwright-core'; import fs from 'fs';
const thief = `<g transform="translate(256 262)"><g opacity=".55" fill="#37d8ff" transform="translate(78 0)"><path d="M-95 130V-10a95 105 0 0 1 190 0v140z"/></g><path fill="#262a36" d="M-112 130V-10a112 122 0 0 1 224 0v140z"/><ellipse cy="-6" rx="76" ry="66" fill="#c08a5e"/><path fill="#c8242f" d="M-80 6q80 34 160 0v56q-80 48-160 0z"/><ellipse cx="-29" cy="-16" rx="15" ry="17" fill="#fff"/><ellipse cx="29" cy="-16" rx="15" ry="17" fill="#fff"/><circle cx="-24" cy="-14" r="8"/><circle cx="34" cy="-14" r="8"/></g>`;
const ring = `<circle cx="256" cy="256" r="196" fill="none" stroke="#ffffff22" stroke-width="26"/><path d="M256 60a196 196 0 1 1-170 98" fill="none" stroke="#ffc65c" stroke-width="26" stroke-linecap="round"/><path d="M62 118l18 62 60-22z" fill="#ffc65c"/>`;
const svg = (scale, bg, r = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" style="width:100vw;height:100vh;display:block">${bg ? `<rect width="512" height="512" rx="${r}" fill="#101a38"/>` : ''}<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${ring}${thief}</g></svg>`;
const br = await chromium.launch({ channel: 'chrome' }), p = await br.newPage();
const shot = async (n, s, path) => { await p.setViewportSize({ width: n, height: n }); await p.setContent(`<body style="margin:0;background:transparent">${s}</body>`); await p.screenshot({ path, omitBackground: true }); };
await shot(512, svg(0.95, true), 'public/icon.png');
const R = 'android/app/src/main/res/';
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) { await shot(48 * k, svg(0.92, true, 90), `${R}mipmap-${d}/ic_launcher.png`); await shot(48 * k, svg(0.82, true, 256), `${R}mipmap-${d}/ic_launcher_round.png`); await shot(108 * k, svg(0.58, false), `${R}mipmap-${d}/ic_launcher_foreground.png`); }
for (const f of ['ic_launcher', 'ic_launcher_round']) fs.writeFileSync(`${R}mipmap-anydpi-v26/${f}.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n`);
fs.writeFileSync(`${R}values/ic_launcher_background.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#101A38</color>\n</resources>\n`);
await br.close();
