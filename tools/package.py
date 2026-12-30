"""Build a loadable extension archive with manifest.json at the root."""
import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

project = Path(__file__).resolve().parents[1]
source = project / "extension"
out = project / "dist"
out.mkdir(exist_ok=True)
archive = out / "picdrop.zip"
files = sorted(p for p in source.rglob("*") if p.is_file())
if any(p.is_symlink() or p.suffix not in {".js", ".html", ".png", ".css", ".json"} for p in files):
    raise ValueError("Unexpected file in extension directory")
with ZipFile(archive, "w", compression=ZIP_DEFLATED, compresslevel=9) as bundle:
    bundle.write(project / "LICENSE", "LICENSE")
    for file in files:
        bundle.write(file, file.relative_to(source).as_posix())
with ZipFile(archive) as check:
    assert check.testzip() is None
    assert json.loads(check.read("manifest.json"))["manifest_version"] == 3
    for name in check.namelist():
        assert check.read(name) == ((project if name == "LICENSE" else source) / name).read_bytes()
print(archive, len(files) + 1, "files,", archive.stat().st_size, "bytes, verified")
