# Updating your Status page

Edit `status/status.json` and push. The page is at `/status/`.

- `"active": true` shows a banner on the home page linking to the Status page (set it back to `false` after the conference).
- `"banner"`: the banner text, e.g. `"📍 At ASI 2027 in Pune. Find my poster here"`.
- `"headline"` and `"message"`: the big title and a sentence under it.
- `"event"`: `{"name": "...", "place": "...", "dates": "...", "where": "Poster 42, Hall B, Tue 15:00", "url": "..."}` or `null`.
- `"links"`: each `{"label": "...", "url": "...", "note": "..."}` gets a QR code automatically.
  Use `"qr": "my-qr.png"` to show your own QR image instead, or `"qr": false` for no QR.
- `"work"`: cards `{"kind": "Poster", "title": "...", "summary": "...", "url": "...", "image": "poster.jpg"}`.

Files (poster PDFs, images, your own QR codes) can go in the `status/` folder and be referenced by file name.
Remember: no comma after the last item in a list.
