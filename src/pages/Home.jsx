import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Empty, ErrorBox, Icon, Layout, Section, Spinner, SubjectMark, inputCls, useApi } from '../components/ui'

export default function Home() {
  const { data: rooms, loading, error, reload } = useApi('listRooms', {})
  const [q, setQ] = useState('')
  const shown = (rooms || []).filter(
    (r) => !q || [r.subject, r.teacher, r.classroom].some((v) => String(v || '').toLowerCase().includes(q.toLowerCase())),
  )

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
        <Link to="/new" className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100">
          <Icon name="plus" className="h-4 w-4" /> สร้างห้อง
        </Link>
      }
    >
      <Link
        to="/find"
        className="group relative mb-8 block overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 p-5 text-white shadow-lg shadow-indigo-500/20"
      >
        <span className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute -bottom-12 right-10 h-28 w-28 rounded-full bg-white/10" />
        <p className="text-lg font-semibold">ดูงานค้างของนักเรียน</p>
        <p className="mt-0.5 text-sm text-white/80">พิมพ์ชื่อ แล้วเห็นงานที่ยังไม่ส่งจากทุกวิชา</p>
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/95 px-3.5 py-2.5 text-sm text-neutral-500 transition group-hover:bg-white">
          <Icon name="search" className="h-[18px] w-[18px] text-indigo-500" /> พิมพ์ชื่อนักเรียน…
        </div>
      </Link>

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
