"""Makes the videos YouTube is given: each track's listening copy, under its cover (MUSIC-PLAN.md).

  python studio/youtube.py                every track that has a listening copy and a cover
  python studio/youtube.py --disk 1       one disk's
  python studio/youtube.py grid warden    the named tracks
  python studio/youtube.py --list         what would be made, and what is missing

A video is music-src/out/youtube/disk-N/NN - Its Title.mp4, which git and the site ignore with the rest
of music-src/. The disk and the number are the master's (03-its-title.jpg is disk one's third,
d2-03-its-title.jpg disk two's), and a master is matched to its track by its title, as studio/covers.py
matches it.

The picture is 16:9, since YouTube files a square video of under three minutes as a Short: the cover at
full height in the middle, and the same cover out of focus and dimmed behind it. It is 2160 high, since
the masters are 3000 px and YouTube keeps its better codec for what is uploaded above 1080, and ten
frames a second, since nothing in it moves and every frame costs this machine the same. The sound is the
listening copy's own MP3 frames, copied and not encoded again, so the only encode between the studio and
a listener's ears is YouTube's.

Run it with the Python that has av (PyAV, which carries its own ffmpeg), Pillow and numpy.
"""
import os, re, sys, glob, json, math
from fractions import Fraction
import numpy as np
import av
from av.video.reformatter import Colorspace, ColorRange
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MASTERS = os.path.join(ROOT, 'music-src', 'covers')
MUSIC = os.path.join(ROOT, 'music')
OUT = os.path.join(ROOT, 'music-src', 'out')
H = 2160; W = H * 16 // 9
FPS = 10
CRF = 16              # x264's quality: a still costs almost nothing after its first frame, so it can be high
KEY = 10              # seconds between keyframes: each is the whole picture again
DIM = 0.5             # how much of the cover's light is left in the copy behind it
ALBUM = 'VOIDRUNNER Original Soundtrack'

def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

def picture(path):
    """The one frame of a video, as RGB: the master at full height, on itself blurred, dimmed, and darker
    still beside the cover's edges so that the cover stands off it."""
    im = Image.open(path).convert('RGB')
    w, h = im.size; s = min(w, h)
    im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    n = W // 16
    back = np.asarray(im.resize((n, n), Image.LANCZOS).filter(ImageFilter.GaussianBlur(n / 20)), np.float32)
    top = (W - H) // 2
    a = np.stack([np.asarray(Image.fromarray(back[:, :, c], 'F').resize((W, W), Image.BICUBIC))[top:top + H]
                  for c in range(3)], axis=2) * DIM
    d = np.maximum(np.abs(np.arange(W) - (W - 1) / 2) - H / 2, 0)             # how far outside the cover
    a *= (1 - 0.6 * np.exp(-d / (H * 0.04)))[None, :, None]
    a = np.clip(a + 0.5, 0, 255).astype(np.uint8)
    a[:, top:top + H] = np.asarray(im.resize((H, H), Image.LANCZOS))
    return a

def video(master, mp3, dst, tags):
    """One MP4: the picture held for as long as the sound lasts, and the sound's packets as they are."""
    src = av.open(mp3); sa = src.streams.audio[0]
    secs = src.duration / av.time_base
    out = av.open(dst + '.part', 'w', format='mp4', options={'movflags': '+faststart'})
    out.metadata.update(tags)
    v = out.add_stream('libx264', rate=FPS)
    v.width, v.height, v.pix_fmt = W, H, 'yuv420p'
    v.options = {'crf': str(CRF), 'preset': 'veryfast', 'g': str(FPS * KEY)}
    cc = v.codec_context
    cc.time_base = Fraction(1, FPS)
    cc.colorspace, cc.color_range, cc.color_primaries, cc.color_trc = Colorspace.ITU709, ColorRange.MPEG, 1, 1
    a = out.add_stream_from_template(sa)
    f = av.VideoFrame.from_ndarray(picture(master), format='rgb24').reformat(
        format='yuv420p', dst_colorspace=Colorspace.ITU709,
        src_color_range=ColorRange.JPEG, dst_color_range=ColorRange.MPEG)
    sound = [p for p in src.demux(sa) if p.dts is not None]
    k = 0
    for i in range(math.ceil(secs * FPS)):
        while k < len(sound) and sound[k].dts * sa.time_base <= (i + 1) / FPS:   # the sound beside its picture
            sound[k].stream = a; out.mux(sound[k]); k += 1
        f.pts = i; out.mux(v.encode(f))
    out.mux(v.encode())
    for p in sound[k:]: p.stream = a; out.mux(p)
    out.close(); src.close()
    os.replace(dst + '.part', dst)
    return secs

def main(argv):
    dry = '--list' in argv
    disk = int(argv[argv.index('--disk') + 1]) if '--disk' in argv else None
    only = [a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or argv[i - 1] != '--disk')]
    with open(os.path.join(MUSIC, 'manifest.json'), encoding='utf-8') as f: m = json.load(f)
    masters = {}
    for q in sorted(glob.glob(os.path.join(MASTERS, '*.jpg')) + glob.glob(os.path.join(MASTERS, '*.png'))):
        g = re.match(r'^(?:d(\d+)-)?(\d+)-(.+)$', os.path.splitext(os.path.basename(q))[0])
        if g: masters[g.group(3)] = (int(g.group(1) or 1), int(g.group(2)), q)
    made = size = 0
    for cue, tr in m['tracks'].items():
        title = tr.get('title', '?')
        if only and cue not in only: continue
        d, n, q = masters.get(slug(title)) or masters.get(cue) or (0, 0, None)
        if disk and d != disk: continue
        mp3 = os.path.join(OUT, cue + '.mp3')
        if not q or not os.path.exists(mp3):
            print(f"  {cue:12s} {title:34s} no {'picture' if not q else 'listening copy'} yet"); continue
        dst = os.path.join(OUT, 'youtube', f'disk-{d}', f"{n:02d} - {re.sub(r'[<>:\"/\\|?*]', '', title)}.mp4")
        if dry:
            print(f"  {cue:12s} {os.path.relpath(dst, OUT):52s} <- {os.path.basename(q)}"); continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        secs = video(q, mp3, dst, {'title': title, 'album': ALBUM, 'track': str(n), 'disc': str(d)})
        made += 1; size += os.path.getsize(dst)
        print(f"  {cue:12s} {os.path.relpath(dst, OUT):52s} {int(secs) // 60}:{int(secs) % 60:02d} "
              f"{os.path.getsize(dst) / 1e6:6.1f} MB", flush=True)
    if not dry: print(f'  {made} videos, {size / 1e6:.0f} MB in music-src/out/youtube/')

if __name__ == '__main__':
    main(sys.argv[1:])
