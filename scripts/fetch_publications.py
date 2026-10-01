"""Fetch the INSPIRE-HEP publication list into publications.json.

Runs in the Pages deploy workflow. On any failure the existing
publications.json is left untouched so the site keeps its last good list.
"""
import json, sys, urllib.parse, urllib.request

ORCID = "0000-0001-8366-7967"
INSPIRE_AUTHOR = "2826240"
FIELDS = "titles,arxiv_eprints,publication_info,dois,earliest_date,citation_count,collaborations,author_count,control_number"


def search(query):
    params = urllib.parse.urlencode({"q": query, "size": 250, "sort": "mostrecent", "fields": FIELDS})
    req = urllib.request.Request(f"https://inspirehep.net/api/literature?{params}",
                                 headers={"Accept": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=60))["hits"]["hits"]


def main():
    hits = search(f"authors.recid:{INSPIRE_AUTHOR}") or search(f"orcid:{ORCID}")
    pubs = []
    for h in hits:
        m = h["metadata"]
        info = (m.get("publication_info") or [{}])[0]
        journal = " ".join(str(x) for x in (info.get("journal_title"), info.get("journal_volume"),
                                            info.get("artid") or info.get("page_start")) if x)
        arxiv = (m.get("arxiv_eprints") or [{}])[0].get("value", "")
        doi = (m.get("dois") or [{}])[0].get("value", "")
        collab = ", ".join(c["value"] for c in m.get("collaborations", []))
        pubs.append({
            "title": m["titles"][0]["title"],
            "url": f"https://inspirehep.net/literature/{m['control_number']}",
            "authors": f"{collab} Collaboration" if collab else f"{m.get('author_count', '')} authors",
            "venue": journal or (f"arXiv:{arxiv}" if arxiv else ""),
            "year": (m.get("earliest_date") or "")[:4],
            "citations": m.get("citation_count", 0),
            "arxiv": f"https://arxiv.org/abs/{arxiv}" if arxiv else "",
            "doi": f"https://doi.org/{doi}" if doi else "",
        })
    if not pubs:
        sys.exit("No publications found on INSPIRE-HEP; keeping existing file.")
    with open("publications.json", "w") as f:
        json.dump(pubs, f, indent=1, ensure_ascii=False)
    print(f"Fetched {len(pubs)} publications")


if __name__ == "__main__":
    main()
