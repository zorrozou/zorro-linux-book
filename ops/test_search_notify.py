"""Local, no-network regression tests. Run python3 -B ops/test_search_notify.py."""
import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import search_notify as pub


class Notifications(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.folder = Path(directory.name)
        self.web = self.folder / "public"
        self.web.mkdir()
        self.url = pub.BASE + "/"
        self.key = "a" * 32
        (self.web / (self.key + ".txt")).write_text(self.key)
        (self.web / "sitemap.xml").write_text(
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            '<url><loc>' + self.url + '</loc></url></urlset>')
        self.html = '<link rel="canonical" href="' + self.url + '"><main>正文</main>'
        (self.web / "index.html").write_text(self.html)
        token = patch.object(pub, "BAIDU", self.folder / "token")
        token.start()
        self.addCleanup(token.stop)

    def test_whitelist(self):
        for url in ("http://zorrozou.online/", "https://example.org/", self.url + "ceer/api/",
                    self.url + "%2e%2e/", self.url + "?session=1", self.url + "a/#p",
                    self.url + "calligraphy/originals/", self.url + "a%2F%2Fb/"):
            with self.assertRaises(ValueError):
                pub.path_for(url)
        self.assertEqual(pub.path_for(self.url + "tags/中文/"), "/tags/中文/")

    def test_selective_content(self):
        def digest(text):
            return pub.Content().digest("/", text.encode())
        self.assertEqual(digest(self.html), digest(self.html + '<script nonce="2">init()</script>'))
        self.assertNotEqual(digest(self.html), digest(self.html.replace("正文", "修订")))
        self.assertIsNone(digest(self.html * 2))
        self.assertIsNone(digest(self.html + '<meta name=robots content=noindex>'))
        self.assertIsNone(digest(self.html.replace(self.url, "https://example.org/")))

    @patch.object(pub, "http")
    def test_retry_then_suppress(self, http):
        http.side_effect = [(200, self.key.encode()), (429, b""),
                            (200, self.key.encode()), (202, b"")]
        with contextlib.redirect_stdout(io.StringIO()):
            for _ in range(3):
                pub.notify(self.web, self.folder)
        self.assertEqual(http.call_count, 4)
        self.assertEqual(json.loads(http.call_args.args[1])["urlList"], [self.url])
        self.assertEqual(json.loads((self.folder / "search-indexnow.json").read_text()),
                         pub.snapshot(self.web))

    @patch.object(pub, "http")
    def test_delete_only_when_verified(self, http):
        http.side_effect = [(200, b""), (410, b"")]
        self.assertEqual(pub.delta({}, {self.url: "1"}, False), {})
        self.assertEqual(pub.delta({}, {self.url: "1"}, True), {})
        self.assertEqual(pub.delta({}, {self.url: "1"}, True), {self.url: None})
        self.assertEqual(pub.delta({self.url: None}, {self.url: "1"}, True), {})

    @patch.object(pub, "http")
    def test_private_provider(self, http):
        pub.BAIDU.write_text("dummy1")
        pub.BAIDU.chmod(0o600)
        http.return_value = 200, b'{"success":1}'
        self.assertTrue(pub.send("baidu", [self.url], self.web)[1])
        self.assertFalse(pub.send("baidu", [self.url, self.url + "posts/"], self.web)[1])
        self.assertEqual(http.call_args.args[1], (self.url + "\n" + self.url + "posts/").encode())

    @patch.object(pub, "http", return_value=(404, b""))
    def test_key_before_post(self, http):
        with self.assertRaises(ValueError):
            pub.send("indexnow", [self.url], self.web)
        self.assertEqual(http.call_count, 1)


if __name__ == "__main__":
    unittest.main()
