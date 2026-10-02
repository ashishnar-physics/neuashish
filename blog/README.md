# How to add a blog post

1. Create a Markdown file in `blog/posts/`, e.g. `blog/posts/my-first-post.md`.
   Write the post body in Markdown (headings with `##`, **bold**, links, images, lists).
   Don't repeat the title at the top; it comes from `posts.json`.
2. Add an entry to `blog/posts.json` (newest posts appear first automatically):

```json
[
  {
    "slug": "my-first-post",
    "title": "My first post",
    "date": "2026-10-02",
    "summary": "One or two sentences shown on the blog list.",
    "tags": ["IceCube", "Instrumentation"]
  }
]
```

`slug` must match the file name (without `.md`). Commit both files and the site redeploys.
Images can go in `blog/posts/` too and be referenced as `![caption](posts/photo.jpg)`.
