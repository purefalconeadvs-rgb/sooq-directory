#!/bin/zsh
cd "$(dirname "$0")"
BUNDLED_PYTHON="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3"
if [[ -x "$BUNDLED_PYTHON" ]]; then
  SOUQ_PYTHON="$BUNDLED_PYTHON"
else
  SOUQ_PYTHON="python3"
fi
printf '\nسوق دليل التجار — تجربة محلية فقط\nافتح في متصفحك: http://127.0.0.1:8765\nلإيقاف الخادم اضغط Ctrl+C\nبيانات المالك الخاصة تنشأ داخل data/owner-access.txt\n\n'
"$SOUQ_PYTHON" server.py
printf '\nانتهى التشغيل. اضغط Enter لإغلاق النافذة.\n'
read
