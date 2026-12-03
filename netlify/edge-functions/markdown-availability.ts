// Netlify Edge Function: markdown availability for AI agents
// (https://agentdocsspec.com/spec/web/markdown-availability/)
//
// The Hugo build emits a markdown copy of every page at <page-path>/index.md
// (see the "markdown" output format in hugo.yaml). This edge function:
//
//   1. markdown-url-support — serves /docs/foo.md (or /docs/foo/.md) from
//      /docs/foo/index.md, so appending .md to any page URL returns markdown.
//   2. content-negotiation — when a request sends `Accept: text/markdown`
//      (e.g. Claude Code, Cursor), serves the markdown version of the page.
//
// Both paths set `Content-Type: text/markdown` explicitly, since Netlify's
// static file serving does not guarantee it for .md files.

import type { Config, Context } from "@netlify/edge";

export default async (request: Request, context: Context) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return context.next();
  }

  const url = new URL(request.url);
  const path = url.pathname;

  if (path.startsWith("/api/") || path.startsWith("/.netlify/")) {
    return context.next();
  }

  const isMdUrl = path.endsWith(".md");
  const wantsMarkdown = (request.headers.get("accept") ?? "").includes(
    "text/markdown",
  );

  if (!isMdUrl && !wantsMarkdown) {
    return context.next();
  }

  // Content negotiation only applies to extensionless page paths. A path whose
  // last segment contains a dot is a static asset (css, js, txt, png, ...).
  if (!isMdUrl && hasExtension(path)) {
    return context.next();
  }

  const target = mdTargetPath(path);

  // Direct request for the physical file (e.g. /docs/foo/index.md): serve it
  // as-is, only normalizing the content type. Rewriting to itself is a no-op.
  let response: Response;
  if (target === path) {
    response = await context.next();
  } else {
    response = await context.rewrite(new URL(target, url.origin));
  }

  if (response.status >= 400) {
    // No markdown version of this path — fall back to normal handling so
    // unknown .md URLs 404 and Accept-negotiated misses still get HTML.
    return context.next();
  }

  return withMarkdownHeaders(response);
};

export const config: Config = {
  path: "/*",
  excludedPath: [
    "/api/*",
    "/.netlify/*",
    "/css/*",
    "/js/*",
    "/img/*",
    "/images/*",
    "/videos/*",
    "/favicons/*",
    "/operator-docs/*",
    "/search-index.json",
    "/llms.txt",
  ],
};

/**
 * Map a page URL to the markdown file Hugo emitted for it.
 *   /docs/foo.md      -> /docs/foo/index.md
 *   /docs/foo/.md     -> /docs/foo/index.md
 *   /docs/foo/        -> /docs/foo/index.md
 *   /docs/foo/index.md -> /docs/foo/index.md (unchanged)
 *   /                 -> /index.md
 */
function mdTargetPath(pathname: string): string {
  let p = pathname.replace(/\/+$/, "");
  if (p.endsWith("/index.md")) return p;
  p = p.replace(/\.md$/, "").replace(/\/+$/, "");
  if (p === "") return "/index.md";
  return `${p}/index.md`;
}

function hasExtension(pathname: string): boolean {
  const last = pathname.split("/").pop() ?? "";
  return last.includes(".");
}

function withMarkdownHeaders(response: Response): Response {
  const out = new Response(response.body, response);
  out.headers.set("content-type", "text/markdown; charset=utf-8");
  out.headers.append("vary", "Accept");
  return out;
}
