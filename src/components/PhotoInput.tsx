'use client'

import { useRef, useState } from 'react'

// Maior lado da foto enviada. Fotos de celular (4000+ px, vários MB) são reduzidas sozinhas.
const MAX_SIDE = 1600

type Decoded = { source: CanvasImageSource; width: number; height: number; release: () => void }

async function decode(file: File): Promise<Decoded> {
  if ('createImageBitmap' in window) {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() }
    } catch {
      // tenta pelo outro caminho abaixo
    }
  }
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.src = url
  await img.decode()
  return {
    source: img,
    width: img.naturalWidth,
    height: img.naturalHeight,
    release: () => URL.revokeObjectURL(url),
  }
}

function toHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

// Cor das bordas da foto. Se o fundo for liso, usamos essa cor (a foto "se funde" ao quadro);
// se for movimentado (cenário, sombras fortes), usamos branco.
function edgeColor(ctx: CanvasRenderingContext2D, w: number, h: number): string {
  const band = Math.max(2, Math.round(Math.min(w, h) * 0.02))
  const regions: [number, number, number, number][] = [
    [0, 0, w, band],
    [0, h - band, w, band],
    [0, band, band, h - 2 * band],
    [w - band, band, band, h - 2 * band],
  ]
  let n = 0
  let sr = 0, sg = 0, sb = 0
  let qr = 0, qg = 0, qb = 0
  for (const [x, y, rw, rh] of regions) {
    if (rw <= 0 || rh <= 0) continue
    const d = ctx.getImageData(x, y, rw, rh).data
    for (let i = 0; i < d.length; i += 16) {
      const r = d[i], g = d[i + 1], b = d[i + 2]
      n++
      sr += r; sg += g; sb += b
      qr += r * r; qg += g * g; qb += b * b
    }
  }
  if (n === 0) return '#ffffff'
  const mr = sr / n, mg = sg / n, mb = sb / n
  const spread = Math.sqrt(
    Math.max(qr / n - mr * mr, 0) + Math.max(qg / n - mg * mg, 0) + Math.max(qb / n - mb * mb, 0),
  )
  return spread > 30 ? '#ffffff' : toHex(mr, mg, mb)
}

async function process(file: File): Promise<{ file: File; bg: string; preview: string }> {
  const { source, width, height, release } = await decode(file)
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
    const w = Math.max(1, Math.round(width * scale))
    const h = Math.max(1, Math.round(height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('sem canvas')
    ctx.fillStyle = '#ffffff' // fundo transparente (PNG) vira branco
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(source, 0, 0, w, h)
    const bg = edgeColor(ctx, w, h)
    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86))
    if (!blob) throw new Error('sem imagem')
    const out = new File([blob], 'foto.jpg', { type: 'image/jpeg' })
    return { file: out, bg, preview: URL.createObjectURL(blob) }
  } finally {
    release()
  }
}

export default function PhotoInput({ label = 'Foto (opcional)' }: { label?: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [bg, setBg] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    setBg('')
    setPreview(null)
    if (!file) return
    setBusy(true)
    try {
      const result = await process(file)
      // troca o arquivo escolhido pela versão ajustada (o formulário envia esta)
      const dt = new DataTransfer()
      dt.items.add(result.file)
      if (inputRef.current) inputRef.current.files = dt.files
      setBg(result.bg)
      setPreview(result.preview)
    } catch {
      // Se não deu para ajustar (formato incomum), enviamos a foto original e o servidor avisa se não servir.
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <label className="text-sm font-medium text-slate-700">
        {label}
        <input
          ref={inputRef}
          name="image"
          type="file"
          accept="image/*"
          onChange={onChange}
          className="w-full mt-1 px-3 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
        />
      </label>
      <input type="hidden" name="image_bg" value={bg} />
      <p className="text-xs text-slate-400 mt-1">
        Pode enviar a foto como está: o site reduz o tamanho e ajusta sozinho.
      </p>
      {busy && <p className="text-xs text-slate-500 mt-2">Ajustando a foto…</p>}
      {preview && !busy && (
        <div className="mt-3 flex items-center gap-3">
          <div
            className="w-28 h-24 rounded-lg overflow-hidden border border-slate-200 shrink-0"
            style={{ backgroundColor: bg || '#ffffff' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Prévia da foto" className="w-full h-full object-contain" />
          </div>
          <p className="text-xs text-slate-500">Assim a foto vai aparecer, inteira, com o espaço ao redor preenchido.</p>
        </div>
      )}
    </div>
  )
}
