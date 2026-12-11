{{- /*
  Markdown representation of a section (or home) page, served for AI agents
  via the "markdown" output format (see hugo.yaml). Reached by appending .md
  to the page URL or by sending Accept: text/markdown (Netlify edge function).
*/ -}}
> For the complete documentation index, see [llms.txt](/llms.txt). Markdown versions of all pages are available by appending `.md` to any URL path.

# {{ .Title }}

{{ .RawContent }}
