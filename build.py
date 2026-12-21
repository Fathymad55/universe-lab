#!/usr/bin/env python3
"""يبني dist/index.html من index.html + كل ملفات core-*/app*.js (دمج السكربتات جوّه الملف)."""
import re, sys, pathlib
root = pathlib.Path(__file__).parent
html = (root / 'index.html').read_text(encoding='utf-8')
out = re.sub(r'<script src="([^"]+)"></script>',
             lambda m: '<script>\n' + (root / m.group(1)).read_text(encoding='utf-8') + '\n</script>', html)
if '<script src=' in out:
    print('FAIL: bundle still references external scripts'); sys.exit(1)
(root / 'dist').mkdir(exist_ok=True)
(root / 'dist' / 'index.html').write_text(out, encoding='utf-8')
print('bundle ok:', len(out.encode()), 'bytes')
