import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { call, DEMO, getRoomPassword, setRoomPassword } from '../lib/api'

export function Layout({ children, back, title, right }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 bg-indigo-600 text-white shadow">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-3">
          {back ? (
            <Link to={back} className="-ml-1 rounded-full p-2 hover:bg-white/15" aria-label="ย้อนกลับ">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M15 18l-6-6 6-6" /></svg>
            </Link>
          ) : (
            <span className="text-2xl">📚</span>
          )}
          <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{title || 'ห้องการบ้าน'}</h1>
          {right}
        </div>
      </header>
      {DEMO && (
        <div className="bg-amber-100 px-3 py-1.5 text-center text-xs text-amber-800">
          โหมดทดลอง — ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น (ตั้งค่า VITE_API_URL เพื่อใช้ Google Sheet)
        </div>
      )}
      <main className="mx-auto max-w-3xl px-3 py-4 pb-24">{children}</main>
    </div>
  )
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-300',
    secondary: 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:text-slate-400',
    danger: 'bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:text-red-300',
    ghost: 'text-slate-600 hover:bg-slate-100',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition active:scale-[.98] disabled:cursor-not-allowed ${styles[variant]} ${className}`}
      {...props}
    />
  )
}

export function Card({ className = '', ...props }) {
  return <div className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`} {...props} />
}

export function Spinner({ label = 'กำลังโหลด...' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
      {label}
    </div>
  )
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null
  return (
    <div className="my-3 rounded-xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
      {String(error.message || error)}
      {onRetry && (
        <button onClick={onRetry} className="ml-2 font-medium underline">
          ลองใหม่
        </button>
      )}
    </div>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl border-0 bg-white px-3 py-2.5 text-base ring-1 ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none'

export function Progress({ value, total }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  const color = pct === 100 ? 'bg-emerald-500' : pct >= 50 ? 'bg-indigo-500' : 'bg-amber-500'
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color} transition-all`} style={{ width: pct + '%' }} />
      </div>
      <span className="w-16 text-right text-xs tabular-nums text-slate-600">
        {value}/{total}
      </span>
    </div>
  )
}

export function Badge({ tone = 'slate', children }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700',
    red: 'bg-red-100 text-red-700',
    amber: 'bg-amber-100 text-amber-800',
    green: 'bg-emerald-100 text-emerald-700',
    indigo: 'bg-indigo-100 text-indigo-700',
  }
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        {title && <h2 className="mb-3 text-lg font-semibold">{title}</h2>}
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
      <button onClick={auth.lock} className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/25">
        🔓 โหมดแก้ไข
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
      <button onClick={() => setOpen(true)} className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/25">
        🔒 ดูอย่างเดียว
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="เข้าสู่โหมดแก้ไข">
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm text-slate-600">ใส่รหัสผ่านของห้องนี้ (ครูที่สร้างห้องเป็นผู้ตั้ง) เพื่อเพิ่มงานและติกการส่งงาน</p>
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
