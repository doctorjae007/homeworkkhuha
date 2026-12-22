import { useEffect, useRef, useState } from 'react'
import { Button, inputCls } from './ui'

let gsiPromise
const loadGsi = () =>
  (gsiPromise ||= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google)
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => resolve(window.google)
    s.onerror = () => {
      gsiPromise = null
      reject(new Error('โหลดปุ่มเข้าสู่ระบบ Google ไม่สำเร็จ'))
    }
    document.head.appendChild(s)
  }))

/** ปุ่ม "ลงชื่อเข้าใช้ด้วย Google" — onToken(idToken) เมื่อเข้าสู่ระบบสำเร็จ */
export default function GoogleSignIn({ clientId, onToken }) {
  const ref = useRef(null)
  const [err, setErr] = useState(null)
  const [email, setEmail] = useState('')

  useEffect(() => {
    if (clientId === 'demo') return
    let alive = true
    loadGsi()
      .then((google) => {
        if (!alive || !ref.current) return
        google.accounts.id.initialize({ client_id: clientId, callback: (r) => onToken(r.credential), auto_select: false })
        google.accounts.id.renderButton(ref.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'th', width: 280 })
      })
      .catch((e) => alive && setErr(e.message))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId])

  // โหมดทดลอง: พิมพ์อีเมลแทนการล็อกอินจริง
  if (clientId === 'demo')
    return (
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault()
          onToken('demo:' + email.trim())
        }}
      >
        <input className={inputCls} type="email" placeholder="อีเมล (จำลอง)" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Button className="w-full" disabled={!email.trim()}>
          เข้าสู่ระบบด้วย Google (จำลอง)
        </Button>
      </form>
    )

  return (
    <div>
      <div ref={ref} className="flex min-h-[44px] justify-center" />
      {err && <p className="mt-2 text-sm text-rose-600">{err}</p>}
    </div>
  )
}

export function googleSignOut() {
  try {
    window.google?.accounts?.id?.disableAutoSelect()
  } catch {
    /* ข้าม */
  }
}
