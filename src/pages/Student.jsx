import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge, Card, ErrorBox, Layout, Spinner, inputCls, useApi } from '../components/ui'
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
      <Card className="mb-4">
        <h2 className="mb-1 text-lg font-bold text-slate-800">🔍 ดูงานที่ยังไม่ส่ง</h2>
        <p className="mb-3 text-sm text-slate-500">พิมพ์ชื่อหรือรหัสนักเรียน แล้วเลือกชื่อ จะเห็นงานค้างจากทุกวิชา</p>
        <input autoFocus className={inputCls} placeholder="เช่น สิริชัย หรือ 4022" value={q} onChange={(e) => setQ(e.target.value)} />
      </Card>
      <ErrorBox error={error} onRetry={reload} />
      {loading && !students ? (
        <Spinner />
      ) : q.trim() && results.length === 0 ? (
        <Card className="py-8 text-center text-slate-500">ไม่พบชื่อนี้ ลองพิมพ์แค่บางส่วนของชื่อ</Card>
      ) : (
        results.length > 0 && (
          <Card className="p-0">
            <ul className="divide-y divide-slate-100">
              {results.map((s) => (
                <li key={s.id}>
                  <button onClick={() => nav(`/s/${encodeURIComponent(s.id)}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                    <span className="flex-1">{s.name}</span>
                    <Badge tone="indigo">{s.classroom}</Badge>
                    <span className="text-xs text-slate-400">เลขที่ {s.no}</span>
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
      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold text-slate-800">{student.name}</h2>
          <Badge tone="indigo">{student.classroom}</Badge>
        </div>
        <p className="text-sm text-slate-500">
          เลขที่ {student.no}
          {student.code && ` · รหัส ${student.code}`} · เรียน {rooms.length} วิชา
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-red-50 py-2">
            <div className="text-2xl font-bold text-red-600">{pending.length}</div>
            <div className="text-xs text-red-700">ยังไม่ส่ง</div>
          </div>
          <div className="rounded-xl bg-amber-50 py-2">
            <div className="text-2xl font-bold text-amber-600">{overdue}</div>
            <div className="text-xs text-amber-700">เลยกำหนด</div>
          </div>
          <div className="rounded-xl bg-emerald-50 py-2">
            <div className="text-2xl font-bold text-emerald-600">{done.length}</div>
            <div className="text-xs text-emerald-700">ส่งแล้ว</div>
          </div>
        </div>
      </Card>

      <h3 className="mb-2 font-semibold text-slate-800">งานที่ยังไม่ส่ง</h3>
      {pending.length === 0 ? (
        <Card className="mb-4 py-8 text-center text-slate-600">
          <div className="mb-1 text-4xl">🎉</div>
          {items.length ? 'ส่งงานครบทุกชิ้นแล้ว' : 'ยังไม่มีงานที่สั่ง'}
        </Card>
      ) : (
        <div className="mb-4 space-y-2">
          {pending.map((a) => (
            <WorkRow key={a.assignmentId} a={a} />
          ))}
        </div>
      )}

      {done.length > 0 && (
        <>
          <button onClick={() => setShowDone((v) => !v)} className="mb-2 text-sm font-medium text-indigo-600">
            {showDone ? '▾' : '▸'} งานที่ส่งแล้ว ({done.length})
          </button>
          {showDone && (
            <div className="space-y-2">
              {done.map((a) => (
                <WorkRow key={a.assignmentId} a={a} />
              ))}
            </div>
          )}
        </>
      )}
    </Layout>
  )
}

function WorkRow({ a }) {
  const due = dueStatus(a.dueDate)
  return (
    <Link to={`/a/${a.assignmentId}`} className="block">
      <Card className={`flex items-center gap-3 p-3 transition hover:shadow-md ${a.submitted ? 'opacity-70' : ''}`}>
        {a.images[0] ? (
          <img src={imageUrl(a.images[0], 200)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-lg bg-slate-100 object-cover" />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-2xl">📝</div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-indigo-600">{a.room.subject}</p>
          <p className="truncate font-semibold text-slate-800">{a.title}</p>
          <p className="text-xs text-slate-500">{a.dueDate ? `กำหนดส่ง ${thaiDate(a.dueDate)}` : `สั่งเมื่อ ${thaiDate(a.createdAt)}`}</p>
        </div>
        {a.submitted ? <Badge tone="green">✓ ส่งแล้ว</Badge> : due ? <Badge tone={due.tone}>{due.label}</Badge> : <Badge tone="red">ยังไม่ส่ง</Badge>}
      </Card>
    </Link>
  )
}
