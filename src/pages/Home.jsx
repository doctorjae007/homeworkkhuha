import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, Empty, ErrorBox, Icon, Layout, Section, Spinner, SubjectMark, inputCls } from '../components/ui'
import { call, getTeacherCode, setTeacherCode } from '../lib/api'

export default function Home() {
  const [code, setCode] = useState(getTeacherCode)
  const [state, setState] = useState({ rooms: null, error: null, loading: true, locked: false })
  const { rooms, error, loading } = state

  const load = async (c = code) => {
    setState((x) => ({ ...x, loading: true, error: null }))
    try {
      const rooms = await call('listRooms', { code: c })
      setTeacherCode(c)
      setState({ rooms, error: null, loading: false, locked: false })
    } catch (e) {
      const bad = /รหัสครู/.test(e.message)
      if (bad) setTeacherCode('')
      setState({ rooms: null, error: bad && !c ? null : e, loading: false, locked: bad })
    }
  }
  const reload = () => load()
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [q, setQ] = useState('')
  const shown = (rooms || []).filter(
    (r) => !q || [r.subject, r.teacher, r.classroom].some((v) => String(v || '').toLowerCase().includes(q.toLowerCase())),
  )

  if (state.locked)
    return (
      <Layout back="/" title="สำหรับครู">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            load(code.trim())
          }}
          className="mx-auto mt-6 max-w-sm"
        >
          <Card className="space-y-4 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
              <Icon name="lock" className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-neutral-900">สำหรับครูเท่านั้น</h2>
              <p className="mt-1 text-sm text-neutral-600">ใส่รหัสครูเพื่อดูห้องเรียนทั้งหมด</p>
            </div>
            <input autoFocus type="password" className={inputCls} placeholder="รหัสครู" value={code} onChange={(e) => setCode(e.target.value)} />
            <ErrorBox error={error} />
            <Button className="w-full py-3" disabled={!code.trim() || loading}>
              {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่หน้าครู'}
            </Button>
          </Card>
        </form>
      </Layout>
    )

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

      <Section
        title="ห้องเรียน"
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
        ) : shown.length === 0 ? (
          <Empty>{rooms?.length ? 'ไม่พบห้องที่ค้นหา' : 'ยังไม่มีห้อง — กด “สร้างห้อง” เพื่อเริ่มต้น'}</Empty>
        ) : (
          <Card className="divide-y divide-neutral-100 p-0">
            {shown.map((r) => (
              <Link key={r.roomId} to={`/room/${r.roomId}`} className="group flex items-center gap-3 px-4 py-3.5 first:rounded-t-2xl last:rounded-b-2xl hover:bg-indigo-50/40">
                <SubjectMark name={r.subject} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-neutral-900">{r.subject}</p>
                  <p className="truncate text-sm text-neutral-600">
                    {[r.classroom, r.teacher && `ครู${r.teacher.replace(/^ครู/, '')}`, `${r.studentCount} คน`].filter(Boolean).join(' · ')}
                  </p>
                </div>
                {r.assignmentCount > 0 && (
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-sm font-medium text-indigo-600">{r.assignmentCount} งาน</span>
                )}
                <Icon name="chevron" className="h-4 w-4 text-neutral-400 group-hover:text-indigo-600" />
              </Link>
            ))}
          </Card>
        )}
      </Section>
    </Layout>
  )
}
