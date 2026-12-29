// Tool icons, the seven-star shape, Tanji's face and the video button.
const I = {
  mail: '<path d="M2 5H22V19H2ZM3 6L12 13L21 6M3 18L9 11M21 18L15 11"/>',
  hanger: '<path d="M9 7V5H11V4H14V5H15V8L12 10V12L21 17V19H3V17L12 12" stroke-linecap="square" stroke-linejoin="miter"/>',
  medal: '<path d="M7 3H17V5H19V13H17V15H7V13H5V5H7ZM8 15V21L12 19L16 21V15M10 9H14M12 7V11" stroke-linecap="square" stroke-linejoin="miter"/>',
  cam: '<path d="M3 8H7V6H9V4H15V6H17V8H21V20H3ZM9 11H15V17H9ZM18 11H19" stroke-linecap="square" stroke-linejoin="miter"/>',
  book: '<path d="M4 4H18V6H20V20H4ZM8 4V20M11 9H17M11 13H15" stroke-linecap="square" stroke-linejoin="miter"/>',
  gear: '<path d="M3 7H12M18 7H21M3 17H6M12 17H21M12 4H18V10H12ZM6 14H12V20H6Z" stroke-linecap="square" stroke-linejoin="miter"/>',
  menu: '<path d="M4 6H20M4 12H20M4 18H20" stroke-linecap="square" stroke-linejoin="miter"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', up: '<path d="M4 18V16H6V14H8V12H16V14H18V16H20V18M12 12V4M8 7H10V5H14V7H16" stroke-linecap="square" stroke-linejoin="miter"/>',
  paw: '<ellipse cx="12" cy="15.500" rx="4.200" ry="3.500"/><circle cx="6.200" cy="11" r="1.700"/><circle cx="10" cy="7.600" r="1.700"/><circle cx="14" cy="7.600" r="1.700"/><circle cx="17.800" cy="11" r="1.700"/>',
  auto: '<path d="M4 12V8H6V6H8V4H15V6H17V8H19M19 4V9H14M20 12V16H18V18H16V20H9V18H7V16H5M5 20V15H10" stroke-linecap="square" stroke-linejoin="miter"/>',
  look: '<circle cx="12" cy="12" r="3"/><path d="M4 9V5.500A1.500 1.500 0 0 1 5.500 4H9M15 4h3.500A1.500 1.500 0 0 1 20 5.500V9M20 15v3.500a1.500 1.500 0 0 1-1.500 1.500H15M9 20H5.500A1.500 1.500 0 0 1 4 18.500V15"/>',
  feed: '<path d="M3.500 12h17c0 4.500-3 7.500-6 7.500h-5c-3 0-6-3-6-7.500z"/><path d="M8 9.300c0-1.500 1-2.800 2-2.800s2 1.300 2 2.800M12.600 9.300c0-2 .900-4 2.100-4s2 1.700 1.900 4"/>',
  water: '<path d="M12 3.500c3 4 5.500 6.800 5.500 10.300a5.500 5.500 0 0 1-11 0C6.500 10.300 9 7.500 12 3.500z"/><path d="M9.300 14.200a2.800 2.800 0 0 0 2.300 2.600"/>',
  clean: '<path d="M14.500 3.500L11 11M7 11.500l8 3.600M6.800 11.600C6 15 5 17.500 3.500 19.500c4 1.300 8 1 11-.500l.700-4M9 14.500l-1.500 4.800M12 16l-.800 3.500"/>',
  treat: '<path d="M8.500 19c-2.500-3-2-8 1-12.500C10.800 4.500 13 3 14.500 4.200c1.600 1.300 1.400 4 .5 6.300-1.600 4.300-4 7.600-6.500 8.500z"/><path d="M8.500 19c3.500 1.500 7.500.500 9.500-4-2.500-.500-4.500.200-6 1.700M10.200 9.500l3.800 1.600M9 13l3.300 1.300M11.900 6.500l3.300 1.300"/>',
  hand: '<path d="M4 13.500l3-1.200c1.700-.600 3 .200 4.300 1.200h3a1.500 1.500 0 0 1 0 3H10"/><path d="M14.800 14.500l4-2.300a1.500 1.500 0 0 1 1.600 2.500L15.500 18.500c-2 1.300-5 1.300-7.500.300L4 17.500"/><path d="M12 9.800C9.500 8 9 6.800 9.300 5.600 9.700 4.300 11.300 4.200 12 5.500c.700-1.300 2.300-1.200 2.700.100.300 1.200-.200 2.400-2.700 4.200z"/>',
  check: '<rect x="4" y="8" width="16" height="11.500" rx="2.500"/><path d="M8.500 12.500a4.500 4.500 0 0 1 7 0l-2.200 1.700h-2.600zM12 14l1-2.500M7 8V5.500h10V8"/>',
  room: '<path d="M4 11.500L12 5l8 6.500M6 10v9.500h12V10"/><path d="M12 11.500v5M9.500 14h5"/>', eye: '<path d="M3 12c2.500-4 5.500-6 9-6s6.500 2 9 6c-2.500 4-5.500 6-9 6s-6.500-2-9-6z"/><circle cx="12" cy="12" r="2.600"/>',
  album: '<rect x="3.500" y="6.500" width="13" height="13" rx="1.500"/><path d="M7.500 6.500V4.800A1.300 1.300 0 0 1 8.800 3.500h10.400a1.300 1.300 0 0 1 1.300 1.300v10.400a1.300 1.300 0 0 1-1.300 1.300h-2.700M5.500 17l3.300-4 2.500 2.700 1.700-1.700 2 2"/>',
  fit: '<circle cx="12" cy="11.500" r="7.500"/><circle cx="12" cy="11.500" r="1.200"/><path d="M12 4v6.300M12 12.700V19M4.500 11.500h6.300M13.200 11.500h6.300M8 20.500h8"/>', bond: '<path d="M12 19.500C5.500 14.800 3.500 11.600 4.200 8.400 4.900 5 9.800 4.300 12 8c2.200-3.700 7.100-3 7.800.4.700 3.200-1.300 6.400-7.800 11.100z"/>',
  vet: '<path d="M6 4v5a4 4 0 0 0 8 0V4M10 13v2.500a4.500 4.500 0 0 0 9 0V13"/><circle cx="19" cy="10.800" r="2.200"/><path d="M4.500 4H7M13 4h2.500"/>', shop: '<path d="M5 9h14l-1.200 10.500H6.200z"/><path d="M8.500 11.500V8a3.500 3.500 0 0 1 7 0v3.500"/>', film: '<path d="M3 10H21V20H3ZM3 10V6H8V5H14V4H20V6H14V7H8V8H3M8 10V13M14 10V13M3 14H21" stroke-linecap="square" stroke-linejoin="miter"/>',
  bed: '<path d="M3 5V20M4 16H21V20M4 12H20V16M7 8H10V12H7ZM14 9H19V12H14Z" stroke-linecap="square" stroke-linejoin="miter"/>', play: '<path d="M8 5.500l11 6.500-11 6.500z"/>', home: '<path d="M4 11.500L12 5l8 6.500M6 10v9.500h12V10"/>',
};
export const ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
export const starSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 2H13V4H15V8H22V11H20V13H18V17H19V21H16V20H14V18H10V20H8V21H5V17H6V13H4V11H2V8H9V4H11Z"/></svg>';
export const FACE = '<canvas class="face" width="72" height="72" aria-hidden="true"></canvas>';
export const MV = { song: '5Q441QbUi_I', run: 'nUQgUz_bH-8', film: '2p3z7NVtHEY' }, TUBE = 'https://www.youtube.com/@hamster-tanji';
/** A still that turns into the YouTube player when pressed. Nothing plays or loads from YouTube's player before that. */
export const mv = (id, label, wide) => `<button class="mv${wide ? ' wide' : ''}" type="button" data-yt="${id}"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg"><span>${ic('play')}${label}</span></button>`;
export function bindMv(root, onPlay) {
  // Some video IDs have no large preview. A blocked or missing thumbnail
  // should leave a usable play button with a local image.
  const fallback = ({ target: img }) => {
    const id = img.parentElement?.dataset.yt;
    if (!id || img.tagName !== 'IMG' || !img.src.startsWith('https://i.ytimg.com/') || img.naturalWidth > 120) return;
    img.src = '/img/' + (id === MV.film ? 'film' : id === MV.run ? 'night-2' : 'sleep') + '-800.webp';
  };
  for (const img of root.querySelectorAll('[data-yt] img')) if (img.complete) fallback({ target: img });
  for (const type of ['error', 'load']) root.addEventListener(type, fallback, true);
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-yt]'); if (!b) return; e.preventDefault(); onPlay?.(); const f = document.createElement('iframe'); f.className = b.className; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = b.textContent.trim(); f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0&playsinline=1`; b.replaceWith(f); }); }
