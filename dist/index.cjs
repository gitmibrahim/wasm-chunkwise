"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  initChunkwise: () => initChunkwise
});
module.exports = __toCommonJS(index_exports);
var import_pyodide = require("pyodide");

// pyodide-wheels/chunkwise-1.0.0-py3-none-any.whl
var chunkwise_1_0_0_py3_none_any_default = "./chunkwise-1.0.0-py3-none-any.whl";

// pyodide-wheels/langdetect-1.0.9-py3-none-any.whl
var langdetect_1_0_9_py3_none_any_default = "./langdetect-1.0.9-py3-none-any.whl";

// src/index.ts
var import_meta = {};
var pyodidePromise;
async function ensurePyodideScript(indexURL) {
  if (typeof document === "undefined") {
    throw new Error(
      "Cannot dynamically load Pyodide script because 'document' is not available (are you running in a non-browser environment?)."
    );
  }
  const existing = document.querySelector(
    'script[data-wasm-chunkwise-pyodide="1"]'
  );
  if (existing) {
    if (existing.dataset.loaded === "1") {
      return;
    }
    await new Promise((resolve, reject) => {
      existing.addEventListener(
        "load",
        () => {
          existing.dataset.loaded = "1";
          resolve();
        },
        { once: true }
      );
      existing.addEventListener(
        "error",
        () => reject(new Error("Failed to load existing Pyodide script.")),
        { once: true }
      );
    });
    return;
  }
  const src = indexURL.replace(/\/+$/, "/") + "pyodide.js";
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.wasmChunkwisePyodide = "1";
    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "1";
        resolve();
      },
      { once: true }
    );
    script.addEventListener(
      "error",
      () => reject(new Error(`Failed to load Pyodide script from ${src}`)),
      { once: true }
    );
    document.head.appendChild(script);
  });
}
async function getPyodide(indexURL) {
  if (!pyodidePromise) {
    const globalAny = globalThis;
    const resolvedIndexURL = indexURL ?? "https://cdn.jsdelivr.net/pyodide/v0.29.0/full/";
    if (typeof window === "undefined") {
      if (typeof import_pyodide.loadPyodide !== "function") {
        throw new Error(
          "Pyodide is not available: the 'pyodide' npm module did not export loadPyodide."
        );
      }
      pyodidePromise = (0, import_pyodide.loadPyodide)({ indexURL: resolvedIndexURL });
      return pyodidePromise;
    }
    let loadPyodideFn;
    if (typeof globalAny.loadPyodide === "function") {
      loadPyodideFn = globalAny.loadPyodide;
    } else if (typeof window.loadPyodide === "function") {
      loadPyodideFn = window.loadPyodide;
    }
    if (!loadPyodideFn) {
      await ensurePyodideScript(resolvedIndexURL);
      const globalAfter = globalThis;
      if (typeof globalAfter.loadPyodide === "function") {
        loadPyodideFn = globalAfter.loadPyodide;
      } else if (typeof window.loadPyodide === "function") {
        loadPyodideFn = window.loadPyodide;
      }
    }
    if (!loadPyodideFn) {
      throw new Error(
        "Failed to load Pyodide in the browser. Could not obtain loadPyodide from the pyodide.js script."
      );
    }
    pyodidePromise = loadPyodideFn({ indexURL: resolvedIndexURL });
  }
  return pyodidePromise;
}
var PY_BOOTSTRAP = `
import json
import sys
import types

# Provide lightweight fallbacks for optional heavy dependencies that are not
# available in Pyodide (or that we deliberately don't install).
if "regex" not in sys.modules:
  import re as _re

  _regex_mod = types.ModuleType("regex")
  _regex_mod.compile = _re.compile
  _regex_mod.match = _re.match
  _regex_mod.search = _re.search
  _regex_mod.findall = _re.findall
  _regex_mod.sub = _re.sub
  sys.modules["regex"] = _regex_mod

if "tiktoken" not in sys.modules:
  _tiktoken_mod = types.ModuleType("tiktoken")

  def _unsupported(*args, **kwargs):
    raise RuntimeError(
      "Token counting via tiktoken is not supported in this Pyodide build."
    )

  _tiktoken_mod.get_encoding = _unsupported
  _tiktoken_mod.encoding_for_model = _unsupported
  sys.modules["tiktoken"] = _tiktoken_mod

from chunkwise import Chunker
from chunkwise.config import ChunkConfig, ArabicConfig, EnglishConfig


def _make_config(opts: dict) -> ChunkConfig:
  arabic_cfg = opts.get("arabicConfig") or {}
  english_cfg = opts.get("englishConfig") or {}

  arabic = ArabicConfig(
    normalize_alef=arabic_cfg.get("normalizeAlef", True),
    normalize_yaa=arabic_cfg.get("normalizeYaa", True),
    normalize_taa_marbuta=arabic_cfg.get("normalizeTaaMarbuta", False),
    remove_diacritics=arabic_cfg.get("removeDiacritics", True),
    remove_tatweel=arabic_cfg.get("removeTatweel", True),
    use_camel_tokenizer=arabic_cfg.get("useCamelTokenizer", False),
    sentence_end_markers=arabic_cfg.get("sentenceEndMarkers") or None,
  )

  english = EnglishConfig(
    use_spacy=english_cfg.get("useSpacy", False),
    sentence_end_markers=english_cfg.get("sentenceEndMarkers") or None,
    preserve_case=english_cfg.get("preserveCase", True),
  )

  config = ChunkConfig(
    strategy=opts.get("strategy", "recursive"),
    chunk_size=opts.get("chunkSize", 512),
    chunk_overlap=opts.get("chunkOverlap", 50),
    language=opts.get("language", "auto"),
    min_chunk_size=opts.get("minChunkSize", 100),
    max_chunk_size=opts.get("maxChunkSize"),
    separators=opts.get("separators"),
    sentences_per_chunk=opts.get("sentencesPerChunk", 3),
    arabic_config=arabic,
    english_config=english,
    include_metadata=opts.get("includeMetadata", True),
    compute_tokens=opts.get("computeTokens", True),
  )

  return config


def chunk_text_py(text: str, opts_json: str) -> str:
  opts = json.loads(opts_json)
  config = _make_config(opts)
  chunker = Chunker(config=config)
  chunks = chunker.chunk(text)

  res = []
  for c in chunks:
    res.append({
      "content": c.content,
      "index": getattr(c, "index", len(res)),
      "startChar": getattr(c, "start_char", 0),
      "endChar": getattr(c, "end_char", 0),
      "metadata": getattr(c, "metadata", {}) or {},
    })

  return json.dumps(res, ensure_ascii=False)
`;
var SUPPORTED_TEXT_MIME_PREFIXES = ["text/"];
var SUPPORTED_TEXT_MIMES = /* @__PURE__ */ new Set([
  "application/json",
  "application/xml",
  "application/xhtml+xml"
]);
var SUPPORTED_TEXT_EXTENSIONS = /* @__PURE__ */ new Set([
  ".txt",
  ".md",
  ".markdown",
  ".html",
  ".htm",
  ".json",
  ".csv"
]);
function getFileExtension(name) {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i).toLowerCase();
}
function isProbablyTextFile(file) {
  const anyFile = file;
  if (typeof anyFile.type === "string" && anyFile.type.length > 0) {
    if (SUPPORTED_TEXT_MIME_PREFIXES.some((p) => anyFile.type.startsWith(p))) {
      return true;
    }
    if (SUPPORTED_TEXT_MIMES.has(anyFile.type)) {
      return true;
    }
  }
  if (typeof anyFile.name === "string") {
    const ext = getFileExtension(anyFile.name);
    if (SUPPORTED_TEXT_EXTENSIONS.has(ext)) {
      return true;
    }
  }
  return false;
}
async function initChunkwise(options = {}) {
  const pyodide = await getPyodide(options.pyodideIndexURL);
  const chunkWiseWheelUrl = new URL(chunkwise_1_0_0_py3_none_any_default, import_meta.url).href;
  const langdetectWheelUrl = new URL(langdetect_1_0_9_py3_none_any_default, import_meta.url).href;
  try {
    const quietOptions = { messageCallback: () => {
    }, errorCallback: () => {
    } };
    console.log("Loading wasm-chunkwise");
    await pyodide.loadPackage("numpy", quietOptions);
    await pyodide.loadPackage("tiktoken", quietOptions);
    await pyodide.loadPackage("pydantic", quietOptions);
    await pyodide.loadPackage("micropip", quietOptions);
    await pyodide.loadPackage("six", quietOptions);
    await pyodide.runPythonAsync(`
      import micropip

      # Install language detection support from the bundled pure-Python wheel.
      await micropip.install("${langdetectWheelUrl}", keep_going=True)

      # Install ChunkWise itself but skip heavy optional deps (regex, tiktoken)
      # which don't have pure-Python wheels for Pyodide.
      await micropip.install("${chunkWiseWheelUrl}", deps=False)
    `);
    await pyodide.runPythonAsync(PY_BOOTSTRAP);
    console.log("Loaded wasm-chunkwise");
  } catch (err) {
    console.error("Failed to initialize ChunkWise in Pyodide:", err.message);
    throw err;
  }
  async function chunkTextImpl(text, chunkOptions = {}) {
    const optsJson = JSON.stringify(chunkOptions ?? {});
    const fn = pyodide.globals.get("chunk_text_py");
    try {
      const resultJson = fn(text, optsJson);
      const chunks = JSON.parse(resultJson);
      return chunks;
    } finally {
      fn?.destroy?.();
    }
  }
  const api = {
    chunkText: chunkTextImpl,
    async chunkFile(file, chunkOptions = {}) {
      if (!isProbablyTextFile(file)) {
        throw new Error(
          "Unsupported file type for wasm-chunkwise. Supported: plain text, Markdown, HTML, JSON, CSV and other text-based formats."
        );
      }
      const textFn = file.text;
      if (typeof textFn !== "function") {
        throw new Error("Provided Blob/File does not support .text() method.");
      }
      const text = await textFn.call(file);
      return chunkTextImpl(text, chunkOptions);
    }
  };
  return api;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  initChunkwise
});
//# sourceMappingURL=index.cjs.map