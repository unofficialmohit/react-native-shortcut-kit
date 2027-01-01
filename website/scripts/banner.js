// Draws the art of the banner: a path of pixels through dashed orbits. Prints an SVG.
// node scripts/banner.js "#306998,#5a9fd4" "#ffd43b,#ffe873" "5r 6u 6r 7d 6r 9u 6r 5d 4r" > theme/assets/banner.svg
//   colors of the path from its start, colors towards its end, and optionally the steps: right, up, down, left
const [first = '#4a28be,#8232ff', last = '#4a7bd6,#38bdd6', steps = '5r 6u 6r 7d 6r 9u 6r 5d 4r'] = process.argv.slice(2);
const MOVES = { r: [1, 0], l: [-1, 0], u: [0, -1], d: [0, 1] };
const path = [[0, 11]];
for (const step of steps.split(' ')) {
  const [dx, dy] = MOVES[step.at(-1)];
  for (let i = 0; i < parseInt(step, 10); i += 1) path.push([path.at(-1)[0] + dx, path.at(-1)[1] + dy]);
}
const mix = (colors, at) => {
  const [a, b] = colors.split(',').map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * at).toString(16).padStart(2, '0')).join('')}`;
};
const turn = Math.round(path.length * 0.59);
const cells = path.map(([x, y], i) => {
  const early = i < turn;
  const fill = early ? mix(first, i / (turn - 1)) : mix(last, (i - turn) / Math.max(1, path.length - 1 - turn));
  const opacity = early ? (0.22 + 0.78 * Math.min(1, i / (turn - 6))).toFixed(2) : 1;
  return `<rect x="${40 + x * 24}" y="${20 + y * 24}" width="22" height="22" fill="${fill}" opacity="${opacity}"/>`;
});
const [glow, line] = first.split(',');
const orbits = [[330, 120, -14], [360, 150, 18], [260, 170, 40]].map(([rx, ry, turn2]) => `<ellipse cx="420" cy="190" rx="${rx}" ry="${ry}" transform="rotate(${turn2} 420 190)"/>`);
const dots = [[96, 60, 6], [250, 330, 4], [700, 40, 8], [770, 300, 5], [560, 350, 6], [180, 210, 4], [640, 120, 4]].map(([x, y, s]) => `<rect x="${x}" y="${y}" width="${s}" height="${s}"/>`);
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 380" width="840" height="380" fill="none"><defs><radialGradient id="g"><stop stop-color="${glow}" stop-opacity=".8"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs><ellipse cx="470" cy="190" rx="400" ry="230" fill="url(#g)"/><g stroke="${line}" stroke-opacity=".5" stroke-dasharray="3 5">${orbits.join('')}</g><g fill="${last.split(',')[0]}" opacity=".75">${dots.join('')}</g><g shape-rendering="crispEdges">${cells.join('')}</g></svg>`);
