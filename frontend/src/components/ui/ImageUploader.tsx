import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { uploadFile } from '../../lib/api'
import { Label } from './Field'

export function ImageUploader({
  label,
  folder,
  value,
  onChange,
  multiple = false,
}: {
  label: string
  folder: string
  value: string[]
  onChange: (urls: string[]) => void
  multiple?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setBusy(true)
    setError(null)
    try {
      const uploaded: string[] = []
      for (const file of Array.from(files)) {
        const { url } = await uploadFile(file, folder)
        uploaded.push(url)
      }
      onChange(multiple ? [...value, ...uploaded] : uploaded.slice(0, 1))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function removeAt(idx: number) {
    onChange(value.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {value.map((url, i) => (
          <div key={url} className="group relative h-20 w-20 overflow-hidden rounded-xl border border-line">
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(i)}
              className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-all group-hover:opacity-100"
            >
              <Trash2 className="h-4 w-4 text-white" />
            </button>
          </div>
        ))}
        {(multiple || value.length === 0) && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-line text-faint transition-all hover:border-accent hover:text-accent"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-rose-600 dark:text-rose-300">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  )
}
