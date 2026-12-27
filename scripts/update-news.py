#!/usr/bin/env python3
"""Collect headlines from configured RSS feeds and retain a rolling archive."""
import datetime as dt
import email.utils
import json
import os
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FEEDS = ROOT / "min-avis" / "feeds.json"
OUTPUT = ROOT / "min-avis" / "data.json"
NOW = dt.datetime.now(dt.timezone.utc)
CUTOFF = NOW - dt.timedelta(days=21)
MAX_BYTES = 3_000_000

def text(el, tag):
    found = el.find(tag)
    return "".join(found.itertext()).strip() if found is not None else ""

def parse_date(value):
    try:
        d = email.utils.parsedate_to_datetime(value)
    except (ValueError, TypeError):
        try:
            d = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
        except (ValueError, TypeError):
            return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=dt.timezone.utc)
    return d.astimezone(dt.timezone.utc)

def parse_feed(body, feed):
    root = ET.fromstring(body)
    entries = root.findall(".//item")
    atom = "{http://www.w3.org/2005/Atom}"
    if not entries:
        entries = root.findall(".//" + atom + "entry")
    results = []
    for e in entries:
        title = text(e, "title") or text(e, atom + "title")
        link = text(e, "link")
        if not link:
            for candidate in e.findall(atom + "link"):
                if candidate.get("rel", "alternate") == "alternate":
                    link = candidate.get("href", "")
                    break
        link = urllib.parse.urljoin(feed["url"], link)
        when = parse_date(text(e, "pubDate") or text(e, atom + "published") or text(e, atom + "updated"))
        if not title or len(title) > 500 or not link.startswith(("https://", "http://")) or not when or when < CUTOFF or when > NOW + dt.timedelta(days=1):
            continue
        topics = [feed["topic"]]
        if feed["id"] == "nrk-sport" and re.search(r"\b(landslaget|landslag|herrelandslaget|kvinnelandslaget|norge|noreg|solbakken|haaland|odegaard)\b", title, re.I) and re.search(r"fotball|landslag|solbakken|haaland|odegaard", title, re.I):
            topics = ["Landslaget", "Fotball"]
        results.append({"title": title, "url": link, "published": when.isoformat(), "source": feed["name"], "sourceId": feed["id"], "topics": topics})
    return results

def main():
    feeds = json.loads(FEEDS.read_text(encoding="utf-8"))
    try:
        old = json.loads(OUTPUT.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        old = {}
    old_sources = {x.get("id"): x for x in old.get("sources", [])}
    active_ids = {x["id"] for x in feeds}
    archive = {}
    for item in old.get("items", []):
        when = parse_date(item.get("published", ""))
        if when and when >= CUTOFF and item.get("url") and item.get("sourceId") in active_ids:
            archive[item["url"]] = item
    statuses, success = [], 0
    for feed in feeds:
        try:
            req = urllib.request.Request(feed["url"], headers={"User-Agent": "OlePersonalNews/1.0 (+https://slabartifast.github.io/web-page/)", "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml"})
            with urllib.request.urlopen(req, timeout=20) as response:
                body = response.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                raise ValueError("feed too large")
            for item in parse_feed(body, feed):
                archive[item["url"]] = item
            success += 1
            statuses.append({"id": feed["id"], "name": feed["name"], "topic": feed["topic"], "ok": True, "checkedAt": NOW.isoformat(), "lastSuccess": NOW.isoformat()})
        except Exception as exc:
            print("Kunne ikke hente", feed["id"], type(exc).__name__, file=sys.stderr)
            statuses.append({"id": feed["id"], "name": feed["name"], "topic": feed["topic"], "ok": False, "checkedAt": NOW.isoformat(), "lastSuccess": old_sources.get(feed["id"], {}).get("lastSuccess")})
    if not success:
        print("Ingen kilder svarte. Beholder forrige utgave.", file=sys.stderr)
        sys.exit(1)
    items = sorted(archive.values(), key=lambda x: x["published"], reverse=True)[:1200]
    result = {"updatedAt": NOW.isoformat(), "items": items, "sources": statuses}
    temp = OUTPUT.with_suffix(".tmp")
    temp.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temp, OUTPUT)
    print(f"{len(items)} saker fra {success}/{len(feeds)} kilder")

if __name__ == "__main__":
    main()
