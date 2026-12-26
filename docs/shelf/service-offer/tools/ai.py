#!/usr/bin/env python3
"""کارهایی که مدل انجام می‌دهد: صدا، صحنه، و زمان هر واژه.

    python3 ai.py say   <reel.json> <out.wav>        متن را گفتارساز می‌خواند (همان مدل موتور). هر ریلز یک درخواست
    python3 ai.py scene "<English prompt>" <پوشه>/scene1.jpg   یک صحنهٔ عمودی می‌سازد. هر صحنه یک درخواست پولی
    python3 ai.py align <wav> <req.json> <fa|ar>     زمان هر واژه از خود صدا؛ روی همین دستگاه، بی هزینه
    python3 ai.py photos <پوشهٔ موقت> <عکس>...        عکس مشتری همان‌طور که دیده می‌شود، با اندازه‌اش؛ بی هزینه

کلید لازم نیست: در سشن کلود روی همین ریپو، پروکسی خودش کلید را می‌گذارد.
"""
import base64, json, os, sys, urllib.request, wave
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../tools'))
import reelalign as RA

TTS = os.environ.get('TTS_MODEL', 'gemini-3.1-flash-tts-preview')
IMG = os.environ.get('IMAGE_MODEL', 'gemini-3.1-flash-lite-image')


def ask(model, body):
    r = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent' % model,
                               data=json.dumps(body).encode(), headers={'Content-Type': 'application/json', 'x-goog-api-key': 'proxy'})
    j = json.load(urllib.request.urlopen(r, timeout=110))
    parts = j['candidates'][0].get('content', {}).get('parts', [])
    d = next((p['inlineData'] for p in parts if p.get('inlineData')), None)
    if not d:
        sys.exit('مدل فایلی نداد: ' + json.dumps(j, ensure_ascii=False)[:300])
    return d['mimeType'], base64.b64decode(d['data']), j.get('usageMetadata', {})


def say(req, out):
    d = json.load(open(req, encoding='utf-8'))
    text = '\n'.join(l.get('say') or l['text'] for l in d['lines'])
    body = {'contents': [{'parts': [{'text': text}]}],
            'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {
                'prebuiltVoiceConfig': {'voiceName': (d.get('voice') or {}).get('name') or 'Charon'}}}}}
    mime, data, usage = ask(TTS, body)
    rate = int((mime.split('rate=') + ['24000'])[1].split(';')[0])
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes(data + b'\0\0' * int(rate * 0.35))
    print(json.dumps({'wav': out, 'usage': usage}))


def scene(prompt, out):
    if not os.path.basename(out).startswith('scene'):
        sys.exit('نام فایل صحنه باید با scene شروع شود؛ هر نام دیگری عکس مشتری حساب می‌شود')
    body = {'contents': [{'role': 'user', 'parts': [{'text': prompt + ' No text, no letters, no logos, no watermark.'}]}],
            'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '9:16'}}}
    mime, data, usage = ask(IMG, body)
    open(out, 'wb').write(data)
    print(json.dumps({'image': out, 'mime': mime, 'usage': usage}))


def align(wav, req, lang):
    import numpy as np
    r = json.load(open(req, encoding='utf-8')); words, t0, t1 = r['words'], r['t0'], r['t1']
    res = {'how': 'proportional', 'times': RA.proportional(words, t0, t1)}
    try:
        from faster_whisper import WhisperModel
        with wave.open(wav, 'rb') as w:
            sr, ch = w.getframerate(), w.getnchannels()
            raw = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        raw = raw.reshape(-1, ch).mean(axis=1) if ch > 1 else raw
        raw = np.interp(np.arange(0, len(raw), sr / 16000.0), np.arange(len(raw)), raw).astype(np.float32)
        segs, _ = WhisperModel('small', device='cpu', compute_type='int8').transcribe(raw, language=lang, word_timestamps=True, beam_size=1)
        heard = [(float(x.start), float(x.end), x.word) for s in segs for x in (s.words or [])]
        sp = RA.align(words, heard) if len(heard) >= max(3, len(words) // 3) else None
        if sp:
            res = {'how': 'faster-whisper', 'times': sp, 'heard': ' '.join(h[2].strip() for h in heard)}
        else:
            res['why'] = 'few words heard: %d of %d' % (len(heard), len(words))
    except Exception as e:
        res['why'] = str(e)[:200]
    print(json.dumps(res, ensure_ascii=False))


def photos(tmp, files):
    """چرخش گوشی اعمال می‌شود، زمینهٔ شفاف سفید، WebP و عکس خیلی بزرگ JPG. عکس سالم دست نمی‌خورد."""
    from PIL import Image, ImageOps
    out = []
    for i, f in enumerate(files):
        try:
            im = Image.open(f); im.load()
        except Exception:
            sys.exit('عکس باز نشد؛ JPG یا PNG آن را از مشتری بخواه: ' + f)
        if im.format not in ('JPEG', 'PNG') or im.mode != 'RGB' or 'transparency' in im.info or (im.getexif().get(0x0112) or 1) != 1 or max(im.size) > 3000:
            im = ImageOps.exif_transpose(im)
            if 'A' in im.getbands() or 'transparency' in im.info:
                im = im.convert('RGBA'); im = Image.alpha_composite(Image.new('RGBA', im.size, 'white'), im)
            im = im.convert('RGB'); im.thumbnail((3000, 3000)); f = os.path.join(tmp, 'photo%d.jpg' % i); im.save(f, quality=95, subsampling=0)
        out.append({'file': f, 'w': im.width, 'h': im.height})
    print(json.dumps(out))


if __name__ == '__main__':
    if sys.argv[1] == 'say': say(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == 'scene': scene(sys.argv[2], sys.argv[3])
    elif sys.argv[1] == 'photos': photos(sys.argv[2], sys.argv[3:])
    else: align(sys.argv[2], sys.argv[3], sys.argv[4])
