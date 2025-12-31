import { loadPyodide as loadPyodideFromNpm } from "pyodide";
import chunkwiseWheelPath from "../pyodide-wheels/chunkwise-1.0.0-py3-none-any.whl";
import langdetectWheelPath from "../pyodide-wheels/langdetect-1.0.9-py3-none-any.whl";

// Minimal Pyodide interface used by this package. We primarily load Pyodide from the
// npm "pyodide" module, but also support a global `loadPyodide` if the host app has
// already included the official Pyodide script.
export interface PyodideInterface {
  loadPackage(
    name: string | string[],
    options?: {
      messageCallback?: (msg: string) => void;
      errorCallback?: (msg: string) => void;
      checkPatches?: boolean;
    }
  ): Promise<void> | void;
  runPythonAsync(code: string): Promise<unknown>;
  globals: any;
}

declare global {
  interface Window {
    loadPyodide?: (options: { indexURL: string }) => Promise<PyodideInterface>;
  }
}

// ---- Types ----

export type BasicStrategy =
  | "character"
  | "token"
  | "word"
  | "sentence"
  | "multi_sentence"
  | "paragraph"
  | "recursive"
  | "sliding_window";

export type DocumentStructureStrategy =
  | "markdown"
  | "html"
  | "code";

export type FormatSpecificStrategy = "json" | "latex" | "regex";

export type SemanticStrategy = "semantic" | "cluster" | "late";

export type LlmStrategy =
  | "agentic"
  | "proposition"
  | "document_summary"
  | "keyword_summary"
  | "contextual"
  | "contextual_bm25";

export type RetrievalStrategy =
  | "sentence_window"
  | "auto_merging"
  | "parent_document"
  | "small_to_big"
  | "big_to_small"
  | "hierarchical";

export type HybridStrategy = "hybrid" | "adaptive";

export type ChunkStrategy =
  | BasicStrategy
  | DocumentStructureStrategy
  | FormatSpecificStrategy
  | SemanticStrategy
  | LlmStrategy
  | RetrievalStrategy
  | HybridStrategy;

export type Language = "auto" | "en" | "ar" | "multi";

export interface ArabicConfig {
  normalizeAlef?: boolean;
  normalizeYaa?: boolean;
  normalizeTaaMarbuta?: boolean;
  removeDiacritics?: boolean;
  removeTatweel?: boolean;
  useCamelTokenizer?: boolean;
  sentenceEndMarkers?: string[];
}

export interface EnglishConfig {
  useSpacy?: boolean;
  sentenceEndMarkers?: string[];
  preserveCase?: boolean;
}

export interface ChunkOptions {
  strategy?: ChunkStrategy;
  chunkSize?: number;
  chunkOverlap?: number;
  language?: Language;
  minChunkSize?: number;
  maxChunkSize?: number | null;
  separators?: string[] | null;
  sentencesPerChunk?: number;
  arabicConfig?: ArabicConfig;
  englishConfig?: EnglishConfig;
  includeMetadata?: boolean;
  computeTokens?: boolean;
}

export interface Chunk {
  content: string;
  index: number;
  startChar: number;
  endChar: number;
  metadata: Record<string, unknown>;
}

export interface InitOptions {
  /** Where to load pyodide from. Defaults to the official CDN. */
  pyodideIndexURL?: string;
}

export interface BrowserChunkwise {
  chunkText(text: string, options?: ChunkOptions): Promise<Chunk[]>;

  chunkFile(
    file: File | Blob,
    options?: ChunkOptions
  ): Promise<Chunk[]>;
}

let pyodidePromise: Promise<PyodideInterface> | undefined;

async function ensurePyodideScript(indexURL: string): Promise<void> {
  if (typeof document === "undefined") {
    throw new Error(
      "Cannot dynamically load Pyodide script because 'document' is not available (are you running in a non-browser environment?)."
    );
  }

  const existing = document.querySelector<HTMLScriptElement>(
    'script[data-wasm-chunkwise-pyodide="1"]'
  );

  if (existing) {
    // If a script already exists, wait for it to finish loading (or assume it's loaded).
    if (existing.dataset.loaded === "1") {
      return;
    }

    await new Promise<void>((resolve, reject) => {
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

  await new Promise<void>((resolve, reject) => {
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

async function getPyodide(indexURL?: string): Promise<PyodideInterface> {
  if (!pyodidePromise) {
    const globalAny: any = globalThis as any;
    const resolvedIndexURL = indexURL ?? "https://cdn.jsdelivr.net/pyodide/v0.29.0/full/";

    // Node-like environment: no window, rely on the npm 'pyodide' module if available.
    if (typeof window === "undefined") {
      if (typeof loadPyodideFromNpm !== "function") {
        throw new Error(
          "Pyodide is not available: the 'pyodide' npm module did not export loadPyodide."
        );
      }

      pyodidePromise = (loadPyodideFromNpm as any)({ indexURL: resolvedIndexURL });
      return pyodidePromise!;
    }

    // Browser environment: prefer an existing global loadPyodide, otherwise inject the CDN script.
    let loadPyodideFn: ((opts: { indexURL: string }) => Promise<PyodideInterface>) | undefined;

    if (typeof globalAny.loadPyodide === "function") {
      loadPyodideFn = globalAny.loadPyodide as any;
    } else if (typeof (window as any).loadPyodide === "function") {
      loadPyodideFn = (window as any).loadPyodide as any;
    }

    if (!loadPyodideFn) {
      // Automatically load pyodide.js from the CDN based on the resolved index URL.
      await ensurePyodideScript(resolvedIndexURL);

      const globalAfter: any = globalThis as any;
      if (typeof globalAfter.loadPyodide === "function") {
        loadPyodideFn = globalAfter.loadPyodide as any;
      } else if (typeof (window as any).loadPyodide === "function") {
        loadPyodideFn = (window as any).loadPyodide as any;
      }
    }

    if (!loadPyodideFn) {
      throw new Error(
        "Failed to load Pyodide in the browser. Could not obtain loadPyodide from the pyodide.js script."
      );
    }

    pyodidePromise = loadPyodideFn({ indexURL: resolvedIndexURL });
  }

  return pyodidePromise!;
}

/* @vite-ignore */
const PY_BOOTSTRAP = `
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

const SUPPORTED_TEXT_MIME_PREFIXES = ["text/"];
const SUPPORTED_TEXT_MIMES = new Set<string>([
  "application/json",
  "application/xml",
  "application/xhtml+xml",
]);
const SUPPORTED_TEXT_EXTENSIONS = new Set<string>([
  ".txt",
  ".md",
  ".markdown",
  ".html",
  ".htm",
  ".json",
  ".csv",
]);

function getFileExtension(name: string): string {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i).toLowerCase();
}

function isProbablyTextFile(file: File | Blob): boolean {
  const anyFile = file as File;

  if (typeof anyFile.type === "string" && anyFile.type.length > 0) {
    if (SUPPORTED_TEXT_MIME_PREFIXES.some((p) => anyFile.type.startsWith(p))) {
      return true;
    }
    if (SUPPORTED_TEXT_MIMES.has(anyFile.type)) {
      return true;
    }
  }

  if (typeof (anyFile as any).name === "string") {
    const ext = getFileExtension((anyFile as any).name);
    if (SUPPORTED_TEXT_EXTENSIONS.has(ext)) {
      return true;
    }
  }

  return false;
}

export async function initChunkwise(
  options: InitOptions = {}
): Promise<BrowserChunkwise> {
  const pyodide = await getPyodide(options.pyodideIndexURL);

  // Resolve the wheels relative to this module.
  // Note: This relies on the bundler (e.g. Vite, Webpack with appropriate loader) or
  // the build tool (tsup/esbuild) to handle these assets or for them to exist at these paths.
  const chunkWiseWheelUrl = new URL(chunkwiseWheelPath, import.meta.url).href;

  const langdetectWheelUrl = new URL(langdetectWheelPath, import.meta.url).href;

  try {
    // Ensure core scientific stack pieces that ChunkWise depends on are
    // available from the Pyodide distribution.
    // Define a no-op callback to suppress logs
    const quietOptions = { messageCallback: () => { }, errorCallback: () => { } };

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
  } catch (err: any) {
    console.error("Failed to initialize ChunkWise in Pyodide:", err.message);
    throw err; // surface the real reason to JS
  }

  async function chunkTextImpl(
    text: string,
    chunkOptions: ChunkOptions = {}
  ): Promise<Chunk[]> {
    const optsJson = JSON.stringify(chunkOptions ?? {});
    const fn = pyodide.globals.get("chunk_text_py");
    try {
      const resultJson = fn(text, optsJson) as string;
      const chunks: Chunk[] = JSON.parse(resultJson);
      return chunks;
    } finally {
      (fn as any)?.destroy?.();
    }
  }

  const api: BrowserChunkwise = {
    chunkText: chunkTextImpl,

    async chunkFile(file, chunkOptions = {}) {
      if (!isProbablyTextFile(file)) {
        throw new Error(
          "Unsupported file type for wasm-chunkwise. " +
          "Supported: plain text, Markdown, HTML, JSON, CSV and other text-based formats."
        );
      }

      const textFn = (file as any).text;
      if (typeof textFn !== "function") {
        throw new Error("Provided Blob/File does not support .text() method.");
      }

      const text = await textFn.call(file);
      return chunkTextImpl(text, chunkOptions);
    },
  };

  return api;
}
