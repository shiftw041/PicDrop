"""Prepare a self-contained local introduction page with a matching release ZIP."""
import re
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
site = root / "site"
media = site / "media"
out = root / "dist"
archive = out / "picdrop.zip"
html = (site / "index.html").read_text(encoding="utf8")
assert html.count(f'href="{archive.name}"') == 2, "Check both download links"
with ZipFile(archive) as extension:
    for file in (root / "extension").rglob("*"):
        if file.is_file():
            assert extension.read(file.relative_to(root / "extension").as_posix()) == file.read_bytes()
(site / archive.name).write_bytes(archive.read_bytes())
(media / "logo.png").write_bytes((root / "extension/icons/128.png").read_bytes())
for name, shot in [("quick-settings.png", "favorite.png"), ("preferences.png", "naming.png"), ("dark.png", "dark.png")]:
    (media / name).write_bytes((root / "docs" / shot).read_bytes())
assets = {"picdrop.user.js", "index.html", "style.css", "page.js", "releases.js", archive.name, "media/logo.png",
          "media/quick-settings.png", "media/preferences.png", "media/dark.png"}
script = (site / "picdrop.user.js").read_text(encoding="utf8")
assert script.startswith("// ==UserScript==") and "// ==/UserScript==" in script
for item in ("drag", "quick", "note", "dock"):
    for suffix in (".mp4", ".webp", "-still.webp"):
        rel = "media/" + item + suffix
        content = (site / rel).read_bytes()
        assert len(content) > 10000
        if suffix == ".webp":
            assert b"ANIM" in content and b"ANMF" in content
        if suffix == ".mp4":
            assert b"ftyp" in content[:32] and b"moov" in content
        assets.add(rel)
for ref in re.findall(r'(?:src|href)="([^"]+)"', html):
    if not ref.startswith(("#", "https://")):
        assert ref in assets, ref
bundle = out / "picdrop-site.zip"
with ZipFile(bundle, "w", compression=ZIP_DEFLATED) as z:
    for rel in sorted(assets):
        z.write(site / rel, rel)
with ZipFile(bundle) as z:
    assert z.testzip() is None
    assert set(z.namelist()) == assets
    for rel in assets:
        assert z.read(rel) == (site / rel).read_bytes()
print(bundle, len(assets), "files,", bundle.stat().st_size, "bytes, verified")
