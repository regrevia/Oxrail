#!/usr/bin/env node
// The MCP server is the packaged browser-control runtime. It starts only when it is
// the entry module, so point argv[1] at it before importing: this launcher exists to
// name it, not to wrap it.
import { fileURLToPath } from "node:url";

const runtime = new URL(
  "../integrations/dsh/oxrail-dsh/runtime/mcp.mjs",
  import.meta.url,
);
process.argv[1] = fileURLToPath(runtime);
await import(runtime.href);
