import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Button, Card, ConfirmPassword, EditToggle, Empty, ErrorBox, Icon, Layout, Progress, Spinner, SubjectMark, Tabs, tint, useApi, useRoomAuth } from '../components/ui'
import { call, imageUrl } from '../lib/api'
import { dueStatus, thaiDate } from '../lib/format'

export default function Room() {
  const { roomId } = useParams()
  const auth = useRoomAuth(roomId)
  const { data: room, loading, error, reload } = useApi('getRoom', { roomId }, [roomId])
  const [tab, setTab] = useState('work')
  const [copied, setCopied] = useState(false)
  const nav = useNavigate()
  // { type: 'delete' | 'edit', a: assignment }
  const [ask, setAsk] = useState(null)

  const editWork = (a) => {
    if (auth.canEdit) nav(`/a/${a.assignmentId}/edit`)
    else setAsk({ type: 'edit', a })
  }

  const confirmAsk = async (pw) => {
    const { type, a } = ask
    if (type === 'edit') {
      await auth.unlock(pw)
      nav(`/a/${a.assignmentId}/edit`)
    } else {
      await call('deleteAssignment', { roomId, password: pw, assignmentId: a.assignmentId })
      await reload(true)
    }
  }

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
          <div className={`-mx-4 -mt-6 mb-6 bg-gradient-to-b px-4 pb-5 pt-6 ${tint(room.subject).hero}`}>
            <div className="flex items-center gap-3">
              <SubjectMark name={room.subject} size="h-12 w-12 text-lg" />
              <h2 className="text-2xl font-bold tracking-tight text-neutral-900">{room.subject}</h2>
            </div>
            <p className="mt-2 text-sm text-neutral-700">
              {[room.classroom, room.teacher && `ครู${room.teacher.replace(/^ครู/, '')}`].filter(Boolean).join(' · ')}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="secondary" className="py-2" onClick={share}>
                <Icon name={copied ? 'check' : 'link'} className="h-4 w-4" />
                {copied ? 'คัดลอกลิงก์แล้ว' : 'แชร์ลิงก์'}
              </Button>
              {auth.canEdit && (
                <Link to={`/room/${roomId}/edit`}>
                  <Button variant="secondary" className="py-2">
                    <Icon name="settings" className="h-4 w-4" /> แก้ไขห้อง
                  </Button>
                </Link>
              )}
            </div>
          </div>

          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              ['work', `งาน ${room.assignments.length}`],
              ['students', `นักเรียน ${room.students.length}`],
            ]}
          />

          {tab === 'work' ? (
            room.assignments.length === 0 ? (
              <Empty>
                ยังไม่มีงานในห้องนี้
                {!auth.canEdit && <span className="mt-1 block text-sm">ครูกด “ดูอย่างเดียว” แล้วใส่รหัสผ่านเพื่อเพิ่มงาน</span>}
              </Empty>
            ) : (
              <Card className="divide-y divide-neutral-100 p-0">
                {room.assignments.map((a) => {
                  const due = dueStatus(a.dueDate)
                  const done = a.submittedCount === room.students.length && room.students.length > 0
                  return (
                    <div key={a.assignmentId} className="flex items-stretch first:rounded-t-2xl last:rounded-b-2xl hover:bg-indigo-50/40">
                    <Link to={`/a/${a.assignmentId}`} className="flex min-w-0 flex-1 gap-3 py-3.5 pl-4 pr-2">
                      {a.images[0] ? (
                        <img src={imageUrl(a.images[0], 300)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl bg-neutral-100 object-cover" />
                      ) : (
                        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${tint(room.subject).soft}`}>
                          <Icon name="file" className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-base font-semibold text-neutral-900">{a.title}</p>
                          {done ? <Badge tone="green">ครบ</Badge> : due && <Badge tone={due.tone}>{due.label}</Badge>}
                        </div>
                        <p className="mb-2 text-sm text-neutral-600">
                          {a.dueDate ? `ส่ง ${thaiDate(a.dueDate)}` : `สั่ง ${thaiDate(a.createdAt)}`}
                          {a.images.length > 1 && ` · ${a.images.length} รูป`}
                        </p>
                        <Progress value={a.submittedCount} total={room.students.length} />
                      </div>
                    </Link>
                    <div className="flex shrink-0 flex-col justify-center gap-1 border-l border-neutral-100 px-2">
                      <button onClick={() => editWork(a)} title="แก้ไข / อัปเดตงาน" aria-label={`แก้ไข ${a.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-indigo-100 hover:text-indigo-700">
                        <Icon name="pencil" className="h-[18px] w-[18px]" />
                      </button>
                      <button onClick={() => setAsk({ type: 'delete', a })} title="ลบงาน" aria-label={`ลบ ${a.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-rose-100 hover:text-rose-600">
                        <Icon name="trash" className="h-[18px] w-[18px]" />
                      </button>
                    </div>
                    </div>
                  )
                })}
              </Card>
            )
          ) : (
            <Card className="divide-y divide-neutral-100 p-0">
              {room.students.map((s) => (
                <Link key={s.id} to={`/s/${encodeURIComponent(s.id)}`} className="flex items-center gap-3 px-4 py-3 text-sm first:rounded-t-2xl last:rounded-b-2xl hover:bg-neutral-50">
                  <span className="w-6 text-right tabular-nums text-neutral-500">{s.no}</span>
                  <span className="flex-1 text-neutral-800">{s.name}</span>
                  <span className="text-sm text-neutral-500">{s.classroom}</span>
                </Link>
              ))}
            </Card>
          )}

          {auth.canEdit && (
            <Link
              to={`/room/${roomId}/new`}
              className="fixed bottom-6 right-5 z-10 flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-medium text-white shadow-lg shadow-indigo-600/30 hover:from-indigo-700 hover:to-violet-700 sm:right-[max(1.25rem,calc(50%-20rem))]"
            >
              <Icon name="camera" className="h-4 w-4" /> เพิ่มงาน
            </Link>
          )}
        </>
      ) : null}

      <ConfirmPassword
        open={!!ask}
        onClose={() => setAsk(null)}
        danger={ask?.type === 'delete'}
        title={ask?.type === 'delete' ? 'ลบงานนี้?' : 'ใส่รหัสเพื่อแก้ไขงาน'}
        message={ask?.type === 'delete' ? `“${ask.a.title}” พร้อมรูปและข้อมูลการส่งจะถูกลบ และกู้คืนไม่ได้` : `แก้ไขหรืออัปเดต “${ask?.a.title}”`}
        confirmLabel={ask?.type === 'delete' ? 'ลบงาน' : 'ไปแก้ไข'}
        onConfirm={confirmAsk}
      />
    </Layout>
  )
}
