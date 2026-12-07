# n8n-nodes-pdfio

n8n community node for [pdfio](https://pdfio.dev). One operation: HTML or URL to a binary PDF.

## Install
In n8n: Settings, Community Nodes, install `n8n-nodes-pdfio`.

## Credentials
Create a "pdfio API" credential with your API key (Bearer auth). Base URL defaults to `https://api.pdfio.dev`. The credential test calls `GET /v1/usage`.

## Node
Pick source HTML or URL; the PDF is attached as binary on the configured property (default `data`). Options: format, landscape, header/footer HTML, print background, wait for, filename. "Continue on fail" yields an error item instead of stopping.

## Packaging notes (n8n community-node rules, checked against docs.n8n.io)
- Package name starts with `n8n-nodes-`, keyword `n8n-community-node-package`, nodes/credentials listed in the `n8n` section pointing at `dist/`.
- No runtime dependencies (required for verified nodes); `n8n-workflow` is a peer dependency.
- Verified-node submission additionally needs: `@n8n/node-cli` >= 0.23.0 devDependency, publishing from GitHub Actions with npm provenance (local publish not accepted since 2026-05-01), submission via the n8n Creator Portal. Not done in this PR (ops lane owns `.github/`).

## Development
```bash
pnpm --filter n8n-nodes-pdfio test
pnpm --filter n8n-nodes-pdfio build
```
