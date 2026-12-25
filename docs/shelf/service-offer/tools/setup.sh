#!/usr/bin/env bash
# یک بار در هر نشست تازهٔ کلود، حدود یک دقیقه: زمان‌گیر واژه‌ها و قلم فارسی. بقیهٔ ابزارها از قبل روی دستگاه هستند.
set -e
cd "$(dirname "$0")"
python3 -m pip install --quiet --root-user-action=ignore faster-whisper openpyxl numpy pillow
if ! fc-list | grep -qi vazirmatn; then
  t=$(mktemp -d)
  (cd "$t" && npm pack vazirmatn --silent >/dev/null && tar xzf vazirmatn-*.tgz && mkdir -p ~/.fonts && cp package/fonts/ttf/*.ttf ~/.fonts/)
  rm -rf "$t"; fc-cache -f
fi
python3 -c "from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8')"
for c in ffmpeg ffprobe pdfinfo node; do command -v $c >/dev/null || { echo "$c روی این دستگاه نیست"; exit 1; }; done
node -e "console.log('مرورگر: ' + require('../../../../tools/cardkit/index.js').chromeExe())"
fc-list | grep -qi vazirmatn && echo "آماده است"
