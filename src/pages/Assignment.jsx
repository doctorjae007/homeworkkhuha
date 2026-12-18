import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import PhotoPicker from '../components/PhotoPicker'
import { Badge, Button, Card, EditToggle, ErrorBox, Layout, Modal, Progress, Spinner, useApi, useRoomAuth } from '../components/ui'
import { call, imageLink, imageUrl } from '../lib/api'
import { dueStatus, thaiDate } from '../lib/format'

export default function Assignment() {
  const { assignmentId } = useParams()
  const nav = useNavigate()
  const { data, loading, error, reload, setData } = useApi('getAssignment', { assignmentId }, [assignmentId])
  const roomId = data?.room.roomId
  const auth = useRoomAuth(roomId)
  const [filter, setFilter] = useState('all')
  const [pending, setPending] = useState(() => new Set())
  const [err, setErr] = useState(null)
  const [viewer, setViewer] = useState(null)
  const [addOpen, setAddOpen] = useState(false)
  const [newPhotos, setNewPhotos] = useState([])
  const [busy, setBusy] = useState(false)

  const setSubmitted = async (ids, value) => {
    setErr(null)
    const prev = data.submitted
    // อัปเดตหน้าจอทันที แล้วค่อยบันทึก
    setData((d) => {
      const next = { ...d.submitted }
      ids.forEach((id) => (value ? (next[id] = new Date().toISOString()) : delete next[id]))
      return { ...d, submitted: next }
    })
    setPending((p) => new Set([...p, ...ids]))
    try {
      const res = await call('setSubmissions', { roomId, password: auth.password, assignmentId, studentIds: ids, submitted: value })
      setData((d) => ({ ...d, submitted: res.submitted }))
    } catch (e) {
      setErr(e)
      setData((d) => ({ ...d, submitted: prev }))
    } finally {
      setPending((p) => {
        const n = new Set(p)
        ids.forEach((id) => n.delete(id))
        return n
      })
    }
  }

  const addImages = async () => {
    setBusy(true)
    setErr(null)
    try {
      const res = await call('addAssignmentImages', {
        roomId, password: auth.password, assignmentId, images: newPhotos.map(({ mime, data }) => ({ mime, data })),
      })
      setData((d) => ({ ...d, assignment: { ...d.assignment, images: res.images } }))
      setNewPhotos([])
      setAddOpen(false)
    } catch (e) {
      setErr(e)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirm(`ลบงาน “${data.assignment.title}” พร้อมรูปและข้อมูลการส่งทั้งหมด?`)) return
    setBusy(true)
    try {
      await call('deleteAssignment', { roomId, password: auth.password, assignmentId })
      nav(`/room/${roomId}`, { replace: true })
    } catch (e) {
      setErr(e)
      setBusy(false)
    }
  }

  if (loading && !data)
    return (
      <Layout back="/" title="งาน">
        <Spinner />
      </Layout>
    )
  if (!data)
    return (
      <Layout back="/" title="งาน">
        <ErrorBox error={error} onRetry={reload} />
      </Layout>
    )

  const { assignment: a, room, students, submitted } = data
  const doneCount = students.filter((s) => submitted[s.id]).length
  const due = dueStatus(a.dueDate)
  const shown = students.filter((s) => (filter === 'done' ? submitted[s.id] : filter === 'todo' ? !submitted[s.id] : true))
  const notDone = students.filter((s) => !submitted[s.id])

  return (
    <Layout back={`/room/${roomId}`} title={room.subject} right={<EditToggle auth={auth} />}>
      <Card className="mb-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-800">{a.title}</h2>
          {due && <Badge tone={due.tone}>{due.label}</Badge>}
        </div>
        <p className="text-sm text-slate-500">
          {a.dueDate && <>กำหนดส่ง {thaiDate(a.dueDate)} · </>}สั่งเมื่อ {thaiDate(a.createdAt)}
        </p>
        {a.description && <p className="mt-2 whitespace-pre-wrap text-slate-700">{a.description}</p>}

        {a.images.length > 0 && (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {a.images.map((id, i) => (
              <button key={id.slice(0, 40) + i} onClick={() => setViewer(id)} className="aspect-square overflow-hidden rounded-xl bg-slate-100">
                <img src={imageUrl(id, 500)} alt={`รูปงาน ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
        {auth.canEdit && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setAddOpen(true)}>📷 เพิ่มรูป</Button>
            <Button variant="danger" onClick={remove} disabled={busy}>ลบงานนี้</Button>
          </div>
        )}
      </Card>

      <Card className="mb-3">
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="font-semibold text-slate-800">การส่งงาน</h3>
          <span className="text-sm text-slate-600">
            ส่งแล้ว <b className="text-emerald-600">{doneCount}</b> · ยังไม่ส่ง <b className="text-red-600">{students.length - doneCount}</b>
          </span>
        </div>
        <Progress value={doneCount} total={students.length} />
        {!auth.canEdit && <p className="mt-2 text-xs text-slate-500">🔒 ดูอย่างเดียว — ครูกดปุ่มด้านบนแล้วใส่รหัสผ่านเพื่อติกส่งงาน</p>}
      </Card>

      <ErrorBox error={err} />

      <div className="mb-3 flex items-center gap-2">
        <div className="flex flex-1 gap-1 rounded-xl bg-slate-200/70 p-1">
          {[['all', 'ทั้งหมด'], ['todo', 'ยังไม่ส่ง'], ['done', 'ส่งแล้ว']].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)}
              className={`flex-1 rounded-lg py-1.5 text-sm font-medium ${filter === k ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'}`}>
              {l}
            </button>
          ))}
        </div>
        {auth.canEdit && students.length > 0 && (
          notDone.length > 0 ? (
            <Button variant="secondary" className="px-3 py-2" onClick={() => setSubmitted(notDone.map((s) => s.id), true)}>ติกทั้งหมด</Button>
          ) : (
            <Button variant="secondary" className="px-3 py-2" onClick={() => confirm('ยกเลิกการติกทุกคน?') && setSubmitted(students.map((s) => s.id), false)}>ล้างทั้งหมด</Button>
          )
        )}
      </div>

      <Card className="p-0">
        <ul className="divide-y divide-slate-100">
          {shown.map((s) => {
            const done = !!submitted[s.id]
            const Row = auth.canEdit ? 'button' : 'div'
            return (
              <li key={s.id}>
                <Row
                  {...(auth.canEdit ? { type: 'button', onClick: () => setSubmitted([s.id], !done), disabled: pending.has(s.id) } : {})}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left ${auth.canEdit ? 'hover:bg-slate-50 active:bg-slate-100' : ''} ${pending.has(s.id) ? 'opacity-60' : ''}`}>
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-bold transition ${done ? 'bg-emerald-500 text-white' : auth.canEdit ? 'ring-2 ring-slate-300' : 'bg-red-50 text-red-400'}`}>
                    {done ? '✓' : auth.canEdit ? '' : '✕'}
                  </span>
                  <span className="w-7 text-sm tabular-nums text-slate-500">{s.no}</span>
                  <span className={`flex-1 ${done ? 'text-slate-800' : 'text-slate-600'}`}>{s.name}</span>
                  {done ? (
                    <span className="text-xs text-emerald-600">ส่งแล้ว</span>
                  ) : (
                    <span className="text-xs text-red-500">ยังไม่ส่ง</span>
                  )}
                </Row>
              </li>
            )
          })}
          {shown.length === 0 && (
            <li className="p-6 text-center text-sm text-slate-500">{filter === 'todo' ? '🎉 ส่งครบทุกคนแล้ว' : 'ไม่มีรายชื่อ'}</li>
          )}
        </ul>
      </Card>

      {viewer && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/90" onClick={() => setViewer(null)}>
          <div className="flex justify-end gap-2 p-3">
            <a href={imageLink(viewer)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
              className="rounded-full bg-white/15 px-3 py-1.5 text-sm text-white">เปิดรูปเต็ม</a>
            <button className="rounded-full bg-white/15 px-3 py-1.5 text-sm text-white">ปิด ✕</button>
          </div>
          <div className="flex flex-1 items-center justify-center p-3">
            <img src={imageUrl(viewer, 2000)} alt="" className="max-h-full max-w-full object-contain" />
          </div>
        </div>
      )}

      <Modal open={addOpen} onClose={() => !busy && setAddOpen(false)} title="เพิ่มรูปงาน">
        <PhotoPicker photos={newPhotos} onChange={setNewPhotos} />
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={busy} onClick={() => setAddOpen(false)}>ยกเลิก</Button>
          <Button className="flex-1" disabled={busy || newPhotos.length === 0} onClick={addImages}>
            {busy ? 'กำลังอัปโหลด...' : `อัปโหลด ${newPhotos.length} รูป`}
          </Button>
        </div>
      </Modal>
    </Layout>
  )
}
