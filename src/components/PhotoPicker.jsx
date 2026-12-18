import { useRef, useState } from 'react'
import { compressImage } from '../lib/image'
import { DEMO } from '../lib/api'

/** เลือกรูป: ถ่ายจากกล้องโดยตรง หรือเลือกจากคลังรูป (หลายรูปได้) */
export default function PhotoPicker({ photos, onChange }) {
  const cameraRef = useRef()
  const galleryRef = useRef()
  const [busy, setBusy] = useState(false)

  const addFiles = async (files) => {
    if (!files?.length) return
    setBusy(true)
    try {
      const out = []
      for (const f of files) {
        if (!f.type.startsWith('image/')) continue
        // โหมดทดลองเก็บใน localStorage จึงย่อให้เล็กลงกว่า
        out.push(await compressImage(f, DEMO ? 900 : 1600, DEMO ? 0.7 : 0.82))
      }
      onChange([...photos, ...out])
    } finally {
      setBusy(false)
      cameraRef.current.value = ''
      galleryRef.current.value = ''
    }
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => cameraRef.current.click()}
          className="flex flex-col items-center gap-1 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50 py-4 text-indigo-700 hover:bg-indigo-100">
          <span className="text-2xl">📷</span>
          <span className="text-sm font-medium">ถ่ายรูป</span>
        </button>
        <button type="button" onClick={() => galleryRef.current.click()}
          className="flex flex-col items-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-4 text-slate-700 hover:bg-slate-100">
          <span className="text-2xl">🖼️</span>
          <span className="text-sm font-medium">เลือกจากคลังรูป</span>
        </button>
      </div>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => addFiles([...e.target.files])} />
      <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles([...e.target.files])} />

      {busy && <p className="mt-2 text-sm text-slate-500">กำลังเตรียมรูป...</p>}

      {photos.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <div key={i} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
              <img src={p.preview} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => onChange(photos.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white" aria-label="ลบรูป">
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
