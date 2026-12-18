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

  const results = useMemo(() => {
    const k = norm(q)
    if (!k || !students) return []
    return students.filter((s) => norm(s.name).includes(k) || String(s.code) === q.trim()).slice(0, 30)
  }, [q, students])

  return (
    <Layout back="/" title="ค้นหางานค้าง">
      <div className="mb-5">
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">ดูงานที่ยังไม่ส่ง</h2>
        <p className="mt-1 text-sm text-neutral-500">พิมพ์ชื่อหรือรหัสนักเรียน แล้วเลือกชื่อ</p>
      </div>
      <div className="relative mb-4">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-indigo-400" />
        <input autoFocus className={inputCls + ' pl-10'} placeholder="เช่น สิริชัย หรือ 4022" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !students ? (
        <Spinner />
      ) : q.trim() && results.length === 0 ? (
        <Empty>ไม่พบชื่อนี้ ลองพิมพ์แค่บางส่วนของชื่อ</Empty>
      ) : (
        results.length > 0 && (
          <Card className="overflow-hidden p-0">
            <ul className="divide-y divide-neutral-100">
              {results.map((s) => (
                <li key={s.id}>
                  <button onClick={() => nav(`/s/${encodeURIComponent(s.id)}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-neutral-50">
                    <span className="flex-1 text-[15px] text-neutral-900">{s.name}</span>
                    <span className="text-xs text-neutral-400">{s.classroom} · {s.no}</span>
                    <Icon name="chevron" className="h-4 w-4 text-neutral-300" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        )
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
      <Layout back="/find" title="งานของนักเรียน">
        <Spinner />
      </Layout>
    )
  if (!data)
    return (
      <Layout back="/find" title="งานของนักเรียน">
        <ErrorBox error={error} onRetry={reload} />
      </Layout>
    )

  const { student, rooms, items } = data
  const pending = items.filter((a) => !a.submitted).sort((a, b) => dueKey(a).localeCompare(dueKey(b)))
  const done = items.filter((a) => a.submitted).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  const overdue = pending.filter((a) => dueStatus(a.dueDate)?.tone === 'red').length

  return (
    <Layout back="/find" title={student.name}>
      <div className="mb-5">
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">{student.name}</h2>
        <p className="mt-1 text-sm text-neutral-500">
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
            <p className="text-xs font-medium">{l}</p>
            <p className="text-2xl font-semibold tabular-nums">{n}</p>
          </div>
        ))}
      </div>

      <Section title="งานที่ยังไม่ส่ง" className="mb-6">
        {pending.length === 0 ? (
          <Empty>{items.length ? 'ส่งงานครบทุกชิ้นแล้ว' : 'ยังไม่มีงานที่สั่ง'}</Empty>
        ) : (
          <Card className="divide-y divide-neutral-100 p-0">
            {pending.map((a) => (
              <WorkRow key={a.assignmentId} a={a} />
            ))}
          </Card>
        )}
      </Section>

      {done.length > 0 && (
        <>
          <button onClick={() => setShowDone((v) => !v)} className="mb-2 flex items-center gap-1 px-1 text-xs font-medium uppercase tracking-wider text-neutral-400 hover:text-neutral-600">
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
        <p className="truncate text-[15px] font-medium text-neutral-900">{a.title}</p>
        <p className="truncate text-xs text-neutral-500">
          <span className={`font-medium ${tint(a.room.subject).text}`}>{a.room.subject}</span> · {a.dueDate ? `ส่ง ${thaiDate(a.dueDate)}` : `สั่ง ${thaiDate(a.createdAt)}`}
        </p>
      </div>
      {a.submitted ? <Badge tone="green">ส่งแล้ว</Badge> : due ? <Badge tone={due.tone}>{due.label}</Badge> : <Badge>ยังไม่ส่ง</Badge>}
    </Link>
  )
}
