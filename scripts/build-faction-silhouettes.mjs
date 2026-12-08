import { writeFileSync } from 'node:fs';

const silhouettes = {
  future: {
    P: ['m12 38 3-5 4-3v-6l-4-5 2-7 5.5-3.5L28 12l2 7-4 5v6l4 3 3 5-2 2H14Z', 'M18 16h9m-8 3h7m-3.5 5v7m-7 3h14'],
    N: ['M9 39v-5l5-5 2-7 7-5-3-7 9 3 4 6 3 1-1 6-7 2-4-2-2 6 10 2 3 5Z', 'm20 26 4-6 7-1m-4 4h6m-18 12h14'],
    B: ['M11 39l3-5 5-3 1-5-5-3-2-7 9.5-11L32 16l-2 7-5 3 1 5 5 3 3 5Z', 'm22.5 8 4.5 8-4.5 7-4.5-7 4.5-8Zm-5 24h10m-12 4h14'],
    R: ['M10 39v-5l6-4V20l-4-4V7h6v5h2V7h5v5h2V7h6v9l-4 4v10l6 4v5Z', 'M17 18h11m-9 3v8m7-8v8m-3.5-9v10m-7 5h14'],
    Q: ['M9 39l3-5 6-3 1-7-7-5-4-8 7 2 2-5 5.5 4 5.5-4 2 5 7-2-4 8-7 5 1 7 6 3 3 5Z', 'm22.5 15 4 4-4 4-4-4Zm-8 20h16M11 15l5 4m18-4-5 4'],
    K: ['M10 39l3-5 6-3v-6l-5-2-3-6 3-6 6 2V8h-3V5h3V2h5v3h3v3h-3v5l6-2 3 6-3 6-5 2v6l6 3 3 5Z', 'M15 16l5 5h5l5-5m-7.5-5v15m-7 9h14'],
  },
  medieval: {
    P: ['M10 39l1-4 5-3 3-7-4-4v-6l2-4 5.5-3 5.5 3 2 4v6l-4 4 3 7 5 3 1 4-2 1H12Z', 'M17 18h11m-5.5-5v9m-5 5 5-2 5 2v3l-5 3-5-3Zm-4 10h18'],
    N: ['M8 39v-4l4-3 1-7 5-10 3-1 1-7 5 4 4-1 1 6 6 8-3 4-7-1-3-4-4 5v4l13 3v4Z', 'm15 27 5-9 5-1m4 2 2 1m-13 8 2 3m-6 5h17'],
    B: ['M10 39l2-5 6-3 2-6-6-4-1-4 5-6 4.5-6 4.5 6 5 6-1 4-6 4 2 6 6 3 2 5Z', 'm24 10-5 10m4-7 5 5m-4 6-6 3m-3 8h15'],
    R: ['M9 39v-4l5-3 2-10-4-5-1-9h5v4h3V8h7v4h3V8h5l-1 9-4 5 2 10 5 3v4Z', 'M13 17h19m-9.5 4-3 2v4l3 3 3-3v-4Zm-10 15h20'],
    Q: ['M8 39l3-5 7-4 2-6-6-4-4-7 7 2 1-7 4.5 6L27 8l1 7 7-2-4 7-6 4 2 6 7 4 3 5Z', 'M15 19h15m-7.5-2v12m-3-6h6m-11.5 13h17'],
    K: ['M9 39l3-5 6-3 2-7-5-2-3-6 4-4 4 2V8h-4V5h4V2h5v3h4v3h-4v6l4-2 4 4-3 6-5 2 2 7 6 3 3 5Z', 'M17 17l5.5 5 5.5-5m-9 7v7m7-7v7m-12 5h17'],
  },
  alien: {
    P: ['M7 39l6-5 4-7-3-5 2-6 2-7 4 3 5-5v6l4 5-1 5-5 5 3 4 8 7-8-1-6 3-6-2Z', 'M18 20q4-7 10-3m-10 4q2 5 7 3m-1 4-4 8m-1-5-4 4'],
    N: ['M7 39l5-5 2-10 7-12-1-6 6 4 6-4-1 9 5 3 2 6-4 4-7-4-4 6 2 4 13 5-9 1-7-2-8 3Z', 'M15 30q0-8 10-14m-5 12 5-3m5-7 3 3m-9 14 5 2'],
    B: ['M8 39l7-6 5-6-5-3-4-10 6 3 5.5-11L28 16l6-3-3 9-7 5 4 5 9 7-9-1-8 3-4-2Z', 'm22.5 14 4 6-4 5-4-5Zm-3.5 15-4 7m11-6 4 6'],
    R: ['M7 39l7-6 1-10-5-11 7 2 2-8 3.5 5 4.5-6 3 9 6-2-5 11-1 10 8 6-8-1-8 3-6-2Z', 'M17 19q6-4 12 0m-12 5q6-4 12 0m-12 5q6-4 12-1m-10 7 4-2 4 2'],
    Q: ['M6 39l8-6 4-8-5-5-4-10 7 5 2-8 4 7 6-9 1 9 8-6-5 12-6 6 5 8 8 5-11-1-8 3-5-2Z', 'm22 16 5 4-4 5-5-4Zm-8 5 5 1m11-3-3 4m-8 8-4 5m10-6 5 6'],
    K: ['M6 39l9-7 4-7-6-4-3-11 7 4 2-9 3 4 4-7 2 8 7-5-2 11-4 7-5 3 4 6 10 7-9-1-8 3-6-2Z', 'M14 17q6-4 9 1 3-6 9-4m-15 6q6 7 12 0m-6 6-3 8m-4-2-4 5m14-5 5 5'],
  },
};

const accents = { future: '#2b7fff', medieval: '#c8963e', alien: '#1f8a70' };
const base = {
  future: 'M12 37h21l3 2v3H9v-3Z',
  medieval: 'M12 36h21l1 2 3 1v3H8v-3l3-1Z',
  alien: 'm7 41 5-3 7 1 5-2 6 1 8 3-6 1-10-1-6 1Z',
};

for (const [faction, units] of Object.entries(silhouettes)) {
  for (const [role, [outline, details]] of Object.entries(units)) {
    for (const color of ['w', 'b']) {
      const id = `${faction}-${role.toLowerCase()}-${color}`;
      const ivory = color === 'w';
      const edge = ivory ? '#121417' : '#f4f1ea';
      const stops = ivory ? ['#fffdf5', '#f4f1ea', '#bbb8b1', '#e1ddd3'] : ['#555a61', '#2a2e33', '#121417', '#373b40'];
      const gradient = stops.map((shade, index) => `<stop offset="${[0, 0.38, 0.78, 1][index]}" stop-color="${shade}"/>`).join('');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="45" height="45"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">${gradient}</linearGradient></defs><path d="${outline}" fill="url(#${id})" stroke="${edge}" stroke-width="1.55" stroke-linejoin="round"/><path d="${base[faction]}" fill="url(#${id})" stroke="${edge}" stroke-width="1.35" stroke-linejoin="round"/><path d="${details}" fill="none" stroke="${accents[faction]}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`;
      writeFileSync(new URL(`../public/assets/pieces/${faction}/${color}${role}.svg`, import.meta.url), svg);
    }
  }
}
