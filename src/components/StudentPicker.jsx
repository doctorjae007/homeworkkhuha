import { useMemo, useState } from 'react'
import { inputCls } from './ui'

/** เลือกรายชื่อนักเรียนเข้าห้องวิชา — เลือกได้หลายห้องเรียน */
export default function StudentPicker({ students, selected, onChange }) {
  const [q, setQ] = useState('')
  const sel = useMemo(() => new Set(selected), [selected])
  const shown = students.filter((s) => !q || s.name.includes(q) || String(s.no) === q.trim())
  const allShownSelected = shown.length > 0 && shown.every((s) => sel.has(s.id))

  const toggle = (id) => {
    const next = new Set(sel)
    next.has(id) ? next.delete(id) : next.add(id)
    onChange([...next])
  }
  const toggleAll = () => {
    const next = new Set(sel)
    shown.forEach((s) => (allShownSelected ? next.delete(s.id) : next.add(s.id)))
    onChange([...next])
  }

  return (
    <div className="rounded-xl border border-neutral-200">
      <div className="flex items-center gap-2 border-b border-neutral-200 p-2">
        <input className={inputCls + ' py-2 text-sm'} placeholder="ค้นหาชื่อหรือเลขที่" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" onClick={toggleAll} className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100">
          {allShownSelected ? 'ไม่เลือกทั้งหมด' : 'เลือกทั้งหมด'}
        </button>
      </div>
      <ul className="max-h-80 divide-y divide-neutral-100 overflow-y-auto">
        {shown.map((s) => (
          <li key={s.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-neutral-50">
              <input type="checkbox" className="h-5 w-5 accent-neutral-900" checked={sel.has(s.id)} onChange={() => toggle(s.id)} />
              <span className="w-8 text-sm tabular-nums text-neutral-500">{s.no}</span>
              <span className="flex-1">{s.name}</span>
              <span className="text-xs text-neutral-400">{s.classroom}</span>
            </label>
          </li>
        ))}
        {shown.length === 0 && <li className="p-4 text-center text-sm text-neutral-500">ไม่พบรายชื่อ</li>}
      </ul>
      <div className="border-t border-neutral-200 px-3 py-2 text-sm text-neutral-600">เลือกแล้ว {selected.length} คน</div>
    </div>
  )
}
