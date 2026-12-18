#!/usr/bin/env python3
"""분할된 사이트(index.html + css/ + js/)를 예전처럼 파일 하나(Extract_Zero_bundle.html)로 합칩니다.
사용법: python3 tools/bundle.py   (저장소 루트에서 실행)"""
import re, os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(root, p), encoding='utf-8').read()
html = rd('index.html')
html = html.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + rd('css/style.css') + '</style>')
# 연속된 game-NN.js 는 하나의 IIFE 로 다시 묶는다 (원래 구조)
def game_block(m):
    files = re.findall(r'src="(js/game-\d+\.js)"', m.group(0))
    body = ''.join(rd(f).replace("'use strict';\n", '', 1) for f in files)
    return "<script>\n(function(){\n'use strict';\n" + body + "})()\n</script>"
html = re.sub(r'(?:<script src="js/game-\d+\.js"></script>\n?)+', game_block, html)
html = re.sub(r'<script src="(js/[^"]+)"></script>', lambda m: '<script>\n' + rd(m.group(1)) + '</script>', html)
out = os.path.join(root, 'Extract_Zero_bundle.html')
open(out, 'w', encoding='utf-8').write(html)
print('written', out, len(html.encode()), 'bytes')
