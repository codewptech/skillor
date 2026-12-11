#!/usr/bin/env python3
"""Fail closed unless the checked-in WOFF2 faces match the approved official release archives."""
from pathlib import Path
from hashlib import sha256, sha1
from io import BytesIO
import json
from urllib.request import Request, urlopen
from zipfile import ZipFile
from fontTools.ttLib import TTFont

FAMILIES = [
    ("Inter", "4.1", "https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip",
     Path("public/fonts/inter"), "inter-variable", (100, 900)),
    ("Source Serif 4", "4.005R", "https://github.com/adobe-fonts/source-serif/releases/download/4.005R/source-serif-4.005_WOFF2.zip",
     Path("public/fonts/source-serif-4"), "source-serif-4-variable", (200, 900)),
]
def digest(data):
    return sha256(data).hexdigest()

expected = {x['family']: x for x in json.loads(Path('docs/engineering/font-provenance.json').read_text())['families']}
evidence = []
for family, version, url, folder, stem, weight in FAMILIES:
    request = Request(url, headers={"User-Agent": "Skillor-architecture-verification"})
    with urlopen(request, timeout=120) as response:
        archive = response.read(100 * 1024 * 1024 + 1)
    assert len(archive) <= 100 * 1024 * 1024, "Unexpected archive size"
    assert digest(archive) == expected[family]['archiveSha256'], 'Upstream archive checksum changed'
    with ZipFile(BytesIO(archive)) as z:
        originals = {}
        for entry in z.infolist():
            if entry.filename.lower().endswith(".woff2") and entry.file_size < 10 * 1024 * 1024:
                originals[digest(z.read(entry))] = entry.filename
        for italic in (False, True):
            path = folder / (stem + ("-italic" if italic else "") + ".woff2")
            data = path.read_bytes()
            checksum = digest(data)
            assert data[:4] == b"wOF2", f"{path}: not a WOFF2 file"
            pinned = next(f for f in expected[family]['faces'] if f['path'] == str(path))
            assert checksum == pinned['sha256'], f'{path}: pinned binary changed'
            assert checksum in originals, f"{path}: no exact upstream WOFF2 match"
            with TTFont(BytesIO(data)) as font:
                assert font.flavor == "woff2"
                names = font["name"]
                actual_family = names.getDebugName(16) or names.getDebugName(1)
                assert actual_family and family.lower() in actual_family.lower(), (path, actual_family)
                axes = {x.axisTag: {"min": x.minValue, "default": x.defaultValue, "max": x.maxValue} for x in font["fvar"].axes}
                assert "wght" in axes and (axes["wght"]["min"], axes["wght"]["max"]) == weight, (path, axes)
                is_italic = bool(font["OS/2"].fsSelection & 1) or font["post"].italicAngle != 0
                assert is_italic == italic, (path, is_italic)
                evidence.append({"path": str(path), "family": actual_family, "upstreamRelease": version,
                    "archiveSha256": digest(archive), "upstreamMember": originals[checksum], "sha256": checksum,
                    "fontVersion": names.getDebugName(5), "axes": axes, "italic": italic})
        license_bytes = (folder / "LICENSE.txt").read_bytes()
        assert sha1(("blob " + str(len(license_bytes)) + "\0").encode() + license_bytes).hexdigest() == expected[family]["licenseGitBlob"], "Original upstream licence bytes changed"
        license_text = license_bytes.decode("utf-8")
        assert "SIL OPEN FONT LICENSE" in license_text.upper() and "1.1" in license_text, f"{family}: missing OFL licence"
assert len(evidence) == 4
Path("/tmp/skillor-font-evidence.json").write_text(json.dumps(evidence, indent=2) + "\n")
print(json.dumps(evidence, indent=2))
