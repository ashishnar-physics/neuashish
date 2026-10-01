"""Fetch the Google Scholar publication list into publications.json.

Runs in the Pages deploy workflow. On any failure the existing
publications.json is left untouched so the site keeps its last good list.
"""
import html, json, re, sys, urllib.request

USER = "9tgcf44AAAAJ"
URL = f"https://scholar.google.com/citations?user={USER}&hl=en&cstart=0&pagesize=100&sortby=pubdate"


def clean(s):
    return html.unescape(re.sub(r"<.*?>", "", s)).strip()


def main():
    req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64)"})
    page = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
    pubs = []
    for row in re.findall(r'<tr class="gsc_a_tr">(.*?)</tr>', page, re.S):
        title = re.search(r'<a href="([^"]*)" class="gsc_a_at">(.*?)</a>', row)
        gray = re.findall(r'<div class="gs_gray">(.*?)</div>', row)
        year = re.search(r'gsc_a_h gsc_a_hc gs_ibl">(\d*)', row)
        cites = re.search(r'class="gsc_a_ac gs_ibl">(\d*)', row)
        if not title:
            continue
        pubs.append({
            "title": clean(title.group(2)),
            "url": "https://scholar.google.com" + html.unescape(title.group(1)),
            "authors": clean(gray[0]) if gray else "",
            "venue": clean(gray[1]) if len(gray) > 1 else "",
            "year": year.group(1) if year else "",
            "citations": int(cites.group(1)) if cites and cites.group(1) else 0,
        })
    if not pubs:
        sys.exit("No publications parsed (Scholar may have blocked the request); keeping existing file.")
    with open("publications.json", "w") as f:
        json.dump(pubs, f, indent=1, ensure_ascii=False)
    print(f"Fetched {len(pubs)} publications")


if __name__ == "__main__":
    main()
