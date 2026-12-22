import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { call, DEMO, getRoomPassword, setRoomPassword } from '../lib/api'

const ICONS = {
  back: <path d="M15 18l-6-6 6-6" />,
  chevron: <path d="M9 18l6-6-6-6" />,
  search: (<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>),
  camera: (<><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H7l1.5-2h7L17 6h1.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" /><circle cx="12" cy="13" r="3.5" /></>),
  image: (<><rect x="3" y="3" width="18" height="18" rx="2.5" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></>),
  lock: (<><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7.5a4 4 0 0 1 8 0V11" /></>),
  unlock: (<><rect x="4.5" y="11" width="15" height="10" rx="2" /><path d="M8 11V7.5a4 4 0 0 1 7.6-1.7" /></>),
  link: (<><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></>),
  settings: (<><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></>),
  plus: <path d="M12 5v14M5 12h14" />,
  pencil: (<><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>),
  check: <path d="M20 6L9 17l-5-5" />,
  x: <path d="M18 6L6 18M6 6l12 12" />,
  file: (<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></>),
  trash: (<><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></>),
}

export function Icon({ name, className = 'h-[18px] w-[18px]' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
}

export function Layout({ children, back, title, right }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-neutral-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-1 px-4">
          {back && (
            <Link to={back} className="-ml-2 rounded-lg p-2 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900" aria-label="ย้อนกลับ">
              <Icon name="back" className="h-5 w-5" />
            </Link>
          )}
          <h1 className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight text-neutral-900">{title || 'ห้องการบ้าน'}</h1>
          {right}
        </div>
      </header>
      {DEMO && (
        <div className="border-b border-amber-100 bg-amber-50/70 px-4 py-1.5 text-center text-sm text-amber-700">
          โหมดทดลอง — ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น
        </div>
      )}
      <main className="mx-auto max-w-2xl px-4 py-6 pb-28">{children}</main>
    </div>
  )
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700 disabled:bg-indigo-200 disabled:shadow-none',
    secondary: 'bg-white text-neutral-700 border border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 disabled:text-neutral-500',
    danger: 'bg-white text-red-600 border border-neutral-200 hover:border-red-200 hover:bg-red-50 disabled:text-red-300',
    ghost: 'text-neutral-700 hover:bg-neutral-100',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition active:scale-[.98] disabled:cursor-not-allowed ${styles[variant]} ${className}`}
      {...props}
    />
  )
}

export function Card({ className = '', ...props }) {
  return <div className={`rounded-2xl border border-neutral-200/80 bg-white p-4 ${className}`} {...props} />
}

export function Section({ title, action, children, className = '' }) {
  return (
    <section className={className}>
      {(title || action) && (
        <div className="mb-2 flex items-center justify-between px-1">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-indigo-600">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Spinner({ label = 'กำลังโหลด' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-sm text-neutral-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-500" />
      {label}
    </div>
  )
}

export function Empty({ children }) {
  return <div className="rounded-2xl border border-dashed border-neutral-200 px-4 py-12 text-center text-sm text-neutral-500">{children}</div>
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null
  return (
    <div className="my-3 rounded-xl border border-red-100 bg-red-50/60 px-3 py-2.5 text-sm text-red-600">
      {String(error.message || error)}
      {onRetry && (
        <button onClick={onRetry} className="ml-2 font-medium underline underline-offset-2">
          ลองใหม่
        </button>
      )}
    </div>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-neutral-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-neutral-500">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-base text-neutral-900 placeholder:text-neutral-500 transition focus:border-indigo-400 focus:outline-none focus:ring-4 focus:ring-indigo-100'

export function Progress({ value, total }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100">
        <div className={`h-full rounded-full transition-all ${pct === 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-indigo-500 to-violet-500'}`} style={{ width: pct + '%' }} />
      </div>
      <span className="text-sm tabular-nums text-neutral-600">
        {value}/{total}
      </span>
    </div>
  )
}

export function Badge({ tone = 'slate', children }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600',
    red: 'bg-rose-100 text-rose-700',
    amber: 'bg-amber-100 text-amber-800',
    green: 'bg-emerald-100 text-emerald-700',
    indigo: 'bg-indigo-50 text-indigo-700',
  }
  return <span className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-sm font-medium ${tones[tone]}`}>{children}</span>
}

export function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-900/20 p-3 backdrop-blur-[2px] sm:items-center" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-5 shadow-xl shadow-neutral-900/5" onClick={(e) => e.stopPropagation()}>
        {title && <h2 className="mb-3 text-base font-semibold text-neutral-900">{title}</h2>}
        {children}
      </div>
    </div>
  )
}

/** สิทธิ์แก้ไขห้อง: คนทั่วไปดูได้อย่างเดียว ต้องใส่รหัสผ่านห้องถึงจะแก้ไขได้ */
export function useRoomAuth(roomId) {
  const [password, setPw] = useState(() => (roomId ? getRoomPassword(roomId) : ''))
  useEffect(() => setPw(roomId ? getRoomPassword(roomId) : ''), [roomId])
  return {
    password,
    canEdit: !!password,
    async unlock(pw) {
      await call('verifyRoom', { roomId, password: pw })
      setRoomPassword(roomId, pw)
      setPw(pw)
    },
    lock() {
      setRoomPassword(roomId, '')
      setPw('')
    },
  }
}

export function EditToggle({ auth }) {
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)

  if (auth.canEdit)
    return (
      <button onClick={auth.lock} className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-indigo-700" title="กดเพื่อออกจากโหมดแก้ไข">
        <Icon name="unlock" className="h-3.5 w-3.5" /> แก้ไขได้
      </button>
    )

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    try {
      await auth.unlock(pw)
      setOpen(false)
      setPw('')
    } catch (e) {
      setErr(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50">
        <Icon name="lock" className="h-3.5 w-3.5" /> ดูอย่างเดียว
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="เข้าสู่โหมดแก้ไข">
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm text-neutral-600">ใส่รหัสผ่านของห้องนี้ (ครูที่สร้างห้องเป็นผู้ตั้ง) เพื่อเพิ่มงานและติกการส่งงาน</p>
          <input autoFocus type="password" className={inputCls} placeholder="รหัสผ่านห้อง" value={pw} onChange={(e) => setPw(e.target.value)} />
          <ErrorBox error={err} />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setOpen(false)}>
              ยกเลิก
            </Button>
            <Button className="flex-1" disabled={!pw || busy}>
              {busy ? 'กำลังตรวจสอบ...' : 'ยืนยัน'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}

/** โหลดข้อมูลจาก API แบบง่าย */
export function useApi(action, params, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const load = async (silent) => {
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await call(action, params)
      setState({ data, error: null, loading: false })
    } catch (error) {
      setState((s) => ({ ...s, error, loading: false }))
    }
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return { ...state, reload: load, setData: (fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })) }
}

export function Tabs({ value, onChange, items, className = 'mb-4' }) {
  return (
    <div className={`flex gap-1 rounded-xl bg-indigo-100/50 p-1 ${className}`}>
      {items.map(([k, l]) => (
        <button
          key={k}
          onClick={() => onChange(k)}
          className={`flex-1 rounded-lg py-1.5 text-sm transition ${value === k ? 'bg-white font-medium text-indigo-700 shadow-sm shadow-indigo-900/5' : 'text-neutral-600 hover:text-neutral-700'}`}
        >
          {l}
        </button>
      ))}
    </div>
  )
}

// สีประจำวิชา: เลือกจากชื่อวิชา ให้แต่ละวิชาสีไม่ซ้ำกัน
const TINTS = [
  { soft: 'bg-sky-100 text-sky-700', solid: 'bg-sky-500', hero: 'from-sky-100 to-sky-50', text: 'text-sky-700' },
  { soft: 'bg-violet-100 text-violet-700', solid: 'bg-violet-500', hero: 'from-violet-100 to-violet-50', text: 'text-violet-700' },
  { soft: 'bg-emerald-100 text-emerald-700', solid: 'bg-emerald-500', hero: 'from-emerald-100 to-emerald-50', text: 'text-emerald-700' },
  { soft: 'bg-amber-100 text-amber-700', solid: 'bg-amber-500', hero: 'from-amber-100 to-amber-50', text: 'text-amber-700' },
  { soft: 'bg-rose-100 text-rose-700', solid: 'bg-rose-500', hero: 'from-rose-100 to-rose-50', text: 'text-rose-700' },
  { soft: 'bg-teal-100 text-teal-700', solid: 'bg-teal-500', hero: 'from-teal-100 to-teal-50', text: 'text-teal-700' },
  { soft: 'bg-orange-100 text-orange-700', solid: 'bg-orange-500', hero: 'from-orange-100 to-orange-50', text: 'text-orange-700' },
  { soft: 'bg-indigo-100 text-indigo-700', solid: 'bg-indigo-500', hero: 'from-indigo-100 to-indigo-50', text: 'text-indigo-700' },
]

export function tint(name = '') {
  let h = 0
  for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0
  return TINTS[h % TINTS.length]
}

/** ป้ายวงกลมสีประจำวิชา ใช้ตัวอักษรแรกของวิชา */
export function SubjectMark({ name, size = 'h-11 w-11 text-base' }) {
  const t = tint(name)
  const ch = String(name || '?').replace(/^[^ก-ฮA-Za-z0-9]+/, '').slice(0, 1)
  return <span className={`flex shrink-0 items-center justify-center rounded-xl font-semibold ${size} ${t.soft}`}>{ch}</span>
}

/**
 * หน้าต่างถามรหัสผ่านก่อนทำสิ่งสำคัญ (เช่น ลบ) — ถามทุกครั้ง
 * onConfirm(password) ถ้า throw จะแสดงข้อความผิดพลาดในหน้าต่าง
 */
export function ConfirmPassword({ open, onClose, title, message, confirmLabel = 'ยืนยัน', danger = false, onConfirm }) {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (open) {
      setPw('')
      setErr(null)
      setBusy(false)
    }
  }, [open])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    try {
      await onConfirm(pw)
      onClose()
    } catch (e) {
      setErr(e)
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={title}>
      <form onSubmit={submit} className="space-y-3">
        {message && <p className="text-sm text-neutral-700">{message}</p>}
        <input autoFocus type="password" className={inputCls} placeholder="รหัสผ่านห้อง หรือรหัสแอดมิน" value={pw} onChange={(e) => setPw(e.target.value)} />
        <ErrorBox error={err} />
        <div className="flex gap-2">
          <Button type="button" variant="secondary" className="flex-1" disabled={busy} onClick={onClose}>
            ยกเลิก
          </Button>
          <Button className={`flex-1 ${danger ? '!bg-rose-600 hover:!bg-rose-700 !shadow-rose-600/20' : ''}`} disabled={!pw || busy}>
            {busy ? 'กำลังดำเนินการ...' : confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
