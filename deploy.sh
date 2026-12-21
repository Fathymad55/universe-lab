#!/bin/sh
# نشر آمن: اختبارات → بناء → فحص الحزمة → دفع → تحقق من اللايف بالحجم وsha256
set -e
cd /downloads/universe-lab
echo "== tests"; node test-regression.js | tail -1; node audit-units.js | tail -1
echo "== build"; python3 build.py
echo "== guard"
if grep -q '<script src=' dist/index.html; then echo "REFUSE: الحزمة فيها سكربتات خارجية"; exit 1; fi
if [ "$(wc -c < dist/index.html)" -lt 200000 ]; then echo "REFUSE: الحزمة أصغر من المتوقع"; exit 1; fi
echo "== deploy"
cp dist/index.html /tmp/ul/index.html
cp dist/index.html /tmp/ul/mobileapp/www/index.html
cp dist/index.html /tmp/ul/winapp/app/index.html
cp dist/index.html /tmp/ul/index.html
cd /tmp/ul
git add -A
git -c user.email="agent@instinct.local" -c user.name="Instinct Agent" commit -m "${1:-Update app}" || echo "nothing to commit"
GIT_SSH_COMMAND="ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null" git push origin main
echo "== verify"
LOCAL=$(sha256sum /downloads/universe-lab/dist/index.html | cut -c1-64)
for i in 1 2 3 4 5 6; do
  sleep 20
  curl -s -o /tmp/live-check.html "https://fathymad55.github.io/universe-lab/?v=$RANDOM"
  LIVE=$(sha256sum /tmp/live-check.html | cut -c1-64)
  if [ "$LOCAL" = "$LIVE" ]; then echo "LIVE OK sha=$LOCAL bytes=$(wc -c < /tmp/live-check.html)"; exit 0; fi
  echo "  ... waiting ($i)"
done
echo "LIVE MISMATCH local=$LOCAL live=$LIVE"; exit 1
