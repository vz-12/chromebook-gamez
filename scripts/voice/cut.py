#!/usr/bin/env python3
"""Cut ElevenLabs batch takes back into one clip per line (VOICE-PLAN.md).

    python3 scripts/voice/cut.py BATCHES.json STATUS.json [STATUS.json ...]
        [--raw DIR] [--out voice] [--picks picks.json]

BATCHES.json is what make.mjs wrote. Each STATUS file is a saved
creative_get_flow_run_status result; its `media` entries are matched to the
batches by prompt. The first take of each batch is used unless picks.json
names another ({"b07": 1}), or the first has no word timings and another has.
--at b68:1=10.9 puts cut 1 of b68 (the one after its second line) at 10.9 s
in the take used, for where neither the aligner nor the pauses find the
line's end (measured by ear or from the take's energy).

A take is cut between the last word of one line and the first of the next,
at the quietest 20 ms, then moved into the nearest real pause. Where the
words are comes from forcing the text onto the audio with pocketsphinx
(pip install pocketsphinx; its English model ships with it), or failing
that from the word timings ElevenLabs returns, which can drift. ElevenLabs
leaves the timings off long takes; transcribe those (creative_transcribe_audio
costs nothing) and put the words file in --words DIR as <generation_id>.json.
A take with no usable timings is skipped and reported, never guessed at.
Each clip is trimmed, faded, levelled and written as
voice/<who>/<name>-<hash>.opus, and voice/manifest.json lists them all.
"""
import argparse, difflib, hashlib, json, os, re, subprocess, sys, urllib.request
import numpy as np

SR = 44100
HOP = 0.01          # energy frames, seconds
TARGET_DB = -19.0   # voiced loudness each clip is brought to
PEAK = 0.89         # and never past this


def alnum(s):
    return sum(1 for ch in s if ch.isalnum())


def strip_dir(s):
    s = re.sub(r'\[[^\]]*\]', ' ', s)
    s = re.sub(r'\*[^*]*\*', ' ', s)
    return s


def load_status(paths):
    """every media entry in the saved results, by prompt"""
    media = []
    for p in paths:
        txt = open(p, encoding='utf-8').read()
        try:
            j = json.loads(txt)
        except ValueError:
            j = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])
        if isinstance(j, list):   # a saved tool result can be a list of text blocks
            j = json.loads(''.join(x.get('text', '') for x in j))
        for m in j.get('media', []):
            if m.get('kind') == 'audio' and m.get('url'):
                media.append(m)
    return media


def fetch(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return
    with urllib.request.urlopen(url, timeout=60) as r, open(path + '.part', 'wb') as f:
        f.write(r.read())
    os.replace(path + '.part', path)


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def energy(x):
    """dB per HOP frame, from a 20 ms window"""
    h = int(SR * HOP)
    n = len(x) // h
    fr = x[:n * h].reshape(n, h)
    e = np.sqrt((fr ** 2).mean(axis=1) + 1e-12)
    e = np.convolve(e, np.ones(2) / 2, mode='same')
    return 20 * np.log10(e + 1e-9)


def word_spans(words, says):
    """[(start, end)] of each line's spoken words, or None if they cannot be placed

    The words' letters are lined up against the lines' letters, so a word the
    voice or the transcript spelled a little differently ("19", "twenty-five")
    does not throw out every line after it."""
    toks, in_tag, in_star = [], False, False
    for w in words or []:
        s = w.get('text', '').strip()
        if not s or w.get('type') in ('spacing', 'audio_event'):
            continue
        if in_tag or s.startswith('['):
            in_tag = not s.endswith(']')
            continue
        if in_star or s.startswith('*'):
            in_star = not (s.endswith('*') and (len(s) > 1 or in_star))
            continue
        t = ''.join(ch.lower() for ch in s if ch.isalnum())
        if t:
            toks.append((t, w['start'], w['end']))
    if not toks:
        return None
    T, owner = '', []
    for k, (t, _, _) in enumerate(toks):
        T += t; owner += [k] * len(t)
    E, rng = '', []
    for s in says:
        t = ''.join(ch.lower() for ch in strip_dir(s) if ch.isalnum())
        rng.append((len(E), len(E) + len(t))); E += t
    m = [None] * len(E)
    for blk in difflib.SequenceMatcher(None, E, T, autojunk=False).get_matching_blocks():
        for i in range(blk.size):
            m[blk.a + i] = blk.b + i
    if sum(x is not None for x in m) < 0.85 * len(E):
        return None
    spans, last = [], -1
    for a, b in rng:
        hit = [m[i] for i in range(a, b) if m[i] is not None]
        if not hit:
            return None
        k0, k1 = owner[hit[0]], owner[hit[-1]]
        if k0 <= last:          # two lines landed on one word
            k0 = last + 1
        if k1 < k0:
            return None
        spans.append((toks[k0][1], toks[k1][2]))
        last = k1
    return spans


# Words the aligner's dictionary lacks, in its phone set. A possessive of a
# word it knows ("Ember's") is worked out from the word.
EXTRA = {
    'gg': 'JH IY JH IY', 'ez': 'IY Z IY', 'brb': 'B IY AA R B IY', 'pvp': 'P IY V IY P IY',
    'hp': 'EY CH P IY', 'sudo': 'S UW D UW', 'codex': 'K OW D EH K S', 'recursion': 'R IH K ER ZH AH N',
    'hoarder': 'HH AO R D ER', 'agh': 'AE G', 'forgeheart': 'F AO R JH HH AA R T',
    'minigun': 'M IH N IY G AH N', 'railgun': 'R EY L G AH N', 'respawned': 'R IY S P AO N D',
    'someones': 'S AH M W AH N Z', 'clanky': 'K L AE NG K IY', 'ringy': 'R IH NG IY',
    'swordy': 'S AO R D IY', 'stabby': 'S T AE B IY', 'hothead': 'HH AA T HH EH D',
    'ayan': 'AY AA N', 'sige': 'S IH G EH', 'putek': 'P UW T EH K', 'panalo': 'P AH N AA L OW',
    'bata': 'B AH T AA', 'pare': 'P AA R EH', 'brrr': 'B R', 'awoooooo': 'AH W UW', 'whoooosh': 'W UW SH',
}
NUMS = {'1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '12': 'twelve',
        '19': 'nineteen', '20': 'twenty', '25': 'twenty five'}
_ps = None


def aligner():
    """pocketsphinx's English model and dictionary, or None without it"""
    global _ps
    if _ps is None:
        try:
            import pocketsphinx
            mp = pocketsphinx.get_model_path()
            d = {}
            for ln in open(os.path.join(mp, 'en-us', 'cmudict-en-us.dict'), encoding='utf-8'):
                w, ph = ln.rstrip('\n').split(' ', 1)
                d.setdefault(w, ph)
            _ps = (pocketsphinx, d)
        except ImportError:
            _ps = False
    return _ps or None


def align_spans(path, says):
    """[(start, end)] of each line, from forcing the text onto the audio

    This hears where the words really are, so it is preferred to the
    timings ElevenLabs sends, which can drift by half a second. None when
    pocketsphinx is missing, a line has no word it can say, or the
    alignment comes back short."""
    al = aligner()
    if not al:
        return None
    ps, dic = al
    words, owner, extra = [], [], {}
    for li, s in enumerate(says):
        t = strip_dir(s).lower().replace('\u2014', ' ').replace('-', ' ')
        got = 0
        for w in re.findall(r"[a-z0-9']+", t):
            w = w.strip("'")
            for v in NUMS.get(w, w).split():
                ph = dic.get(v) or EXTRA.get(v)
                if not ph and v.endswith("'s"):
                    base = dic.get(v[:-2]) or EXTRA.get(v[:-2])
                    ph = base and base + (' S' if base.split()[-1] in ('T', 'K', 'P', 'F', 'TH') else ' Z')
                if not ph:
                    continue
                if v not in dic:
                    extra[v] = ph
                words.append(v); owner.append(li); got += 1
        if not got:
            return None
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                         check=True, capture_output=True).stdout
    dec = ps.Decoder(samprate=16000, loglevel='FATAL')
    for w, ph in extra.items():
        dec.add_word(w, ph, False)
    dec.set_align_text(' '.join(words))
    dec.start_utt(); dec.process_raw(raw, full_utt=True); dec.end_utt()
    segs = [g for g in dec.seg() if not (g.word.startswith('<') or g.word.startswith('[') or g.word == '(NULL)')]
    spans, k, hit = [None] * len(says), 0, 0
    for g in segs:              # a word the aligner could not fit is left out; skip past it
        w = re.sub(r'\(\d+\)$', '', g.word)
        j = k
        while j < len(words) and words[j] != w and j - k < 3:
            j += 1
        if j >= len(words) or words[j] != w:
            continue
        k, li = j + 1, owner[j]
        a, b = g.start_frame / 100, (g.end_frame + 1) / 100
        spans[li] = (spans[li][0], b) if spans[li] else (a, b)
        hit += 1
    if hit < 0.9 * len(words) or None in spans:
        return None
    return spans


def cuts_from_words(e, spans):
    cuts = []
    for (a0, a1), (b0, b1) in zip(spans, spans[1:]):
        lo, hi = a1 - 0.04, b0 + 0.04
        if hi <= lo:
            lo, hi = (a1 + b0) / 2 - 0.03, (a1 + b0) / 2 + 0.03
        i0, i1 = max(0, int(lo / HOP)), min(len(e) - 1, int(hi / HOP) + 1)
        i = i0 + int(np.argmin(e[i0:i1 + 1])) if i1 > i0 else i0
        cuts.append(i * HOP)
    return cuts


def snap(e, cuts):
    """move each cut into a real pause

    Word timings can run half a second early or late. Every quiet stretch
    of 60 ms or more is a candidate; a dynamic programme gives each cut the
    nearest one, in order, using each stretch once and favouring the longer
    ones. A cut with no stretch near enough stays where the words put it."""
    thr = np.percentile(e, 5) + 15
    q = e < thr
    gaps, i = [], 0
    while i < len(e):
        if q[i]:
            j = i
            while j < len(e) and q[j]:
                j += 1
            if j - i >= 6:
                gaps.append((i * HOP, j * HOP, i + int(np.argmin(e[i:j]))))
            i = j
        else:
            i += 1
    n, m = len(cuts), len(gaps)
    if not n or not m:
        return cuts
    SKIP = 8.0
    def cost(c, g):
        a, b, _ = g
        d = 0.0 if a <= c <= b else min(abs(c - a), abs(c - b))
        return (d / 0.3) ** 2 - 0.5 * np.log((b - a) / 0.06)
    INF = 1e18
    # best[k][j]: first k cuts placed, the last gap used is j-1 (0: none yet)
    best = np.full((n + 1, m + 1), INF); back = np.zeros((n + 1, m + 1), dtype=int)
    best[0, 0] = 0.0
    for k in range(n):
        for j in range(m + 1):
            if best[k, j] >= INF:
                continue
            if best[k, j] + SKIP < best[k + 1, j]:          # keep this cut as it is
                best[k + 1, j] = best[k, j] + SKIP; back[k + 1, j] = -1 - j
            for g in range(j, m):
                c = best[k, j] + cost(cuts[k], gaps[g])
                if c < best[k + 1, g + 1]:
                    best[k + 1, g + 1] = c; back[k + 1, g + 1] = j
    j = int(np.argmin(best[n])); out = []
    for k in range(n, 0, -1):
        b = back[k, j]
        if b < 0:
            out.append(cuts[k - 1]); j = -1 - b
        else:
            a, z, low = gaps[j - 1]
            out.append(cuts[k - 1] if a <= cuts[k - 1] <= z else low * HOP); j = b
    return out[::-1]


def finish(seg):
    """trim, fade and level one clip"""
    e = energy(seg)
    pk = e.max()
    on = np.nonzero(e > pk - 38)[0]
    if len(on):
        a = max(0, int((on[0] * HOP - 0.04) * SR))
        b = min(len(seg), int((on[-1] * HOP + 0.09) * SR))
        seg = seg[a:b]
    seg = seg.copy()
    fi, fo = int(0.008 * SR), int(0.02 * SR)
    if len(seg) > fi + fo:
        seg[:fi] *= np.linspace(0, 1, fi)
        seg[-fo:] *= np.linspace(1, 0, fo)
    e = energy(seg)
    v = e[e > e.max() - 20]
    loud = 10 * np.log10(np.mean(10 ** (v / 10))) if len(v) else -30
    g = 10 ** ((TARGET_DB - loud) / 20)
    p = np.abs(seg).max() * g
    if p > PEAK:
        g *= PEAK / p
    return (seg * g).astype(np.float32)


def encode(seg, path):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-c:a', 'libopus', '-b:a', '32k', '-ar', '48000', '-application', 'voip', path],
                   input=seg.tobytes(), check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('batches'); ap.add_argument('status', nargs='+')
    ap.add_argument('--raw', default='raw'); ap.add_argument('--out', default='voice')
    ap.add_argument('--picks'); ap.add_argument('--only'); ap.add_argument('--words')
    ap.add_argument('--at', default='', help='bid:cut=seconds,... set by hand in the take used')
    ap.add_argument('--lines', default=os.path.join(os.path.dirname(__file__), 'lines.json'))
    a = ap.parse_args()
    hold = {}
    for kv in filter(None, a.at.split(',')):
        b, rest = kv.split(':'); i, t = rest.split('=')
        hold.setdefault(b, {})[int(i)] = float(t)
    batches = json.load(open(a.batches))
    picks = json.load(open(a.picks)) if a.picks and os.path.exists(a.picks) else {}
    subs = json.load(open(a.lines)) if os.path.exists(a.lines) else {}
    media = load_status(a.status)
    os.makedirs(a.raw, exist_ok=True)
    man_path = os.path.join(a.out, 'manifest.json')
    man = json.load(open(man_path)) if os.path.exists(man_path) else {'v': 1, 'clips': {}}
    report, skipped, drift = [], [], []
    for B in batches:
        if a.only and B['bid'] not in a.only.split(','):
            continue
        takes = [m for m in media if m.get('prompt') == B['prompt']]
        if not takes:
            continue
        k = picks.get(B['bid'])
        if k is None:
            k = 0
            if not takes[0].get('words') and any(t.get('words') for t in takes):
                k = next(i for i, t in enumerate(takes) if t.get('words'))
        k = min(k, len(takes) - 1)
        T = takes[k]
        mp3 = os.path.join(a.raw, T['generation_id'] + '.mp3')
        fetch(T['url'], mp3)
        words, how = T.get('words'), 'words'
        wf = a.words and os.path.join(a.words, T['generation_id'] + '.json')
        if not words and wf and os.path.exists(wf):
            words, how = json.load(open(wf))['words'], 'asr'
        tts = word_spans(words, B['says'])
        spans = align_spans(mp3, B['says'])
        if spans:
            how = 'align'
        else:
            spans = tts
        if not spans:
            skipped.append(B['bid']); continue
        x = decode(mp3)
        e = energy(x)
        cuts = snap(e, cuts_from_words(e, spans))
        for i, t in hold.get(B['bid'], {}).items():
            cuts[i] = t
        if how == 'align' and tts:
            off = [abs(p - q) for p, q in zip(cuts, snap(e, cuts_from_words(e, tts)))]
            if off and max(off) > 0.25:
                drift.append(f"{B['bid']}: {sum(o > 0.25 for o in off)}/{len(off)} cuts moved by the aligner")
        bounds = [0.0] + cuts + [len(x) / SR]
        if min(b - a for a, b in zip(bounds, bounds[1:])) < 0.15:
            skipped.append(B['bid'] + '(order)'); continue
        for i, lid in enumerate(B['ids']):
            seg = finish(x[int(bounds[i] * SR):int(bounds[i + 1] * SR)])
            who, name = lid.split('.', 1)
            d = os.path.join(a.out, who)
            os.makedirs(d, exist_ok=True)
            tmp = os.path.join(d, '_tmp.opus')
            encode(seg, tmp)
            h = hashlib.sha1(open(tmp, 'rb').read()).hexdigest()[:6]
            f = f'{who}/{name.replace(".", "-")}-{h}.opus'
            old = man['clips'].get(lid, {}).get('f')
            if old and old != f and os.path.exists(os.path.join(a.out, old)):
                os.remove(os.path.join(a.out, old))
            os.replace(tmp, os.path.join(a.out, f))
            dur = round(len(seg) / SR, 2)
            man['clips'][lid] = {'f': f, 'd': dur, 't': subs.get(lid, '')}
            n = max(1, alnum(strip_dir(B['says'][i])))
            report.append((B['bid'], lid, dur, round(dur / n, 3), how, k))
    man['clips'] = dict(sorted(man['clips'].items()))
    json.dump(man, open(man_path, 'w'), ensure_ascii=False, indent=0)
    keep = {c['f'] for c in man['clips'].values()}
    for who in os.listdir(a.out):
        d = os.path.join(a.out, who)
        if os.path.isdir(d):
            for f in os.listdir(d):
                if f.endswith('.opus') and f'{who}/{f}' not in keep:
                    os.remove(os.path.join(d, f))
    for r in report:
        flag = '  <-- check' if (r[3] > 0.2 and r[2] > 1.2) or r[3] < 0.035 else ''
        print(f'{r[0]} {r[1]:28s} {r[2]:6.2f}s {r[3]:.3f}s/ch {r[4]:6s} take{r[5]}{flag}')
    print(len(report), 'clips;', len(man['clips']), 'in the manifest')
    for d in drift:
        print(d)
    if skipped:
        print('NO TIMINGS, not cut:', ','.join(skipped))


if __name__ == '__main__':
    main()
