import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import GoogleSignIn, { googleSignOut } from '../components/GoogleSignIn'
import { Button, Card, Empty, ErrorBox, Icon, Layout, Section, Spinner, SubjectMark, inputCls } from '../components/ui'
import { call, getIdToken, getTeacherCode, setIdToken, setTeacherCode } from '../lib/api'

const AUTH_ERR = /รหัสครู|เข้าสู่ระบบ|สิทธิ์|แอดมิน/

export default function Home() {
  const nav = useNavigate()
  const [code, setCode] = useState(getTeacherCode)
  const [config, setConfig] = useState(null)
  const [me, setMe] = useState(null) // { email, name, admin } หรือ { admin } เมื่อใช้รหัส
  const [useCode, setUseCode] = useState(false)
  const [state, setState] = useState({ rooms: null, error: null, loading: true, locked: false })
  const { rooms, error, loading } = state

  const load = async (c = code) => {
    setState((x) => ({ ...x, loading: true, error: null }))
    try {
      const rooms = await call('listRooms', { code: c })
      setTeacherCode(c)
      setState({ rooms, error: null, loading: false, locked: false })
      if (getIdToken()) call('whoami').then(setMe, () => {})
      else if (c) call('verifyTeacher', { code: c }).then(setMe, () => {})
    } catch (e) {
      const bad = AUTH_ERR.test(e.message)
      if (bad) setTeacherCode('')
      // หมดอายุ/ไม่ถูกต้อง → ล้าง token ให้ล็อกอินใหม่ (แต่คงข้อความ "ยังไม่ได้รับสิทธิ์" ไว้ให้เห็น)
      if (bad && !/สิทธิ์ครู/.test(e.message)) setIdToken('')
      const quiet = bad && !c && !getIdToken() && !/สิทธิ์ครู/.test(e.message)
      setState({ rooms: null, error: quiet ? null : e, loading: false, locked: bad })
    }
  }
  const reload = () => load()
  useEffect(() => {
    call('config').then(setConfig, () => setConfig({}))
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const signIn = (token) => {
    setIdToken(token)
    setUseCode(false)
    load('')
  }
  const signOut = () => {
    setIdToken('')
    setTeacherCode('')
    googleSignOut()
    nav('/')
  }

  const [q, setQ] = useState('')
  const [showOthers, setShowOthers] = useState(false)
  const shown = (rooms || []).filter(
    (r) => !q || [r.subject, r.teacher, r.classroom].some((v) => String(v || '').toLowerCase().includes(q.toLowerCase())),
  )
  // ล็อกอินด้วย Google → แยก "วิชาของฉัน" กับ "ห้องของครูท่านอื่น"; ใช้รหัส → แสดงทั้งหมด
  const signedIn = !!me?.email
  const mine = signedIn ? shown.filter((r) => r.mine) : shown
  const others = signedIn ? shown.filter((r) => !r.mine) : []

  if (state.locked) {
    const google = config?.googleClientId && !useCode
    return (
      <Layout back="/" title="สำหรับครู">
        <div className="mx-auto mt-6 max-w-sm">
          <Card className="space-y-4 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
              <Icon name="lock" className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-neutral-900">สำหรับครูเท่านั้น</h2>
              <p className="mt-1 text-sm text-neutral-600">
                {google ? 'เข้าสู่ระบบด้วยบัญชี Google ที่แอดมินเพิ่มไว้' : config?.googleClientId ? 'ใส่รหัสแอดมิน' : 'ใส่รหัสครูเพื่อดูห้องเรียนทั้งหมด'}
              </p>
            </div>
            {!config ? (
              <Spinner />
            ) : google ? (
              <GoogleSignIn clientId={config.googleClientId} onToken={signIn} />
            ) : (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  load(code.trim())
                }}
              >
                <input autoFocus type="password" className={inputCls} placeholder={config.googleClientId ? 'รหัสแอดมิน' : 'รหัสครู'} value={code} onChange={(e) => setCode(e.target.value)} />
                <Button className="w-full py-3" disabled={!code.trim() || loading}>
                  {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่หน้าครู'}
                </Button>
              </form>
            )}
            <ErrorBox error={error} />
            {loading && google && <p className="text-sm text-neutral-500">กำลังตรวจสอบสิทธิ์...</p>}
            {config?.googleClientId && (
              <button type="button" onClick={() => setUseCode((v) => !v)} className="text-sm text-neutral-500 hover:text-indigo-600 hover:underline">
                {useCode ? 'กลับไปเข้าสู่ระบบด้วย Google' : 'ใช้รหัสแอดมินแทน'}
              </button>
            )}
          </Card>
        </div>
      </Layout>
    )
  }

  return (
    <Layout
      back="/"
      title="สำหรับครู"
      right={
        <Link to="/new" className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100">
          <Icon name="plus" className="h-4 w-4" /> สร้างห้อง
        </Link>
      }
    >
      {me && (
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm shadow-sm shadow-indigo-900/5">
          <span className="min-w-0 flex-1 truncate text-neutral-700">
            {me.email ? (
              <>
                เข้าสู่ระบบเป็น <span className="font-semibold text-neutral-900">{me.name || me.email}</span>
                {me.name && <span className="text-neutral-500"> · {me.email}</span>}
              </>
            ) : (
              'เข้าสู่ระบบด้วยรหัส'
            )}
            {me.admin && <span className="ml-1.5 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">แอดมิน</span>}
          </span>
          {me.admin && (
            <Link to="/teachers" className="rounded-lg bg-indigo-50 px-2.5 py-1.5 font-medium text-indigo-700 hover:bg-indigo-100">
              จัดการครู
            </Link>
          )}
          <button onClick={signOut} className="rounded-lg px-2.5 py-1.5 font-medium text-neutral-600 hover:bg-neutral-100">
            ออกจากระบบ
          </button>
        </div>
      )}

      <Section
        title={signedIn ? 'วิชาของฉัน' : 'ห้องเรียน'}
        action={
          <Link to="/students" className="text-sm font-medium text-indigo-600 hover:underline">
            รายชื่อนักเรียน
          </Link>
        }
      >
        {(rooms?.length || 0) > 4 && (
          <input className={inputCls + ' mb-3'} placeholder="ค้นหาวิชา ครู หรือห้อง" value={q} onChange={(e) => setQ(e.target.value)} />
        )}
        <ErrorBox error={error} onRetry={reload} />
        {loading && !rooms ? (
          <Spinner />
        ) : mine.length === 0 ? (
          <Empty>
            {q
              ? 'ไม่พบวิชาที่ค้นหา'
              : signedIn
                ? 'ยังไม่มีวิชาที่คุณสร้าง — กด “สร้างห้อง” เพื่อเริ่มต้น'
                : 'ยังไม่มีห้อง — กด “สร้างห้อง” เพื่อเริ่มต้น'}
          </Empty>
        ) : (
          <RoomList rooms={mine} />
        )}
      </Section>

      {signedIn && others.length > 0 && (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => setShowOthers((v) => !v)}
            className="flex w-full items-center gap-2 rounded-xl px-1 py-2 text-left text-base font-semibold text-neutral-700 hover:text-indigo-700"
          >
            <Icon name="chevron" className={'h-4 w-4 transition-transform ' + (showOthers || q ? 'rotate-90' : '')} />
            ห้องของครูท่านอื่น
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-sm font-medium text-neutral-600">{others.length}</span>
          </button>
          {(showOthers || q) && <RoomList rooms={others} className="mt-2" />}
        </div>
      )}
    </Layout>
  )
}

function RoomList({ rooms, className = '' }) {
  return (
    <Card className={'divide-y divide-neutral-100 p-0 ' + className}>
      {rooms.map((r) => (
        <Link key={r.roomId} to={`/room/${r.roomId}`} className="group flex items-center gap-3 px-4 py-3.5 first:rounded-t-2xl last:rounded-b-2xl hover:bg-indigo-50/40">
          <SubjectMark name={r.subject} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-neutral-900">{r.subject}</p>
            <p className="truncate text-sm text-neutral-600">
              {[r.classroom, r.teacher && `ครู${r.teacher.replace(/^ครู/, '')}`, `${r.studentCount} คน`].filter(Boolean).join(' · ')}
            </p>
          </div>
          {r.assignmentCount > 0 && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-sm font-medium text-indigo-600">{r.assignmentCount} งาน</span>}
          <Icon name="chevron" className="h-4 w-4 text-neutral-400 group-hover:text-indigo-600" />
        </Link>
      ))}
    </Card>
  )
}
