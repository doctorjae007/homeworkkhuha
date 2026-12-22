import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Card, Empty, ErrorBox, Icon, Layout, Section, Spinner, inputCls, tint, useApi } from '../components/ui'
import { imageUrl } from '../lib/api'
import { dueStatus, thaiDate } from '../lib/format'

// ตัดคำนำหน้าและช่องว่างออก เพื่อให้พิมพ์ชื่อแบบไหนก็ค้นเจอ
const norm = (s) =>
  String(s || '')
    .replace(/^(ด\.ช\.|ด\.ญ\.|เด็กชาย|เด็กหญิง|นาย|นางสาว|นาง)/, '')
    .replace(/\s+/g, '')
    .toLowerCase()

/** หน้าค้นหา: พิมพ์ชื่อ (หรือรหัสนักเรียน) แล้วเลือกคน */
export function StudentSearch() {
  const nav = useNavigate()
  const { data: students, loading, error, reload } = useApi('listStudents', {})
  const [q, setQ] = useState('')
  // ห้องเรียนจัดกลุ่มตามระดับชั้น เช่น ม.1 → [ม.1/1, ม.1/2]
  const grades = useMemo(() => {
    const count = {}
    ;(students || []).forEach((s) => (count[s.classroom] = (count[s.classroom] || 0) + 1))
    const g = {}
    Object.keys(count)
      .sort((a, b) => a.localeCompare(b, 'th', { numeric: true }))
      .forEach((c) => (g[c.split('/')[0]] ||= []).push({ classroom: c, count: count[c] }))
    return Object.entries(g)
  }, [students])

  const results = useMemo(() => {
    const k = norm(q)
    if (!k || !students) return []
    return students.filter((s) => norm(s.name).includes(k) || String(s.code) === q.trim()).slice(0, 30)
  }, [q, students])

  return (
    <Layout
      title={
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
            <Icon name="file" className="h-4 w-4" />
          </span>
          ห้องการบ้าน
        </span>
      }
      right={
        <Link to="/teacher" className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100">
          <Icon name="lock" className="h-4 w-4" /> สำหรับครู
        </Link>
      }
    >
      <div className="mb-5">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">ดูงานที่ยังไม่ส่ง</h2>
        <p className="mt-1 text-sm text-neutral-600">เลือกห้องเรียน แล้วกดชื่อนักเรียน หรือพิมพ์ค้นหาชื่อ</p>
      </div>
      <div className="relative mb-4">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-indigo-600" />
        <input autoFocus className={inputCls + ' pl-10'} placeholder="เช่น สิริชัย หรือ 4022" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !students ? (
        <Spinner />
      ) : !q.trim() ? (
        <div className="space-y-5">
          {grades.map(([grade, rooms]) => (
            <Section key={grade} title={grade}>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {rooms.map((r) => (
                  <Link
                    key={r.classroom}
                    to={`/c/${encodeURIComponent(r.classroom)}`}
                    className={`rounded-2xl px-4 py-4 transition active:scale-[0.98] ${tint(grade).soft} hover:brightness-95`}
                  >
                    <p className="text-2xl font-bold tracking-tight">{r.classroom}</p>
                    <p className="mt-0.5 text-sm font-medium opacity-80">{r.count} คน</p>
                  </Link>
                ))}
              </div>
            </Section>
          ))}
        </div>
      ) : results.length === 0 ? (
        <Empty>ไม่พบชื่อนี้ ลองพิมพ์แค่บางส่วนของชื่อ</Empty>
      ) : (
        results.length > 0 && (
          <Card className="overflow-hidden p-0">
            <ul className="divide-y divide-neutral-100">
              {results.map((s) => (
                <li key={s.id}>
                  <button onClick={() => nav(`/s/${encodeURIComponent(s.id)}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-neutral-50">
                    <span className="flex-1 text-base text-neutral-900">{s.name}</span>
                    <span className="text-sm text-neutral-500">{s.classroom} · {s.no}</span>
                    <Icon name="chevron" className="h-4 w-4 text-neutral-400" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        )
      )}
      <div className="mt-16 text-center">
        <Link to="/teacher" className="text-sm text-neutral-400 hover:text-indigo-600 hover:underline">
          สำหรับครู
        </Link>
      </div>
    </Layout>
  )
}

/** รายชื่อนักเรียนในห้อง: กดชื่อเพื่อดูงานค้าง */
export function ClassroomStudents() {
  const { classroom } = useParams()
  const c = decodeURIComponent(classroom)
  const { data: students, loading, error, reload } = useApi('listStudents', { classroom: c }, [c])
  const list = (students || []).slice().sort((a, b) => (Number(a.no) || 999) - (Number(b.no) || 999))

  return (
    <Layout back="/" title={`ห้อง ${c}`}>
      <div className="mb-5">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">ห้อง {c}</h2>
        <p className="mt-1 text-sm text-neutral-600">กดชื่อนักเรียนเพื่อดูงานที่ยังไม่ส่ง</p>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !students ? (
        <Spinner />
      ) : list.length === 0 ? (
        <Empty>ยังไม่มีรายชื่อในห้องนี้</Empty>
      ) : (
        <Card className="overflow-hidden p-0">
          <ul className="divide-y divide-neutral-100">
            {list.map((s) => (
              <li key={s.id}>
                <Link to={`/s/${encodeURIComponent(s.id)}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-indigo-50/40 active:bg-indigo-50">
                  <span className="w-7 text-right text-sm tabular-nums text-neutral-500">{s.no}</span>
                  <span className="flex-1 text-base text-neutral-900">{s.name}</span>
                  <Icon name="chevron" className="h-4 w-4 text-neutral-400" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Layout>
  )
}

const dueKey = (a) => (a.dueDate ? a.dueDate : '9999-12-31')

/** งานทั้งหมดของนักเรียน 1 คน: ค้างก่อน แล้วค่อยงานที่ส่งแล้ว */
export function StudentWork() {
  const { studentId } = useParams()
  const id = decodeURIComponent(studentId)
  const { data, loading, error, reload } = useApi('studentWork', { studentId: id }, [id])
  const [showDone, setShowDone] = useState(false)

  if (loading && !data)
    return (
      <Layout back="/" title="งานของนักเรียน">
        <Spinner />
      </Layout>
    )
  if (!data)
    return (
      <Layout back="/" title="งานของนักเรียน">
        <ErrorBox error={error} onRetry={reload} />
      </Layout>
    )

  const { student, rooms, items } = data
  const pending = items.filter((a) => !a.submitted).sort((a, b) => dueKey(a).localeCompare(dueKey(b)))
  const done = items.filter((a) => a.submitted).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  const overdue = pending.filter((a) => dueStatus(a.dueDate)?.tone === 'red').length

  // จัดกลุ่มตามวิชา: วิชาที่เลยกำหนดมากสุด → ค้างมากสุด → ชื่อวิชา (ก-ฮ) ; วิชาที่ส่งครบอยู่ท้าย
  const isLate = (a) => dueStatus(a.dueDate)?.tone === 'red'
  const groups = rooms
    .map((room) => {
      const mine = items.filter((a) => a.room.roomId === room.roomId)
      const p = pending.filter((a) => a.room.roomId === room.roomId)
      return { room, total: mine.length, pending: p, late: p.filter(isLate).length }
    })
    .sort((x, y) => y.late - x.late || y.pending.length - x.pending.length || x.room.subject.localeCompare(y.room.subject, 'th'))

  return (
    <Layout back={`/c/${encodeURIComponent(student.classroom)}`} title={student.name}>
      <div className="mb-5">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">{student.name}</h2>
        <p className="mt-1 text-sm text-neutral-600">
          {[student.classroom, `เลขที่ ${student.no}`, student.code && `รหัส ${student.code}`, `${rooms.length} วิชา`].filter(Boolean).join(' · ')}
        </p>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-2">
        {[
          ['ยังไม่ส่ง', pending.length, 'bg-amber-100/70 text-amber-800'],
          ['เลยกำหนด', overdue, 'bg-rose-100/70 text-rose-700'],
          ['ส่งแล้ว', done.length, 'bg-emerald-100/70 text-emerald-700'],
        ].map(([l, n, c]) => (
          <div key={l} className={`rounded-2xl px-3.5 py-3 ${c}`}>
            <p className="text-sm font-medium">{l}</p>
            <p className="text-2xl font-bold tabular-nums">{n}</p>
          </div>
        ))}
      </div>

      <Section title="งานค้างแยกตามรายวิชา" className="mb-6">
        {items.length === 0 ? (
          <Empty>ยังไม่มีงานที่สั่ง</Empty>
        ) : (
          <>
            <p className="mb-2 px-1 text-sm text-neutral-600">เรียงวิชาที่มีงานเลยกำหนดมากที่สุดขึ้นก่อน งานในแต่ละวิชาเรียงตามวันส่ง</p>
            <Card className="overflow-hidden p-0">
              <table className="w-full table-fixed border-collapse text-left">
                <thead>
                  <tr className="bg-neutral-50 text-sm text-neutral-600">
                    <th className="px-3 py-2.5 font-semibold">ชิ้นงาน</th>
                    <th className="w-[4.9rem] px-1.5 py-2.5 font-semibold">กำหนดส่ง</th>
                    <th className="w-[5.9rem] px-2 py-2.5 text-right font-semibold">สถานะ</th>
                  </tr>
                </thead>
                {groups.map((g) => (
                  <tbody key={g.room.roomId} className="border-t border-neutral-200">
                    <tr className={tint(g.room.subject).soft}>
                      <th colSpan={3} className="px-3 py-2 text-left">
                        <div className="flex items-center justify-between gap-2">
                          <span className="min-w-0 truncate text-base font-bold">
                            {g.room.subject}
                            {g.room.teacher && <span className="ml-1.5 text-sm font-medium opacity-75">ครู{g.room.teacher.replace(/^ครู/, '')}</span>}
                          </span>
                          <span className="shrink-0 text-sm font-semibold">
                            {g.pending.length ? `ค้าง ${g.pending.length}` : 'ส่งครบ ✓'}
                            <span className="font-normal opacity-75"> / {g.total}</span>
                          </span>
                        </div>
                      </th>
                    </tr>
                    {g.pending.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-3 py-2.5 text-sm text-emerald-700">ไม่มีงานค้างในวิชานี้</td>
                      </tr>
                    ) : (
                      g.pending.map((a) => {
                        const due = dueStatus(a.dueDate)
                        return (
                          <tr key={a.assignmentId} className="border-t border-neutral-100 align-top hover:bg-neutral-50">
                            <td className="px-3 py-2.5">
                              <Link to={`/a/${a.assignmentId}`} className="block break-words text-[0.95rem] font-medium leading-snug text-neutral-900 underline-offset-2 hover:underline">
                                {a.title}
                              </Link>
                            </td>
                            <td className="px-1.5 py-2.5 text-sm tabular-nums text-neutral-700">{a.dueDate ? thaiDate(a.dueDate) : '—'}</td>
                            <td className="whitespace-nowrap px-2 py-2.5 text-right">{due ? <Badge tone={due.tone}>{due.label}</Badge> : <Badge>ยังไม่ส่ง</Badge>}</td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                ))}
              </table>
            </Card>
          </>
        )}
      </Section>

      {done.length > 0 && (
        <>
          <button onClick={() => setShowDone((v) => !v)} className="mb-2 flex items-center gap-1 px-1 text-sm font-medium uppercase tracking-wider text-neutral-500 hover:text-neutral-700">
            <Icon name="chevron" className={`h-3.5 w-3.5 transition ${showDone ? 'rotate-90' : ''}`} /> ส่งแล้ว {done.length}
          </button>
          {showDone && (
            <Card className="divide-y divide-neutral-100 p-0">
              {done.map((a) => (
                <WorkRow key={a.assignmentId} a={a} />
              ))}
            </Card>
          )}
        </>
      )}
    </Layout>
  )
}

function WorkRow({ a }) {
  const due = dueStatus(a.dueDate)
  return (
    <Link to={`/a/${a.assignmentId}`} className={`flex items-center gap-3 px-4 py-3 first:rounded-t-2xl last:rounded-b-2xl hover:bg-neutral-50 ${a.submitted ? 'opacity-60' : ''}`}>
      {a.images[0] ? (
        <img src={imageUrl(a.images[0], 200)} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg bg-neutral-100 object-cover" />
      ) : (
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${tint(a.room.subject).soft}`}>
          <Icon name="file" className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold text-neutral-900">{a.title}</p>
        <p className="text-sm leading-snug text-neutral-600">
          <span className={`font-medium ${tint(a.room.subject).text}`}>{a.room.subject}</span> · {a.dueDate ? `ส่ง ${thaiDate(a.dueDate)}` : `สั่ง ${thaiDate(a.createdAt)}`}
        </p>
      </div>
      {a.submitted ? <Badge tone="green">ส่งแล้ว</Badge> : due ? <Badge tone={due.tone}>{due.label}</Badge> : <Badge>ยังไม่ส่ง</Badge>}
    </Link>
  )
}
