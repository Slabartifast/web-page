import importlib.util
import unittest
from datetime import timedelta
from email.utils import format_datetime
from pathlib import Path

path = Path(__file__).resolve().parents[2] / "scripts" / "update-news.py"
spec = importlib.util.spec_from_file_location("news_updater", path)
updater = importlib.util.module_from_spec(spec)
spec.loader.exec_module(updater)

class FeedTests(unittest.TestCase):
    def test_rss_national_team(self):
        date = format_datetime(updater.NOW)
        xml = f"""<rss><channel><item><title>Landslaget vant fotballkampen</title><link>https://example.org/a</link><pubDate>{date}</pubDate></item></channel></rss>""".encode()
        rows = updater.parse_feed(xml, {"id":"nrk-sport","name":"NRK","topic":"Fotball","url":"https://example.org/rss"})
        self.assertEqual(rows[0]["topics"], ["Landslaget", "Fotball"])

    def test_atom_relative_link_and_expired(self):
        date = (updater.NOW - timedelta(days=1)).isoformat()
        old = (updater.NOW - timedelta(days=30)).isoformat()
        xml = f"""<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Ny sak</title><link href="/new"/><updated>{date}</updated></entry><entry><title>Gammel</title><link href="/old"/><updated>{old}</updated></entry></feed>""".encode()
        rows = updater.parse_feed(xml, {"id":"test","name":"Kilde","topic":"Verden","url":"https://example.org/rss"})
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["url"], "https://example.org/new")

if __name__ == "__main__":
    unittest.main()
