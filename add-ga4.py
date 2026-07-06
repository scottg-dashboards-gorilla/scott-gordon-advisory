#!/usr/bin/env python3
"""
Adds the Google Analytics 4 (GA4) tag to every .html file in this folder,
right after the <head> tag. Safe to run more than once (it skips files
that already have the tag).

Usage:
    cd ~/coding-projects/scott-gordon-advisory
    python3 add-ga4.py
"""
import os, glob, re

MEASUREMENT_ID = "G-XJ95CB642V"

SNIPPET = f"""
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id={MEASUREMENT_ID}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', '{MEASUREMENT_ID}');
</script>
"""

added, skipped = [], []
for path in sorted(glob.glob("*.html")):
    with open(path, "r", encoding="utf-8") as f:
        html = f.read()

    if MEASUREMENT_ID in html:
        skipped.append(path)
        continue

    # insert right after the first <head ...> tag
    m = re.search(r"<head[^>]*>", html, flags=re.IGNORECASE)
    if not m:
        skipped.append(path + " (no <head>)")
        continue

    idx = m.end()
    new_html = html[:idx] + SNIPPET + html[idx:]
    with open(path, "w", encoding="utf-8") as f:
        f.write(new_html)
    added.append(path)

print(f"Added GA4 tag to {len(added)} file(s):")
for p in added:
    print("  +", p)
if skipped:
    print(f"\nSkipped {len(skipped)} file(s) (already tagged or no <head>):")
    for p in skipped:
        print("  -", p)
