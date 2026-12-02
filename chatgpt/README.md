# CommFlow for ChatGPT

The package OpenAI's plugin directory takes for CommFlow. It wraps the same MCP server as the Claude plugin (`https://api.commflow.io/mcp`) and the same skills (`../skills`).

- `plugin.json`: the listing, the review test cases and the demo video link (Agent Plugins 1.0.0, OpenAI's settings under `extensions["com.openai"]`).
- `mcp.json`: the server. Sign-in is found from the server's OAuth metadata, so nothing about it is configured here.
- `assets/logo.png`: the logo, 1024 px.

Build the ZIP to upload at platform.openai.com/plugins:

```
node chatgpt/build.mjs           # needs review.demo_recording_url
node chatgpt/build.mjs --draft   # while the demo video isn't ready
```

It checks OpenAI's limits first and writes `dist/commflow-chatgpt-<version>.zip`. Raise `version` for every upload after the first. Reviewer credentials go in the portal's review details, never in this folder.
