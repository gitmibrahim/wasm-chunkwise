# wasm-chunkwise

Browser-friendly wrapper around the Python [ChunkWise](https://github.com/h9-tec/ChunkWise) library using Pyodide (Python compiled to WebAssembly).

This package lets you chunk Arabic and English text **in the browser** to avoid uploading full documents to your backend.

## Installation

```bash
npm install wasm-chunkwise
```

You must also ensure your app can load Pyodide from a CDN (default) or your own host.

## Basic usage

### Initialize once

```ts
import { initChunkwise } from "wasm-chunkwise";

const chunkwise = await initChunkwise();
```

### Chunk plain text

```ts
const chunks = await chunkwise.chunkText("some Arabic or English text", {
  strategy: "recursive",
  language: "auto",
});

console.log(chunks);
```

### Chunk a browser `File`

This reads the file content on the client (`File.text()`) and then chunks the resulting text in Pyodide.

```ts
const input = document.querySelector<HTMLInputElement>("#file-input")!;

input.addEventListener("change", async () => {
  if (!input.files?.length) return;
  const file = input.files[0];

  const chunks = await chunkwise.chunkFile(file, {
    strategy: "recursive",
    language: "auto",
  });

  console.log("Chunks:", chunks);
});
```

### Supported file types for `chunkFile`

`chunkFile` currently treats the input as **text** and uses `File.text()` under the hood.

Supported types (by MIME or extension):

- Any `text/*` (e.g. `text/plain`, `text/markdown`, `text/html`, `text/csv`)
- `application/json`, `application/xml`, `application/xhtml+xml`
- Extensions: `.txt`, `.md`, `.markdown`, `.html`, `.htm`, `.json`, `.csv`

Binary formats like `.pdf`, `.docx`, images, etc. are **not** supported in this browser build. For those, extract the text first (e.g. using a JS PDF/Word parser or a backend service), then call `chunkText(extractedText, options)`.

## Example: simple browser demo

There is a minimal example under `examples/simple` that uses `<input type="file">` and logs the chunks to the browser console.

### Steps

1. Build the library (this produces `dist/index.js` used by the example):

   ```bash
   npm run build
   ```

2. Serve the repo with any static HTTP server (for example using `serve`):

   ```bash
   npx serve .
   ```

3. Open the example in your browser:

   - Navigate to `http://localhost:3000/examples/simple/` (or the URL printed by your server)
   - Select a text/markdown/HTML/JSON/CSV file
   - Open the browser devtools console to see the chunks.

---

This is an early browser build: some ChunkWise strategies that rely on heavy native dependencies or external LLMs/embeddings may not work out-of-the-box in Pyodide. For best results, start with text-based strategies like `recursive`, `sentence`, `paragraph`, `markdown`, etc.
