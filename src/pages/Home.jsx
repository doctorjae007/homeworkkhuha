import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, ErrorBox, Layout, Spinner, inputCls, useApi } from '../components/ui'

export default function Home() {
  const { data: rooms, loading, error, reload } = useApi('listRooms', {})
  const [q, setQ] = useState('')
  const shown = (rooms || []).filter(
    (r) => !q || [r.subject, r.teacher, r.classroom].some((v) => String(v || '').toLowerCase().includes(q.toLowerCase())),
  )

  return (
    <Layout
      right={
        <Link to="/new" className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-indigo-700 shadow hover:bg-indigo-50">
          + สร้างห้อง
        </Link>
      }
    >
      <div className="mb-4">
        <h2 className="text-xl font-bold text-slate-800">ห้องเรียนทั้งหมด</h2>
        <p className="text-sm text-slate-500">ทุกคนดูได้ว่าใครส่งงานแล้ว — การแก้ไขต้องใช้รหัสผ่านของห้อง</p>
      </div>
      <input className={inputCls + ' mb-4'} placeholder="ค้นหาวิชา ครู หรือห้อง" value={q} onChange={(e) => setQ(e.target.value)} />
      <ErrorBox error={error} onRetry={reload} />
      {loading && !rooms ? (
        <Spinner />
      ) : shown.length === 0 ? (
        <Card className="py-12 text-center text-slate-500">
          <div className="mb-2 text-4xl">🏫</div>
          {rooms?.length ? 'ไม่พบห้องที่ค้นหา' : 'ยังไม่มีห้อง กด “สร้างห้อง” เพื่อเริ่มต้น'}
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {shown.map((r) => (
            <Link key={r.roomId} to={`/room/${r.roomId}`}>
              <Card className="h-full transition hover:shadow-md hover:ring-indigo-300">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold text-slate-800">{r.subject}</h3>
                  {r.classroom && <Badge tone="indigo">{r.classroom}</Badge>}
                </div>
                {r.teacher && <p className="text-sm text-slate-500">👤 {r.teacher}</p>}
                <div className="mt-3 flex gap-4 text-sm text-slate-600">
                  <span>👩‍🎓 {r.studentCount} คน</span>
                  <span>📝 {r.assignmentCount} งาน</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  )
}
