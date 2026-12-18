import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Empty, ErrorBox, Icon, Layout, Section, Spinner, inputCls, useApi } from '../components/ui'

export default function Home() {
  const { data: rooms, loading, error, reload } = useApi('listRooms', {})
  const [q, setQ] = useState('')
  const shown = (rooms || []).filter(
    (r) => !q || [r.subject, r.teacher, r.classroom].some((v) => String(v || '').toLowerCase().includes(q.toLowerCase())),
  )

  return (
    <Layout
      title={<span />}
      right={
        <Link to="/new" className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100">
          <Icon name="plus" className="h-4 w-4" /> สร้างห้อง
        </Link>
      }
    >
      <div className="mb-6">
        <h2 className="text-2xl font-semibold tracking-tight text-neutral-900">ห้องการบ้าน</h2>
        <p className="mt-1 text-sm text-neutral-500">ดูงานและสถานะการส่งของแต่ละวิชา</p>
      </div>

      <Link to="/find" className="group mb-8 flex items-center gap-3 rounded-2xl border border-neutral-200/80 bg-white px-4 py-3.5 transition hover:border-neutral-300">
        <Icon name="search" className="h-5 w-5 text-neutral-400" />
        <div className="flex-1">
          <p className="text-[15px] font-medium text-neutral-900">ดูงานค้างของนักเรียน</p>
          <p className="text-xs text-neutral-500">พิมพ์ชื่อ แล้วเห็นงานที่ยังไม่ส่งจากทุกวิชา</p>
        </div>
        <Icon name="chevron" className="h-4 w-4 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-neutral-500" />
      </Link>

      <Section title="ห้องเรียน">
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
              <Link key={r.roomId} to={`/room/${r.roomId}`} className="group flex items-center gap-3 px-4 py-3.5 first:rounded-t-2xl last:rounded-b-2xl hover:bg-neutral-50">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium text-neutral-900">{r.subject}</p>
                  <p className="truncate text-xs text-neutral-500">
                    {[r.classroom, r.teacher && `ครู${r.teacher.replace(/^ครู/, '')}`, `${r.studentCount} คน`, `${r.assignmentCount} งาน`].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <Icon name="chevron" className="h-4 w-4 text-neutral-300 group-hover:text-neutral-500" />
              </Link>
            ))}
          </Card>
        )}
      </Section>
    </Layout>
  )
}
