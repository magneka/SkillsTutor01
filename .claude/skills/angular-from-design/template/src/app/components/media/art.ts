/** On-brand placeholder images as self-contained SVG data URIs, coloured with the live theme tokens. */
export function art(i: number, w = 800, h = 600): string {
  const css = (n: string) => (typeof document !== 'undefined' ? getComputedStyle(document.documentElement).getPropertyValue(n).trim() : '') || '#888888';
  const c = ['--primary', '--secondary', '--accent', '--extra1', '--extra2', '--primary-300', '--accent-300'].map(css);
  const a = c[i % 5], b = c[(i + 2) % 7], d = c[(i + 4) % 7];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${w * (0.2 + (i % 3) * 0.25)}" cy="${h * 0.32}" r="${h * 0.14}" fill="${d}" opacity=".9"/><path d="M0 ${h} L${w * 0.3} ${h * (0.45 + (i % 2) * 0.1)} L${w * 0.55} ${h * 0.75} L${w * 0.75} ${h * 0.5} L${w} ${h * 0.8} V${h}Z" fill="${c[1]}" opacity=".55"/><path d="M0 ${h} L${w * 0.25} ${h * 0.7} L${w * 0.6} ${h * 0.9} L${w} ${h * 0.65} V${h}Z" fill="${c[1]}" opacity=".8"/></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
