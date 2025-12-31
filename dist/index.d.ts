interface PyodideInterface {
    loadPackage(name: string | string[], options?: {
        messageCallback?: (msg: string) => void;
        errorCallback?: (msg: string) => void;
        checkPatches?: boolean;
    }): Promise<void> | void;
    runPythonAsync(code: string): Promise<unknown>;
    globals: any;
}
declare global {
    interface Window {
        loadPyodide?: (options: {
            indexURL: string;
        }) => Promise<PyodideInterface>;
    }
}
type BasicStrategy = "character" | "token" | "word" | "sentence" | "multi_sentence" | "paragraph" | "recursive" | "sliding_window";
type DocumentStructureStrategy = "markdown" | "html" | "code";
type FormatSpecificStrategy = "json" | "latex" | "regex";
type SemanticStrategy = "semantic" | "cluster" | "late";
type LlmStrategy = "agentic" | "proposition" | "document_summary" | "keyword_summary" | "contextual" | "contextual_bm25";
type RetrievalStrategy = "sentence_window" | "auto_merging" | "parent_document" | "small_to_big" | "big_to_small" | "hierarchical";
type HybridStrategy = "hybrid" | "adaptive";
type ChunkStrategy = BasicStrategy | DocumentStructureStrategy | FormatSpecificStrategy | SemanticStrategy | LlmStrategy | RetrievalStrategy | HybridStrategy;
type Language = "auto" | "en" | "ar" | "multi";
interface ArabicConfig {
    normalizeAlef?: boolean;
    normalizeYaa?: boolean;
    normalizeTaaMarbuta?: boolean;
    removeDiacritics?: boolean;
    removeTatweel?: boolean;
    useCamelTokenizer?: boolean;
    sentenceEndMarkers?: string[];
}
interface EnglishConfig {
    useSpacy?: boolean;
    sentenceEndMarkers?: string[];
    preserveCase?: boolean;
}
interface ChunkOptions {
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
interface Chunk {
    content: string;
    index: number;
    startChar: number;
    endChar: number;
    metadata: Record<string, unknown>;
}
interface InitOptions {
    /** Where to load pyodide from. Defaults to the official CDN. */
    pyodideIndexURL?: string;
}
interface BrowserChunkwise {
    chunkText(text: string, options?: ChunkOptions): Promise<Chunk[]>;
    chunkFile(file: File | Blob, options?: ChunkOptions): Promise<Chunk[]>;
}
declare function initChunkwise(options?: InitOptions): Promise<BrowserChunkwise>;

export { type ArabicConfig, type BasicStrategy, type BrowserChunkwise, type Chunk, type ChunkOptions, type ChunkStrategy, type DocumentStructureStrategy, type EnglishConfig, type FormatSpecificStrategy, type HybridStrategy, type InitOptions, type Language, type LlmStrategy, type PyodideInterface, type RetrievalStrategy, type SemanticStrategy, initChunkwise };
