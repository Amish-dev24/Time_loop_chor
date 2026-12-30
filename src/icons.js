const i = (d, x = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${x}>${d}</svg>`, F = d => i(`<path d="${d}"/>`, 'fill="currentColor"'), L = d => i(`<path d="${d}"/>`, 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"');
export const ICON = {
  play: F('M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5z'), pause: F('M6 5h4.2v14H6zM13.8 5H18v14h-4.2z'), redo: L('M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5'), undo: L('M8 4 4 8l4 4M4 8h10a5 5 0 0 1 0 11h-4'), first: L('M6 5v14M19 5.5v13L9.5 12z'), back: L('M14.5 5 8 12l6.5 7'),
  grid: F('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'), help: L('M8.5 8.5a3.6 3.6 0 1 1 5.2 3.2c-1.2.7-1.7 1.3-1.7 2.8M12 19.2v.1'), gear: L('M4 7h9M18 7h2M4 17h2M11 17h9M15.5 4.8v4.4M8.5 14.8v4.4'),
  cup: F('M7 3h10v2h4v3a5 5 0 0 1-4.600 5A5 5 0 0 1 13 15.900V18h4v3H7v-3h4v-2.100A5 5 0 0 1 7.600 13 5 5 0 0 1 3 8V5h4zM5 7v1a3 3 0 0 0 2 2.800V7zm12 0v3.800A3 3 0 0 0 19 8V7z'), chat: F('M5 3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 4.500V17H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z'),
  star: F('M12 2.2l3 6.3 6.9.9-5 4.8 1.200 6.900L12 17.700l-6.100 3.400 1.200-6.900-5-4.800 6.900-.9z'), lock: F('M7 10V7.500a5 5 0 0 1 10 0V10h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2.500 0h5V7.500a2.500 2.500 0 0 0-5 0z'),
  ghost: i('<path d="M12 2a7.500 7.500 0 0 0-7.500 7.500V21l2.600-2 2.400 2 2.500-2 2.500 2 2.400-2 2.600 2V9.500A7.500 7.500 0 0 0 12 2z"/><circle cx="9.300" cy="10" r="1.600" fill="#1b1036"/><circle cx="14.700" cy="10" r="1.600" fill="#1b1036"/>', 'fill="currentColor"'),
};
const P = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
// Pictures for the help page: ghost, plate, watchman, camera, laser, treasure.
export const LEGEND = [
  P('<path d="M24 5a14 14 0 0 0-14 14v23l5-4 4.500 4 4.500-4 4.500 4 4.500-4 5 4V19A14 14 0 0 0 24 5z" fill="#37d8ff"/><circle cx="19" cy="20" r="3" fill="#1b1036"/><circle cx="29" cy="20" r="3" fill="#1b1036"/>'),
  P('<ellipse cx="17" cy="35" rx="13" ry="7" fill="#33284e"/><ellipse cx="17" cy="32" rx="10" ry="5" fill="#ffb31a"/><rect x="30" y="9" width="14" height="30" rx="2" fill="#9a4f28"/><rect x="29" y="6" width="16" height="5" rx="2" fill="#ffb31a"/><circle cx="37" cy="25" r="3.500" fill="none" stroke="#ffb31a" stroke-width="2.500"/>'),
  P('<path d="M24 25 46 13v26z" fill="#ffd23c" opacity=".65"/><circle cx="17" cy="25" r="11" fill="#b87848"/><path d="M5 21a12 11 0 0 1 24 0q-12-5-24 0z" fill="#e23a3a"/><circle cx="17" cy="9" r="3" fill="#ffd84a"/><circle cx="14" cy="24" r="1.700" fill="#1c1210"/><circle cx="22" cy="24" r="1.700" fill="#1c1210"/><path d="M10 31q4-4 8-1 4-3 8 1-4 1-8 0-4 1-8 0z" fill="#1c1210"/>'),
  P('<path d="M26 20 46 8v28z" fill="#ff3a4c" opacity=".65"/><rect x="6" y="13" width="20" height="13" rx="3" fill="#f4f0ff"/><rect x="5" y="11" width="22" height="4" rx="2" fill="#ff3b4e"/><circle cx="25" cy="20" r="4" fill="#ff2b3c"/><path d="M13 26v14h5V26z" fill="#6b5b92"/>'),
  P('<rect x="5" y="8" width="6" height="33" rx="2" fill="#6b5b92"/><rect x="37" y="8" width="6" height="33" rx="2" fill="#6b5b92"/><path d="M11 15h26M11 24h26M11 33h26" stroke="#ff2338" stroke-width="3.500"/>'),
  P('<path d="M7 22h34v18a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" fill="#b0552a"/><path d="M9 21q3-9 9-6 3-7 9-3 7-2 11 9z" fill="#ffc530"/><path d="M6 20h36v5H6z" fill="#ffc83c"/><path d="m24 5 4 5-4 6-4-6z" fill="#ff2458"/><rect x="21" y="26" width="6" height="7" rx="1.500" fill="#ffe3b0"/>'),
];
