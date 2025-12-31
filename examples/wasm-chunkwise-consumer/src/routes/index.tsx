
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState, useRef } from 'react'
import { initChunkwise, type BrowserChunkwise, type Chunk } from 'wasm-chunkwise'



export const Route = createFileRoute('/')({ component: App })

const EXAMPLE_TEXT = `يُعَدُّ الذَّكَاءُ الاصْطِنَاعِيُّ مَجَالاً وَاسِعاً شَهِدَ تَطَوُّراً هَائِلاً فِي الآوِنَةِ الْأَخِيرَةِ.
وَمِنْ أَهَمِّ تَطْبِيقَاتِهِ مُعَالَجَةُ اللُّغَاتِ الطَّبِيعِيَّةِ الَّتِي تَهْدِفُ إِلَى فَهْمِ اللُّغَةِ الْبَشَرِيَّةِ بِشَكْلٍ عَمِيقٍ.
تَتَمَيَّزُ اللُّغَةُ الْعَرَبِيَّةُ بِجَمَالِهَا وَدِقَّتِهَا فِي التَّعْبِيرِ، مِمَّا يَجْعَلُهَا مَجَالاً خِصْباً لِلْبَحْثِ وَالتَّطْوِيرِ التِّقْنِيِّ.
نَسْعَى مِنْ خِلَالِ هَذِهِ الْأَدَاةِ إِلَى تَوْفِيرِ حُلُولٍ فَعَّالَةٍ لِتَقْسِيمِ النُّصُوصِ الْعَرَبِيَّةِ بِدِقَّةٍ عَالِيَةٍ.

تُعْتَبَرُ خُوَارِزْمِيَّاتُ التَّعَلُّمِ الْعَمِيقِ حَجَرَ الزَّاوِيَةِ فِي النَّمَاذِجِ اللُّغَوِيَّةِ الْحَدِيثَةِ.
حَيْثُ تَقُومُ هَذِهِ الْخُوَارِزْمِيَّاتُ بِتَحْلِيلِ كَمِّيَّاتٍ ضَخْمَةٍ مِنَ الْبَيَانَاتِ النَّصِّيَّةِ لِاسْتِخْلَاصِ الْأَنْمَاطِ وَالْقَوَاعِدِ.
وَيُسَاعِدُ ذَلِكَ فِي تَحْسِينِ جَوْدَةِ التَّرْجَمَةِ الْآلِيَّةِ، وَالتَّلْخِيصِ، وَتَوْلِيدِ النُّصُوصِ.
إِنَّ دَمْجَ التَّشْكِيلِ مَعَ النَّصِّ الْعَرَبِيِّ يَزِيدُ مِنْ دِقَّةِ الْمُعَالَجَةِ وَيُزِيلُ اللُّبْسَ فِي الْمَعَانِي.

مرحباً بك في عالم المعالجة الآلية للغة العربية.
هذا النص هو مثال بسيط لتجربة تقسيم النصوص باستخدام مكتبة wasm - chunkwise.
تعتمد المكتبة على Pyodide لتشغيل كود Python داخل المتصفح.`

function App() {
  const [status, setStatus] = useState<string>('Initializing...')
  const [chunkwise, setChunkwise] = useState<BrowserChunkwise | null>(null)
  const [chunks, setChunks] = useState<Chunk[]>([])
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let mounted = true

    async function init() {
      try {
        const cw = await initChunkwise()
        if (mounted) {
          setChunkwise(cw)
          setStatus('Ready. Choose a file or click the button below.')
        }
      } catch (err) {
        console.error('Failed to init chunkwise:', err)
        if (mounted) {
          setStatus('Error initializing chunkwise. Check console.')
        }
      }
    }

    init()
    return () => { mounted = false }
  }, [])

  const handleChunkText = async () => {
    if (!chunkwise) return
    setLoading(true)
    setStatus('Chunking example text...')
    setChunks([])
    try {
      const result = await chunkwise.chunkText(EXAMPLE_TEXT, {
        strategy: 'recursive',
        language: 'ar',
        chunkSize: 50,
        chunkOverlap: 10
      })
      setChunks(result)
      setStatus(`Done.Generated ${result.length} chunks.`)
    } catch (err) {
      console.error(err)
      setStatus('Error chunking text.')
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !chunkwise) return

    setLoading(true)
    setStatus(`Chunking file "${file.name}"...`)
    setChunks([])

    try {
      const result = await chunkwise.chunkFile(file, {
        strategy: 'recursive',
        language: 'ar',
        chunkSize: 50,
        chunkOverlap: 10,
        arabicConfig: {
          normalizeAlef: true,
          normalizeYaa: true,
          normalizeTaaMarbuta: true,
          removeDiacritics: true,
          removeTatweel: true,
          useCamelTokenizer: true,
        }
      })
      setChunks(result)
      setStatus(`Done.Generated ${result.length} chunks from file.`)
    } catch (err) {
      console.error(err)
      setStatus('Error chunking file.')
    } finally {
      setLoading(false)
      // Reset input so same file can be selected again if needed
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-8 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold text-amber-500">wasm-chunkwise Consumer</h1>
          <p className="text-slate-400">Status: <span className="font-mono text-cyan-400">{status}</span></p>
        </header>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center p-6 bg-slate-900 rounded-xl border border-slate-800 shadow-xl">
          <button
            onClick={handleChunkText}
            disabled={!chunkwise || loading}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
          >
            Chunk Example Text
          </button>

          <div className="text-slate-500 hidden sm:block">|</div>

          <label className="block">
            <span className="sr-only">Choose text file</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.json,.html"
              onChange={handleFileChange}
              disabled={!chunkwise || loading}
              className="block w-full text-sm text-slate-400
                file:mr-4 file:py-2 file:px-4
                file:rounded-lg file:border-0
                file:text-sm file:font-semibold
                file:bg-slate-800 file:text-cyan-400
                hover:file:bg-slate-700
                disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </label>
        </div>

        {chunks.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-300">Chunks ({chunks.length})</h2>
            <div className="grid gap-4">
              {chunks.map((chunk, i) => (
                <div key={i} className="p-4 bg-slate-900 rounded-lg border border-slate-800 hover:border-slate-700 transition-colors">
                  <div className="flex justify-between items-start mb-2 text-xs text-slate-500 font-mono">
                    <span>Index: {chunk.index}</span>
                    <span>Range: {chunk.startChar}-{chunk.endChar}</span>
                  </div>
                  <p dir="auto" className="whitespace-pre-wrap leading-relaxed text-slate-300">
                    {chunk.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
