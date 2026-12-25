#!/usr/bin/env python3
"""GitHub Pages 用：組み立てた頁を、riumu.net の同じ頁への転送だけに置き換える。python3 portal/redirects.py dist"""
import pathlib
import shutil
import sys

NEW = "https://riumu.net/slate-errors/"
dist = pathlib.Path(sys.argv[1])
pages = {p.relative_to(dist): NEW + ("" if p.name == "404.html" else str(p.relative_to(dist))[: -len("index.html")]) for p in dist.rglob("*.html")}
assert len(pages) > 60, len(pages)
shutil.rmtree(dist)
for rel, to in pages.items():
    out = dist / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(f"""<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>引っ越しました — Slate Errors</title>
<link rel="canonical" href="{to}">
<script>location.replace("{to}" + location.hash)</script>
<meta http-equiv="refresh" content="0; url={to}">
</head>
<body><p>Slate Errors は引っ越しました：<a href="{to}">{to}</a></p></body>
</html>
""", encoding="utf-8")
print(len(pages), "頁を転送に置き換えた")
