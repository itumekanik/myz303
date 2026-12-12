"""Check the served build and package a matching offline copy. Standard library only."""
import argparse
import json
import re
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryFile
from threading import Thread
from urllib.request import Request, urlopen
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "web" / "dist"
ARCHIVE = "ai-learning-path.zip"
LANDING = b'id="landing"'
DOWNLOAD = LANDING + b" data-offline-archive"
META = re.compile(rb'<meta name="lesson-build" content="(\d+\.\d+\.\d+)\+([a-f0-9]{7,40}|local)">')


def head(root: Path) -> str | None:
    try:
        return subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root,
                                       stderr=subprocess.DEVNULL, text=True, timeout=5).strip()
    except (OSError, subprocess.SubprocessError):
        return None


def disk_commit(site: Path) -> str | None:
    """Use the actual index. Older ZIPs only identify their build in the referenced JS."""
    page = (site / "index.html").read_bytes()
    tag = META.search(page)
    if tag:
        value = tag[2].decode()
        return value if value != "local" else None
    entry = re.search(rb'src="(assets/landing(?:-[\w-]+)?\.js)"', page)
    if entry:
        try:
            script = (site / entry[1].decode()).read_bytes()
            legacy = re.search(rb'date:\s*"\d{4}-\d\d-\d\d",\s*commit:\s*"([a-f0-9]{7,40})"', script)
            if legacy:
                return legacy[1].decode()
        except OSError:
            pass
    return None


INPUTS = ["web/src", "web/public", "web/scripts", "web/package.json", "web/package-lock.json",
          "CHANGELOG.md", "Perceptron.py", "MLP.py", "SimpleCNN.py", "YOLO_SpaceNet.py",
          "YOLO_SpaceNet_data.py", "RNN_Earthquake.py", "Embeddings_Corpus.py",
          "Attention_Corpus.py", "Transformer_Corpus.py", "ViT_MNIST.py"]


def local_changes(root: Path) -> bool:
    """Uncommitted edits to what the pages are built from (file times say nothing after unpacking a ZIP)."""
    try:
        return bool(subprocess.check_output(["git", "status", "--porcelain", "--", *INPUTS], cwd=root,
                                            stderr=subprocess.DEVNULL, text=True, timeout=10).strip())
    except (OSError, subprocess.SubprocessError):
        return False


def build_warning(site: Path, root: Path = ROOT) -> str | None:
    """The built pages against the source: the same commit and no uncommitted edits is up to date. Without git (a
    downloaded copy, perhaps with the site's ZIP unpacked into web/dist) there is nothing to compare, so no warning."""
    disk, source = disk_commit(site), head(root)
    if not source:
        return None
    if disk and source.startswith(disk) and not local_changes(root):
        return None
    return (f"Disk {disk or '?'} / kaynak / source {(source or '?')[:12]}. "
            "Sayfalar eski olabilir. The site may be out of date. "
            "Yeniden derleyin / rebuild (web): npm run build")


def check_identity(index: bytes, manifest: bytes, expected: str | None):
    """The page and build.json name the same build, and it is the expected commit (a prefix either way, 7+ digits)."""
    tag = META.search(index)
    info = json.loads(manifest)
    if not tag or info.get("version") != tag[1].decode() or (info.get("commit") or "local") != tag[2].decode():
        raise ValueError("The online page and build.json identify different builds")
    built = tag[2].decode()
    if expected and (len(min(expected, built, key=len)) < 7 or not (expected.startswith(built) or built.startswith(expected))):
        raise ValueError("Unexpected deployed commit")
    return tag


def verify_pages(index: bytes, manifest: bytes, archive, expected: str | None):
    """Validate the HTTP responses without extracting any downloaded files."""
    tag = check_identity(index, manifest, expected)
    if index.count(DOWNLOAD) != 1:
        raise ValueError("The archive link is not enabled on the landing page")
    with ZipFile(archive) as z:
        if z.read("build.json") != manifest or z.read("index.html") != index.replace(DOWNLOAD, LANDING):
            raise ValueError("The ZIP is from a different build")
        if ARCHIVE in z.namelist() or z.testzip() is not None:
            raise ValueError("Invalid or recursive offline archive")
        for name in z.namelist():
            if name.endswith(".html"):
                page = z.read(name)
                if tag[0] not in page:
                    raise ValueError(f"Stale page in archive: {name}")
                for asset in re.findall(rb'(?:src|href)="(assets/[^"]+)"', page):
                    z.getinfo(asset.decode())
    print(f"Checked online and offline pages for {tag[1].decode()}+{tag[2].decode()}")


def fetch(url: str, timeout: int):
    return urlopen(Request(url, headers={"Cache-Control": "no-cache"}), timeout=timeout)


def verify_download(base: str, expected: str | None):
    base = base.rstrip("/") + "/"
    fresh = f"?v={expected}" if expected else ""  # past a CDN copy of the previous build
    with fetch(base + fresh, 60) as response:
        index = response.read()
    with fetch(base + "build.json" + fresh, 60) as response:
        manifest = response.read()
    check_identity(index, manifest, expected)  # cheap: before downloading the 45 MB archive
    with fetch(base + ARCHIVE + fresh, 120) as response, TemporaryFile() as archive:
        while chunk := response.read(1024 * 1024):
            archive.write(chunk)
        archive.seek(0)
        verify_pages(index, manifest, archive, expected)


def package(site: Path, expected: str | None):
    """Publish the link only once an offline copy with no recursive ZIP link exists."""
    path = site / "index.html"
    index = path.read_bytes().replace(DOWNLOAD, LANDING)
    if index.count(LANDING) != 1:
        raise ValueError("Expected exactly one landing element")
    with ZipFile(site / ARCHIVE, "w", ZIP_DEFLATED) as z:
        z.writestr("index.html", index)
        for item in sorted(site.rglob("*")):
            if item.is_file() and item not in (path, site / ARCHIVE) and item.suffix != ".map":
                z.write(item, item.relative_to(site).as_posix())
    path.write_bytes(index.replace(LANDING, DOWNLOAD))
    handler = partial(SimpleHTTPRequestHandler, directory=str(site))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            verify_download(f"http://127.0.0.1:{server.server_port}", expected)
        finally:
            server.shutdown()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("check", "package", "verify"))
    parser.add_argument("--site", type=Path, default=DIST)
    parser.add_argument("--url")
    parser.add_argument("--commit")
    args = parser.parse_args()
    if args.action == "check":
        warning = build_warning(args.site)
        if warning:
            print(warning)
            raise SystemExit(1)
    elif args.action == "package":
        package(args.site, args.commit)
    elif args.url:
        verify_download(args.url, args.commit)
    else:
        parser.error("verify requires --url")
