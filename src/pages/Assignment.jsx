import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PhotoPicker from '../components/PhotoPicker'
import { Badge, Button, Card, ConfirmPassword, EditToggle, ErrorBox, Icon, Layout, Modal, Progress, Spinner, Tabs, tint, useApi, useRoomAuth } from '../components/ui'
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

  const [askDelete, setAskDelete] = useState(false)
  const remove = async (pw) => {
    await call('deleteAssignment', { roomId, password: pw, assignmentId })
    nav(`/room/${roomId}`, { replace: true })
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
      <div className="mb-6">
        <span className={`inline-block rounded-md px-2 py-0.5 text-sm font-medium ${tint(room.subject).soft}`}>{[room.subject, room.classroom].filter(Boolean).join(' · ')}</span>
        <div className="mt-2 flex items-start justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900">{a.title}</h2>
          {due && <span className="mt-1.5"><Badge tone={due.tone}>{due.label}</Badge></span>}
        </div>
        <p className="mt-1 text-sm text-neutral-600">
          {a.dueDate && <>กำหนดส่ง {thaiDate(a.dueDate)} · </>}สั่ง {thaiDate(a.createdAt)}
        </p>
        {a.description && <p className="mt-3 whitespace-pre-wrap text-base leading-relaxed text-neutral-700">{a.description}</p>}

        {a.images.length > 0 && (
          <div className={`mt-4 grid gap-2 ${a.images.length === 1 ? 'grid-cols-1' : 'grid-cols-3'}`}>
            {a.images.map((id, i) => (
              <button key={id.slice(0, 40) + i} onClick={() => setViewer(id)}
                className={`overflow-hidden rounded-xl border border-neutral-200/80 bg-neutral-100 ${a.images.length === 1 ? 'max-h-96' : 'aspect-square'}`}>
                <img src={imageUrl(id, 800)} alt={`รูปงาน ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
        {auth.canEdit && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={`/a/${assignmentId}/edit`}>
              <Button variant="secondary" className="py-2">
                <Icon name="settings" className="h-4 w-4" /> แก้ไขงาน / รูป
              </Button>
            </Link>
            <Button variant="secondary" className="py-2" onClick={() => setAddOpen(true)}>
              <Icon name="camera" className="h-4 w-4" /> เพิ่มรูป
            </Button>
            <Button variant="danger" className="py-2" onClick={() => setAskDelete(true)} disabled={busy}>
              <Icon name="trash" className="h-4 w-4" /> ลบงาน
            </Button>
          </div>
        )}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-emerald-100/70 px-4 py-3">
          <p className="text-sm font-medium text-emerald-700">ส่งแล้ว</p>
          <p className="text-2xl font-bold tabular-nums text-emerald-700">{doneCount}</p>
        </div>
        <div className="rounded-2xl bg-rose-100/70 px-4 py-3">
          <p className="text-sm font-medium text-rose-700">ยังไม่ส่ง</p>
          <p className="text-2xl font-bold tabular-nums text-rose-700">{students.length - doneCount}</p>
        </div>
      </div>
      <div className="mb-5 px-1"><Progress value={doneCount} total={students.length} /></div>

      <ErrorBox error={err} />

      <div className="mb-3 flex items-center gap-2">
        <Tabs className="flex-1" value={filter} onChange={setFilter} items={[['all', 'ทั้งหมด'], ['todo', 'ยังไม่ส่ง'], ['done', 'ส่งแล้ว']]} />
        {auth.canEdit && students.length > 0 && (
          notDone.length > 0 ? (
            <Button variant="secondary" className="px-3 py-2" onClick={() => setSubmitted(notDone.map((s) => s.id), true)}>ติกทั้งหมด</Button>
          ) : (
            <Button variant="secondary" className="px-3 py-2" onClick={() => confirm('ยกเลิกการติกทุกคน?') && setSubmitted(students.map((s) => s.id), false)}>ล้าง</Button>
          )
        )}
      </div>
      {!auth.canEdit && <p className="mb-3 px-1 text-sm text-neutral-500">ดูอย่างเดียว — ครูใส่รหัสผ่านเพื่อติกการส่งงาน</p>}

      <Card className="divide-y divide-neutral-100 p-0">
        {shown.map((s) => {
          const done = !!submitted[s.id]
          const Row = auth.canEdit ? 'button' : 'div'
          return (
            <Row key={s.id}
              {...(auth.canEdit ? { type: 'button', onClick: () => setSubmitted([s.id], !done), disabled: pending.has(s.id) } : {})}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm first:rounded-t-2xl last:rounded-b-2xl ${auth.canEdit ? 'hover:bg-neutral-50 active:bg-neutral-100' : ''} ${pending.has(s.id) ? 'opacity-50' : ''}`}>
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md transition ${done ? 'bg-emerald-500 text-white' : 'border border-neutral-300 bg-white'}`}>
                {done && <Icon name="check" className="h-3.5 w-3.5" />}
              </span>
              <span className="w-6 text-right tabular-nums text-neutral-500">{s.no}</span>
              <span className={`flex-1 ${done ? 'text-neutral-900' : 'text-neutral-700'}`}>{s.name}</span>
              <span className={`text-sm ${done ? 'text-emerald-600' : 'text-rose-600'}`}>{done ? 'ส่งแล้ว' : 'ยังไม่ส่ง'}</span>
            </Row>
          )
        })}
        {shown.length === 0 && (
          <p className="p-8 text-center text-sm text-neutral-500">{filter === 'todo' ? 'ส่งครบทุกคนแล้ว' : 'ไม่มีรายชื่อ'}</p>
        )}
      </Card>

      {viewer && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white/95 backdrop-blur" onClick={() => setViewer(null)}>
          <div className="flex justify-end gap-2 p-3">
            <a href={imageLink(viewer)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-700">เปิดรูปเต็ม</a>
            <button className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-700" aria-label="ปิด"><Icon name="x" /></button>
          </div>
          <div className="flex flex-1 items-center justify-center p-3">
            <img src={imageUrl(viewer, 2000)} alt="" className="max-h-full max-w-full rounded-lg object-contain" />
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
      <ConfirmPassword
        open={askDelete}
        onClose={() => setAskDelete(false)}
        danger
        title={'ลบงานนี้?'}
        message={`“${data.assignment.title}” พร้อมรูปและข้อมูลการส่งจะถูกลบ และกู้คืนไม่ได้`}
        confirmLabel={'ลบงาน'}
        onConfirm={remove}
      />
    </Layout>
  )
}
