import { useRef, useState } from 'react'
import { compressImage } from '../lib/image'
import { DEMO } from '../lib/api'
import { Icon } from './ui'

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
          className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-neutral-300 bg-white py-5 text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50">
          <Icon name="camera" className="h-6 w-6 text-neutral-500" />
          <span className="text-sm font-medium">ถ่ายรูป</span>
        </button>
        <button type="button" onClick={() => galleryRef.current.click()}
          className="flex flex-col items-center gap-1 rounded-2xl border border-dashed border-neutral-300 bg-white py-5 text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50">
          <Icon name="image" className="h-6 w-6 text-neutral-500" />
          <span className="text-sm font-medium">เลือกจากคลังรูป</span>
        </button>
      </div>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => addFiles([...e.target.files])} />
      <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles([...e.target.files])} />

      {busy && <p className="mt-2 text-sm text-neutral-500">กำลังเตรียมรูป...</p>}

      {photos.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <div key={i} className="relative aspect-square overflow-hidden rounded-xl bg-neutral-100">
              <img src={p.preview} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => onChange(photos.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-neutral-900/60 text-white" aria-label="ลบรูป">
                <Icon name="x" className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
