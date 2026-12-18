import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, Button, Card, EditToggle, ErrorBox, Layout, Progress, Spinner, useApi, useRoomAuth } from '../components/ui'
import { imageUrl } from '../lib/api'
import { dueStatus, thaiDate } from '../lib/format'

export default function Room() {
  const { roomId } = useParams()
  const auth = useRoomAuth(roomId)
  const { data: room, loading, error, reload } = useApi('getRoom', { roomId }, [roomId])
  const [tab, setTab] = useState('work')
  const [copied, setCopied] = useState(false)

  const share = async () => {
    const url = location.href
    try {
      if (navigator.share) await navigator.share({ title: room.subject, url })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch { /* ผู้ใช้ยกเลิก */ }
  }

  return (
    <Layout back="/" title={room?.subject || 'ห้องเรียน'} right={<EditToggle auth={auth} />}>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !room ? (
        <Spinner />
      ) : room ? (
        <>
          <Card className="mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-800">{room.subject}</h2>
              {room.classroom && <Badge tone="indigo">{room.classroom}</Badge>}
            </div>
            {room.teacher && <p className="text-sm text-slate-500">👤 {room.teacher}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={share}>{copied ? '✓ คัดลอกลิงก์แล้ว' : '🔗 แชร์ลิงก์ให้ผู้ปกครอง/นักเรียน'}</Button>
              {auth.canEdit && (
                <Link to={`/room/${roomId}/edit`}>
                  <Button variant="secondary">⚙️ แก้ไขห้อง / รายชื่อ</Button>
                </Link>
              )}
            </div>
          </Card>

          <div className="mb-3 flex gap-1 rounded-xl bg-slate-200/70 p-1">
            {[['work', `📝 งาน (${room.assignments.length})`], ['students', `👩‍🎓 นักเรียน (${room.students.length})`]].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`flex-1 rounded-lg py-2 text-sm font-medium ${tab === k ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}`}>
                {l}
              </button>
            ))}
          </div>

          {tab === 'work' ? (
            <div className="space-y-3">
              {room.assignments.length === 0 && (
                <Card className="py-10 text-center text-slate-500">
                  <div className="mb-2 text-4xl">📭</div>
                  ยังไม่มีงานในห้องนี้
                  {!auth.canEdit && <p className="mt-1 text-xs">ครูต้องกด 🔒 แล้วใส่รหัสผ่านเพื่อเพิ่มงาน</p>}
                </Card>
              )}
              {room.assignments.map((a) => {
                const due = dueStatus(a.dueDate)
                const done = a.submittedCount === room.students.length && room.students.length > 0
                return (
                  <Link key={a.assignmentId} to={`/a/${a.assignmentId}`} className="block">
                    <Card className="flex gap-3 transition hover:shadow-md hover:ring-indigo-300">
                      {a.images[0] ? (
                        <img src={imageUrl(a.images[0], 300)} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover" />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-3xl">📝</div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate font-semibold text-slate-800">{a.title}</h3>
                          {done ? <Badge tone="green">ครบแล้ว</Badge> : due && <Badge tone={due.tone}>{due.label}</Badge>}
                        </div>
                        <p className="mb-2 text-xs text-slate-500">
                          {a.dueDate ? `กำหนดส่ง ${thaiDate(a.dueDate)}` : `สั่งเมื่อ ${thaiDate(a.createdAt)}`}
                          {a.images.length > 1 && ` · ${a.images.length} รูป`}
                        </p>
                        <Progress value={a.submittedCount} total={room.students.length} />
                      </div>
                    </Card>
                  </Link>
                )
              })}
            </div>
          ) : (
            <Card className="p-0">
              <ul className="divide-y divide-slate-100">
                {room.students.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="w-8 text-sm tabular-nums text-slate-500">{s.no}</span>
                    <span className="flex-1">{s.name}</span>
                    <span className="text-xs text-slate-400">{s.classroom}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {auth.canEdit && (
            <Link to={`/room/${roomId}/new`}
              className="fixed bottom-5 right-5 z-10 flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3.5 font-semibold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-700 sm:right-[max(1.25rem,calc(50%-23rem))]">
              📷 เพิ่มงาน
            </Link>
          )}
        </>
      ) : null}
    </Layout>
  )
}
