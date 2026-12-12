"""Regression checks for old unpacked builds and the published offline download."""
import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from zipfile import ZipFile

from tools import site_release as release


class SiteReleaseTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.site = self.root / "web" / "dist"
        (self.site / "assets").mkdir(parents=True)
        self.index = self.site / "index.html"
        self.index.write_bytes(b'<meta name="lesson-build" content="1.2.3+abcdef0">'
                               b'<main id="landing"></main><script src="assets/landing-X.js"></script>')
        (self.site / "assets/landing-X.js").write_bytes(
            b'var c={version:"1.2.3",date:"2026-11-22",commit:"abcdef0"}')
        (self.site / "assets/landing-X.js.map").write_bytes(b"map")
        self.manifest = self.site / "build.json"
        self.manifest.write_text(json.dumps(dict(version="1.2.3", commit="abcdef0")), encoding="utf-8")

    def test_old_package_warns_even_if_unpacked_after_checkout(self):
        with patch.object(release, "head", return_value="1234567890abcdef"):
            for legacy in [False, True]:
                if legacy:
                    self.index.write_bytes(b'<script src="assets/landing-X.js"></script>')
                warning = release.build_warning(self.site, self.root)
                self.assertIn("1234567890ab", warning)
                self.assertIn("abcdef0", warning)
                self.assertIn("npm run build", warning)

    def test_matching_commit_warns_only_for_uncommitted_edits(self):
        # File times say nothing once the site's ZIP is unpacked into web/dist after a checkout; git status does.
        with patch.object(release, "head", return_value="abcdef0123456789"):
            source = self.root / "Transformer_Corpus.py"
            source.touch()
            newer = self.index.stat().st_mtime + 5
            os.utime(source, (newer, newer))
            with patch.object(release, "local_changes", return_value=False):
                self.assertIsNone(release.build_warning(self.site, self.root))
            with patch.object(release, "local_changes", return_value=True):
                self.assertIsNotNone(release.build_warning(self.site, self.root))
        with patch.object(release, "head", return_value=None):  # a downloaded copy without git
            self.assertIsNone(release.build_warning(self.site, self.root))

    def test_commit_prefix_matches_either_way(self):
        index, manifest = self.index.read_bytes(), self.manifest.read_bytes()
        for expected in ["abcdef0", "abcdef0123456789"]:
            release.check_identity(index, manifest, expected)
        for expected in ["abcdef", "abcdef1"]:
            with self.assertRaisesRegex(ValueError, "Unexpected deployed commit"):
                release.check_identity(index, manifest, expected)

    def test_http_download_has_matched_pages_and_an_offline_entry(self):
        original = self.index.read_bytes()
        release.package(self.site, "abcdef0123456789")
        self.assertIn(release.DOWNLOAD, self.index.read_bytes())
        with ZipFile(self.site / release.ARCHIVE) as archive:
            self.assertEqual(archive.read("index.html"), original)
            self.assertNotIn("assets/landing-X.js.map", archive.namelist())
        with self.assertRaisesRegex(ValueError, "Unexpected deployed commit"):
            release.verify_pages(self.index.read_bytes(), self.manifest.read_bytes(),
                                 self.site / release.ARCHIVE, "7654321")

    def test_rejects_an_archive_from_another_build(self):
        other = io.BytesIO()
        with ZipFile(other, "w") as z:
            z.writestr("build.json", b'{"version":"1.2.2"}')
        with self.assertRaisesRegex(ValueError, "different build"):
            release.verify_pages(self.index.read_bytes().replace(release.LANDING, release.DOWNLOAD),
                                 self.manifest.read_bytes(), other, "abcdef0")

    def test_template_drift_fails_instead_of_losing_the_link(self):
        self.index.write_bytes(b'<main id="other"></main>')
        with self.assertRaisesRegex(ValueError, "landing element"):
            release.package(self.site, None)
