#!/usr/bin/env python3
"""Generates every HTML page, the sitemap and the manifest. Edit tools/text.py, then run: python3 tools/build.py"""
import datetime, glob, hashlib, html, json, os, re, subprocess, sys
sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import text as X
from pixels import icon

SITE = 'https://hamster.sectools.tw'
LANGS = [('zh-Hant-TW', '', '繁中'), ('en', '/en', 'EN'), ('ja', '/ja', '日本語')]
OG = ['og.jpg', 'og-en.jpg', 'og-ja.jpg']
DAY = datetime.date.today().isoformat()
_src = sorted(glob.glob(os.path.join(ROOT, 'js/*.js')) + glob.glob(os.path.join(ROOT, 'css/*.css')) + [os.path.join(ROOT, 'vendor/three.js')])
V = hashlib.sha256(b''.join(open(f, 'rb').read() for f in _src)).hexdigest()[:8]  # changes with the code, so caches never mix versions
def asset_version(name):
    with open(os.path.join(ROOT, name), 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()[:8]

THREE = asset_version('vendor/three.js')
MODS = ['/js/' + os.path.basename(f) for f in _src if '/js/' in f and not f.endswith('care.js')]
IMPORTMAP = '<script type="importmap">' + json.dumps({'imports': {m: f'{m}?v={V}' for m in MODS}}, separators=(',', ':')) + '</script>\n'
# Only the playable page needs an unobstructed viewport. The host injects
# automatic ads after deployment, including an anchor over the touch controls.
# Allow the import map, local game, site metrics and Cloudflare checks. Video
# players run in their own frames, outside this script policy.
GAME_POLICY = """<meta http-equiv="Content-Security-Policy" content="script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com https://challenges.cloudflare.com https://www.googletagmanager.com https://www.google-analytics.com">"""
STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 2H13V4H15V8H22V11H20V13H18V17H19V21H16V20H14V18H10V20H8V21H5V17H6V13H4V11H2V8H9V4H11Z"/></svg>'

def game_text():
    """Reads the treasure and note text straight from the game, so both always agree."""
    cache = os.path.join(ROOT, 'tools', 'game-text.json')
    jsc = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'
    src = "globalThis.document={documentElement:{lang:'zh'}};import('%s/js/i18n.js').then((m)=>print(JSON.stringify({FINDS:m.FINDS,NOTES:m.NOTES})));" % ROOT
    if os.path.exists(jsc):
        tmp = os.path.join(ROOT, 'tools', '.dump.js'); open(tmp, 'w', encoding='utf8').write(src)
        out = subprocess.run([jsc, '-m', tmp], capture_output=True, text=True).stdout; os.remove(tmp)
        if out.startswith('{'): open(cache, 'w', encoding='utf8').write(json.dumps(json.loads(out), ensure_ascii=False, indent=1) + '\n')
    return json.load(open(cache, encoding='utf8'))
GT = game_text()
e = html.escape
plain = lambda s: re.sub(r'<[^>]+>', '', s)

def pic(name, alt, sizes, cls='', lazy=True):
    return f'<img{f" class={cls}" if cls else ""} src="/img/{name}-800.webp" srcset="/img/{name}-800.webp 800w, /img/{name}.webp 1600w" sizes="{sizes}" width="1600" height="1000" alt="{e(alt)}"{" loading=lazy" if lazy else ""} decoding="async">'

def nav(i, page, light=False):
    base = LANGS[i][1]; home = base + '/'; tail = {'home': '', 'care': 'care/', 'guide': 'guide/'}[page]; N = X.NAV
    a = lambda href, key, cls='': f'<a{f" class={cls}" if cls else ""} href="{href}"' + (' aria-current="page"' if key == page else '') + f'>{N[key][i]}</a>'
    langs = ''.join(f'<a href="{p}/{tail}" lang="{c}" hreflang="{c}"' + (' aria-current="true"' if k == i else '') + f'>{n}</a>' for k, (c, p, n) in enumerate(LANGS))
    if page == 'home':
        return f'<header class="top"><nav><a href="{home}guide/">{icon("book")}{N["guide"][i]}</a><a href="{home}care/">{icon("leaf")}{N["care"][i]}</a><a href="#tip">{icon("heart")}{N["tip"][i]}</a></nav><span class="lang">{langs}</span></header>'
    return f'<header class="top{" light" if light else ""}"><a class="brand" href="{home}"><img src="/icon.svg?v={V}" width="38" height="38" alt="">{X.NAME[i]}</a><nav>{a(home + "guide/", "guide", "w")}{a(home + "care/", "care", "w")}{a(("" if page == "home" else home) + "#tip", "tip", "w")}<span class="lang">{langs}</span></nav></header>'

def foot(i):
    h = LANGS[i][1] + '/'
    return f'<footer class="foot"><nav><a href="{h}">{X.NAME[i]}</a><a href="{h}guide/">{X.NAV["guide"][i]}</a><a href="{h}care/">{X.NAV["care"][i]}</a><a href="{X.KOFI}" rel="noopener">{X.NAV["tip"][i]}</a><a href="https://github.com/stwater20/hamster" rel="noopener">{X.FOOT["src"][i]}</a></nav><p>{X.FOOT["by"][i]}</p><p>{X.FOOT["tech"][i]}</p></footer>'

def tip(i):
    H = X.HOME
    return f'''<section class="tip" id="tip"><div class="tape">{pic('cheeks', '', '(max-width:760px) 88vw, 480px')}</div><div><h2>{H['tip_h'][i]}</h2>{''.join(f'<p>{p}</p>' for p in H['tip'][i])}<p class="acts2"><a class="treat" href="{X.KOFI}" target="_blank" rel="noopener">{H['tip_btn'][i]}</a></p><p class="also"><a href="{X.SUPPORT}" target="_blank" rel="noopener">{H['tip_more'][i]}</a><a href="{X.LINE}" target="_blank" rel="noopener">{H['tip_line'][i]}</a></p></div></section>'''

def shell(i, path, title, desc, body, extra='', cls='', scripts='', noindex=False):
    lang, base, _ = LANGS[i]; url = f'{SITE}{base}/{path}'; og = OG[i]
    policy = GAME_POLICY + '\n' if not path else ''
    alt = ''.join(f'<link rel="alternate" hreflang="{c}" href="{SITE}{p}/{path}">' for c, p, _ in LANGS) + f'<link rel="alternate" hreflang="x-default" href="{SITE}/{path}">'
    meta = '<meta name="robots" content="noindex">' if noindex else f'<link rel="canonical" href="{url}">{alt}'
    return f'''<!doctype html>
<html lang="{lang}"{f' class="{cls}"' if cls else ''}>
<head>
<meta charset="utf-8">
{policy}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{meta}
<meta name="theme-color" content="{'#fff1d5' if 'paper' in cls else '#101421'}">
<meta property="og:type" content="website"><meta property="og:site_name" content="{e(X.NAME[i])}"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="{['zh_TW', 'en_US', 'ja_JP'][i]}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg?v={V}" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v={V}"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/vendor/Cubic_11.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css?v={V}">
{extra}</head>
<body>
{body}
{scripts}</body>
</html>
'''

def ld(o): return f'<script type="application/ld+json">{json.dumps(o, ensure_ascii=False)}</script>\n'

def home(i):
    H = X.HOME; base = LANGS[i][1] + '/'
    def night(k):
        (t, d, a) = H['nights'][k]; no = H['nightno'][i].format(k + 1)
        if k == 6: return f'<li class="n7">{STAR}<h3><small>{no}</small>{t[i]}</h3><p>{d[i]}</p><button class="again" data-play>{X.NAV["play"][i]}</button></li>'
        return f'<li class="n{k + 1}">{pic(f"night-{k + 1}", a[i], "(max-width:760px) 100vw, 66vw")}<div><h3><small>{no}</small>{t[i]}</h3><p>{d[i]}</p></div></li>'
    facts = ''.join(f'<li><h3>{t[i]}</h3><p>{d[i]} <a class="cite" href="{u}" rel="noopener">{s}</a></p></li>' for t, d, s, u in H['facts'])
    ages = ''.join(f'<li><img src="/img/age-{k + 1}.webp" width="720" height="720" alt="{e(H["life_alt"][i][k])}" loading="lazy" decoding="async"><span>{H["life_age"][i][k]}</span></li>' for k in range(5))
    steps = ''.join(f'<div><dt>{t[i]}</dt><dd>{d[i]}</dd></div>' for t, d in H['life'])
    ids = dict(re.findall(r"(song|run|film): '([\w-]{11})'", open(os.path.join(ROOT, 'js', 'icons.js'), encoding='utf8').read())); assert len(ids) == 3
    play = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>'
    songs = ''.join(f'<button class="mv{" wide" if k == "film" else ""}" type="button" data-yt="{ids[k]}"><img src="https://i.ytimg.com/vi/{ids[k]}/{"maxresdefault" if k == "film" else "hqdefault"}.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><span>{play}{n[i]}</span></button>' for k, n in H['song'])
    more = ''.join(f'<div><dt>{t[i]}</dt><dd>{d[i]}</dd></div>' for t, d in H['more'])
    cell = lambda v: v if isinstance(v, str) else v[i]
    rows = ''.join(f'<tr><th scope="row">{r[0][i]}</th>' + ''.join(f'<td data-h="{H["ctl_head"][i][k + 1]}">{f"<kbd>{cell(v)}</kbd>" if isinstance(v, str) else cell(v)}</td>' for k, v in enumerate(r[1:])) + '</tr>' for r in H['ctl'])
    head = ''.join(f'<th scope="col">{h}</th>' if h else '<td></td>' for h in H['ctl_head'][i])
    faq = ''.join(f'<details><summary>{q[i]}</summary><p>{a[i]}</p></details>' for q, a in H['faq'])
    body = f'''{nav(i, 'home')}
<main>
<section id="hero">
<picture class="poster"><source media="(max-aspect-ratio:19/20)" srcset="/img/hero-m.webp?v={asset_version("img/hero-m.webp")}"><img src="/img/hero.webp?v={asset_version("img/hero.webp")}" alt="" fetchpriority="high"></picture>
<canvas id="scene" tabindex="-1" aria-label="{e(X.NAME[i])}"></canvas>
<div class="intro">
<h1><span class="title"><span aria-hidden="true" class="rim">{X.NAME[i]}</span><span>{X.NAME[i]}</span><i aria-hidden="true"></i><i aria-hidden="true"></i></span><small>{X.SUB[i]}</small></h1>
<div class="go">
<button id="start" disabled aria-live="polite" aria-atomic="true">{icon('star')}<span>{H['load'][i]}</span><i class="lamps" aria-hidden="true">{STAR * 7}</i></button>
<button id="retry" onclick="location.reload()">{H['retry'][i]}</button>
<button id="raise" disabled>{icon('heart')}<span>{H['raise_btn'][i]}</span></button>
<button id="film" disabled>{icon('movie')}<span>{H['film_btn'][i]}</span></button>
</div>
</div><div class="down"><a href="#story">{H['down'][i]}</a><button id="saves" type="button" hidden>{H['saves'][i]}</button></div>
</section>
<section class="story" id="story"><h2>{H['story_h'][i]}</h2><div><p>{H['lead'][i]}</p>{''.join(f'<p>{p}</p>' for p in H['story'][i])}</div><div class="seven" aria-hidden="true">{STAR * 7}</div></section>
<section class="week" id="nights"><header><h2>{H['nights_h'][i]}</h2><p>{H['nights_p'][i]}</p></header><ol>{''.join(night(k) for k in range(7))}</ol></section>
<section class="reel"><div class="wide"><img src="/img/film-800.webp" srcset="/img/film-800.webp 800w, /img/film.webp 1600w" sizes="100vw" width="1600" height="680" alt="{e(H['film_alt'][i])}" loading="lazy" decoding="async"></div><div class="cap2"><h2>{H['film_h'][i]}</h2><p>{H['film_p'][i]}</p><button class="again ghost" data-play="film">{H['film_btn'][i]}</button></div></section>
<div class="dawn"><p>{H['dawn'][i]}</p></div>
<div class="day">
<section class="life" id="life"><header><h2>{H['life_h'][i]}</h2><p>{H['life_p'][i]}</p></header><ol class="ages">{ages}</ol><dl>{steps}</dl><p class="go2"><button class="again" data-play="life">{H['life_cta'][i]}</button></p></section>
<section class="room"><header><h2>{H['room_h'][i]}</h2><p>{H['room_p'][i]}</p></header><div class="cmp"><img src="/img/room-b-800.webp" srcset="/img/room-b-800.webp 800w, /img/room-b.webp 1600w" sizes="(max-width:760px) 100vw, 90vw" width="1600" height="1000" alt="{e(H['room_b'][i])}" loading="lazy" decoding="async"><img class="a" src="/img/room-a-800.webp" srcset="/img/room-a-800.webp 800w, /img/room-a.webp 1600w" sizes="(max-width:760px) 100vw, 90vw" width="1600" height="1000" alt="{e(H['room_a'][i])}" loading="lazy" decoding="async"><input type="range" min="0" max="100" value="50" aria-label="{e(H['room_l'][i])}" oninput="this.parentNode.style.setProperty('--x',this.value+'%')"><i aria-hidden="true"></i></div></section>
<section class="real"><header><h2>{H['real_h'][i]}</h2><p>{H['real_p'][i]}</p></header>{pic('stand', '', '(max-width:900px) 100vw, 46vw', 'tall')}<ul>{facts}</ul><p class="go2"><a class="btn2" href="{base}care/">{H['care_cta'][i]}</a><span>{H['care_sub'][i]}</span></p></section>
<section class="extra"><h2>{H['more_h'][i]}</h2><dl>{more}</dl></section>
<section class="ctl"><h2>{H['ctl_h'][i]}</h2><p>{H['ctl_p'][i]}</p><table><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></section>
<section class="faq"><h2>{H['faq_h'][i]}</h2><div>{faq}</div></section>
{tip(i)}
</div>
<section class="song" id="song"><div><h2>{H['song_h'][i]}</h2><p>{H['song_p'][i]}</p><p><a href="{X.TUBE}" target="_blank" rel="noopener">{H['song_more'][i]}</a></p></div>{songs}</section>
</main>
{foot(i)}'''
    data = ld({'@context': 'https://schema.org', '@type': 'VideoGame', 'name': X.NAME[i] + ('：' if i != 1 else ': ') + X.SUB[i], 'alternateName': X.NAME[i], 'description': H['desc'][i], 'url': SITE + base, 'image': f'{SITE}/{OG[i]}', 'inLanguage': LANGS[i][0], 'gamePlatform': 'Web browser', 'applicationCategory': 'Game', 'operatingSystem': 'Any', 'genre': ['Adventure', 'Simulation'], 'playMode': 'SinglePlayer', 'isAccessibleForFree': True, 'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'TWD'}, 'author': {'@type': 'Organization', 'name': 'sectools.tw', 'url': 'https://sectools.tw'}})
    data += ld({'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q[i], 'acceptedAnswer': {'@type': 'Answer', 'text': plain(a[i])}} for q, a in H['faq']]})
    # The browser otherwise discovers the last dependency after four requests
    # in sequence. Every module in the map is required to reach the menu.
    preload = ''.join(f'<link rel="modulepreload" href="{m}?v={V}">\n'
                      for m in sorted(MODS, key=lambda m: m != '/js/main.js'))
    extra = f'<link rel="stylesheet" href="/css/game.css?v={V}">\n<link rel="preload" as="script" href="/vendor/three.js?v={THREE}">\n' + IMPORTMAP + preload + data
    fail = "document.documentElement.classList.add('load-error')"
    return shell(i, '', H['title'][i], H['desc'][i], body, extra, scripts=f'<script src="/vendor/three.js?v={THREE}" onerror="{fail}" defer></script>\n<script type="module" src="/js/main.js?v={V}" onerror="{fail}"></script>\n')

CITE = {k: n + 1 for n, (k, _, _) in enumerate(X.SOURCES)}
def cite(s): return re.sub(r'\[(PDSA|RSPCA|Wood Green|Merck|Hauzenberger|Reebs|Wikipedia)\]', lambda m: f'<sup><a href="#s{CITE[m[1]]}" title="{m[1]}">{CITE[m[1]]}</a></sup>', s)

def care(i):
    C = X.CARE; K = {k: v[i] for k, v in C['chk'].items()}
    num = lambda n, key, v, lo, hi: f'<label>{K[key]}<input type="number" inputmode="decimal" name="{n}" value="{v}" min="{lo}" max="{hi}"></label>'
    chk = f'''<form class="check" id="check" data-t="{e(json.dumps(K, ensure_ascii=False))}"><h2>{C['chk_h'][i]}</h2><p>{C['chk_p'][i]}</p><div class="fields"><label class="wide">{K['kind']}<select name="kind"><option value="20">{K['dwarf']}</option><option value="30">{K['syrian']}</option></select></label>{num('l', 'l', 60, 10, 400)}{num('w', 'w', 40, 10, 400)}{num('b', 'b', 5, 0, 200)}{num('d', 'd', 17, 5, 80)}{num('t', 't', 24, 0, 45)}</div><ul class="res" aria-live="polite"></ul></form>'''
    tab = ''.join(f'<tr><th scope="row">{a[i]}</th><td>{b[i]}</td><td class="src">' + '、'.join(f'<a href="#s{CITE[s]}">{s}</a>' for s in c).replace('、', '、' if i != 1 else ', ') + '</td></tr>' for a, b, c in C['tab'])
    secs = ''.join(f'<section id="{k}">{pic(im, "", "(max-width:900px) 100vw, 420px")}<div><h2>{t[i]}</h2>{"".join(f"<p>{cite(p)}</p>" for p in ps[i])}</div></section>' for k, t, im, ps in C['secs'])
    vet = ''.join(f'<div><dt>{a[i]}</dt><dd>{cite(b[i])}</dd></div>' for a, b in C['vet'])
    src = ''.join(f'<li id="s{n + 1}"><a href="{u}" rel="noopener">{t}</a></li>' for n, (_, t, u) in enumerate(X.SOURCES))
    toc = ''.join(f'<a href="#{k}">{t[i]}</a>' for k, t, _, _ in C['secs']) + f'<a href="#vet">{C["vet_h"][i]}</a>'
    body = f'''{nav(i, 'care', True)}
<main class="doc">
<header class="lede"><h1>{C['h1'][i]}</h1><p>{C['lead'][i]}</p></header>
{chk}
<section class="short"><h2>{C['tab_h'][i]}</h2><table><thead><tr>{''.join(f'<th scope="col">{h}</th>' for h in C['tab_head'][i])}</tr></thead><tbody>{tab}</tbody></table></section>
<nav class="toc">{toc}</nav>
<div class="secs">{secs}</div>
<section class="vet" id="vet"><h2>{C['vet_h'][i]}</h2><p>{C['vet_p'][i]}</p><dl>{vet}</dl></section>
<section class="plainsec"><h2>{C['game_h'][i]}</h2><ul>{''.join(f'<li>{x}</li>' for x in C['game'][i])}</ul><p><a class="btn2" href="{LANGS[i][1]}/">{X.NAV['play'][i]}</a></p></section>
<section class="plainsec sources"><h2>{C['src_h'][i]}</h2><p>{C['src_p'][i]}</p><ol>{src}</ol></section>
{tip(i)}
</main>
{foot(i)}'''
    data = ld({'@context': 'https://schema.org', '@type': 'Article', 'headline': C['h1'][i], 'description': C['desc'][i], 'inLanguage': LANGS[i][0], 'image': f'{SITE}/img/stand.webp', 'datePublished': '2026-12-24', 'dateModified': DAY, 'author': {'@type': 'Organization', 'name': 'sectools.tw', 'url': 'https://sectools.tw'}, 'citation': [u for _, _, u in X.SOURCES]})
    return shell(i, 'care/', C['title'][i], C['desc'][i], body, data, 'paper', f'<script type="module" src="/js/care.js?v={V}"></script>\n')

def guide(i):
    G = X.GUIDE; H = X.HOME
    nights = ''.join(f'<details><summary><small>{H["nightno"][i].format(k + 1)}</small>{H["nights"][k][0][i]}</summary><ol>{"".join(f"<li>{s}</li>" for s in n[i])}</ol></details>' for k, n in enumerate(G['nights']))
    finds = ''.join(f'<tr><th scope="row">{GT["FINDS"][k][i][0]}</th><td><details><summary>{["看位置", "Show me", "場所を見る"][i]}</summary>{v[i]}</details></td></tr>' for k, v in G['finds'].items())
    notes = ''.join(f'<tr><th scope="row">{n["t"][i]}</th><td>{n["how"][i][:1].upper() + n["how"][i][1:]}</td></tr>' for n in GT['NOTES'].values())
    assert len(G['finds']) == 12 and set(G['finds']) == set(GT['FINDS']) and len(GT['NOTES']) == 18
    body = f'''{nav(i, 'guide', True)}
<main class="doc">
<header class="lede"><h1>{G['h1'][i]}</h1><p>{G['lead'][i]}</p></header>
<section class="plainsec steps"><h2>{G['nights_h'][i]}</h2>{nights}</section>
<section class="plainsec"><h2>{G['quiet_h'][i]}</h2><ul>{''.join(f'<li>{x}</li>' for x in G['quiet'][i])}</ul></section>
<section class="plainsec"><h2>{G['auto_h'][i]}</h2><ul>{''.join(f'<li>{x}</li>' for x in G['auto'][i])}</ul></section>
<section class="plainsec"><h2>{G['life_h'][i]}</h2><ul>{''.join(f'<li>{x}</li>' for x in G['life'][i])}</ul></section>
<section class="plainsec" id="badges"><h2>{G['badges_h'][i]}</h2><p>{G['badges_p'][i]}</p></section>
<section class="plainsec" id="mail"><h2>{G['trail_h'][i]}</h2><p>{G['trail_p'][i]}</p><p>{G['trail_p2'][i]}</p></section>
<section class="plainsec"><h2>{G['finds_h'][i]}</h2><p>{G['finds_p'][i]}</p><table class="where"><tbody>{finds}</tbody></table></section>
<section class="plainsec"><h2>{G['notes_h'][i]}</h2><table><thead><tr>{''.join(f'<th scope="col">{h}</th>' for h in G['notes_head'][i])}</tr></thead><tbody>{notes}</tbody></table><p><a class="btn2" href="{LANGS[i][1]}/">{X.NAV['play'][i]}</a></p></section>
{tip(i)}
</main>
{foot(i)}'''
    return shell(i, 'guide/', G['title'][i], G['desc'][i], body, '', 'paper')

def write(path, s):
    p = os.path.join(ROOT, path); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf8').write(s); print(f'{len(s.encode()) // 1024:>4} KB  {path}')

for i, (_, base, _) in enumerate(LANGS):
    d = base.lstrip('/'); d = d + '/' if d else ''
    write(d + 'index.html', home(i)); write(d + 'care/index.html', care(i)); write(d + 'guide/index.html', guide(i))
write('icon.svg', icon('hamster').replace('aria-hidden="true"', 'xmlns="http://www.w3.org/2000/svg"') + '\n')
E4 = X.E404
write('404.html', shell(0, '404.html', E4['title'][0], E4['p'][0], f'<main class="lost">{pic("sleep", "", "100vw", "", False)}<div><h1>{E4["h1"][0]}</h1><p>{E4["p"][0]}</p><p><a class="btn2" href="/">{E4["a"][0]}</a></p><p lang="en">{E4["h1"][1]}. <a href="/en/">{E4["a"][1]}</a></p><p lang="ja">{E4["h1"][2]}。<a href="/ja/">{E4["a"][2]}</a></p></div></main>', noindex=True))
urls = ''
for path, pr in (('', '1.0'), ('care/', '0.8'), ('guide/', '0.6')):
    alts = ''.join(f'<xhtml:link rel="alternate" hreflang="{c}" href="{SITE}{p}/{path}"/>' for c, p, _ in LANGS) + f'<xhtml:link rel="alternate" hreflang="x-default" href="{SITE}/{path}"/>'
    for _, p, _ in LANGS: urls += f'<url><loc>{SITE}{p}/{path}</loc><lastmod>{DAY}</lastmod><priority>{pr}</priority>{alts}</url>\n'
write('sitemap.xml', f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n{urls}</urlset>\n')
write('robots.txt', f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
write('CNAME', 'hamster.sectools.tw')
write('manifest.webmanifest', json.dumps({'name': '關燈以後：碳吉的七個夜晚', 'short_name': '關燈以後', 'start_url': '/', 'display': 'fullscreen', 'background_color': '#101421', 'theme_color': '#101421', 'lang': 'zh-Hant-TW', 'icons': [{'src': '/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': '/icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'}]}, ensure_ascii=False, indent=1) + '\n')
