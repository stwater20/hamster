// The home check on the care page. Thresholds are PDSA's; nothing leaves the page.
const f = document.querySelector('#check'), T = JSON.parse(f.dataset.t), out = f.querySelector('.res'), v = (n) => parseFloat(f.elements[n].value);
function run() {
  const min = v('kind'), L = Math.max(v('l'), v('w')), W = Math.min(v('l'), v('w')), b = v('b'), d = v('d'), t = v('t');
  const R = [
    [T.home, L >= 100 && W >= 50, L >= 100 && W >= 50 ? T.home_ok : T.home_no, isNaN(L + W)],
    [T.bed, b >= 25, b >= 25 ? T.bed_ok : T.bed_no.replace('{}', +(25 - b).toFixed(1)), isNaN(b)],
    [T.whl, d >= min, d >= min ? T.whl_ok : T.whl_no.replace('{}', min), isNaN(d)],
    [T.tmp, t >= 18 && t <= 21, t < 18 ? T.tmp_lo : t > 21 ? T.tmp_hi : T.tmp_ok, isNaN(t)],
  ];
  out.innerHTML = R.filter((r) => !r[3]).map(([n, ok, s]) => `<li class="${ok ? 'ok' : 'bad'}"><b>${n}</b><i>${ok ? T.ok : T.no}</i><span>${s}</span></li>`).join('');
}
f.addEventListener('input', run); f.addEventListener('submit', (e) => e.preventDefault()); run();
