import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import PhotoPicker from '../components/PhotoPicker'
import { Button, Card, ConfirmPassword, ErrorBox, Field, Icon, Layout, Spinner, inputCls, useApi, useRoomAuth } from '../components/ui'
import { call, imageUrl } from '../lib/api'

/** แก้ไขงานที่สั่งไปแล้ว: ชื่อ รายละเอียด วันส่ง ลบรูปที่แนบผิด และเพิ่มรูปใหม่ */
export default function EditAssignment() {
  const { assignmentId } = useParams()
  const nav = useNavigate()
  const { data, loading, error, reload } = useApi('getAssignment', { assignmentId }, [assignmentId])
  const roomId = data?.room.roomId
  const auth = useRoomAuth(roomId)
  const [form, setForm] = useState(null)
  const [removed, setRemoved] = useState(() => new Set())
  const [photos, setPhotos] = useState([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  useEffect(() => {
    if (data && !form) {
      const a = data.assignment
      setForm({ title: a.title, description: a.description || '', dueDate: a.dueDate || '' })
    }
  }, [data, form])

  const toggleRemove = (id) =>
    setRemoved((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    try {
      await call('updateAssignment', {
        roomId,
        password: auth.password,
        assignmentId,
        ...form,
        removeImages: [...removed],
        images: photos.map(({ mime, data }) => ({ mime, data })),
      })
      nav(`/a/${assignmentId}`, { replace: true })
    } catch (e) {
      setErr(e)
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
      <Layout back={`/a/${assignmentId}`} title="แก้ไขงาน">
        <Spinner />
      </Layout>
    )
  if (!data || !form)
    return (
      <Layout back="/" title="แก้ไขงาน">
        <ErrorBox error={error} onRetry={reload} />
      </Layout>
    )
  if (!auth.canEdit)
    return (
      <Layout back={`/a/${assignmentId}`} title="แก้ไขงาน">
        <Card className="text-center text-neutral-700">ต้องเข้าโหมดแก้ไขก่อน (กด “ดูอย่างเดียว” แล้วใส่รหัสผ่านห้อง)</Card>
      </Layout>
    )

  const images = data.assignment.images
  const keep = images.length - removed.size + photos.length

  return (
    <Layout back={`/a/${assignmentId}`} title="แก้ไขงาน">
      <form onSubmit={save} className="space-y-4">
        <Card className="space-y-3">
          <Field label="ชื่องาน *">
            <input className={inputCls} required value={form.title} onChange={set('title')} />
          </Field>
          <Field label="รายละเอียด">
            <textarea className={inputCls} rows={3} value={form.description} onChange={set('description')} />
          </Field>
          <Field label="กำหนดส่ง">
            <div className="flex gap-2">
              <input type="date" className={inputCls} value={form.dueDate} onChange={set('dueDate')} />
              {form.dueDate && (
                <Button type="button" variant="secondary" className="shrink-0" onClick={() => setForm((f) => ({ ...f, dueDate: '' }))}>
                  ไม่กำหนด
                </Button>
              )}
            </div>
          </Field>
        </Card>

        <Card>
          <h3 className="mb-1 font-semibold text-neutral-900">รูปงาน</h3>
          {images.length > 0 && (
            <>
              <p className="mb-3 text-sm text-neutral-600">แตะ ✕ ที่รูปที่แนบผิดเพื่อเอาออก (แตะอีกครั้งเพื่อเก็บไว้)</p>
              <div className="mb-4 grid grid-cols-3 gap-2">
                {images.map((id) => {
                  const off = removed.has(id)
                  return (
                    <button type="button" key={id.slice(0, 40)} onClick={() => toggleRemove(id)}
                      className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${off ? 'border-rose-400' : 'border-transparent'}`}>
                      <img src={imageUrl(id, 400)} alt="" className={`h-full w-full object-cover transition ${off ? 'opacity-30 grayscale' : ''}`} />
                      <span className={`absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full text-white ${off ? 'bg-rose-500' : 'bg-neutral-900/60'}`}>
                        <Icon name="x" className="h-4 w-4" />
                      </span>
                      {off && <span className="absolute inset-x-0 bottom-0 bg-rose-500 py-0.5 text-center text-sm font-medium text-white">จะลบ</span>}
                    </button>
                  )
                })}
              </div>
            </>
          )}
          <p className="mb-2 text-sm text-neutral-600">เพิ่มรูปใหม่</p>
          <PhotoPicker photos={photos} onChange={setPhotos} />
          <p className="mt-3 text-sm text-neutral-500">หลังบันทึกจะมีรูปทั้งหมด {keep} รูป</p>
        </Card>

        <ErrorBox error={err} />
        <Button className="w-full py-3 text-base" disabled={busy || !form.title.trim()}>
          {busy ? (photos.length ? `กำลังอัปโหลดรูป ${photos.length} รูป...` : 'กำลังบันทึก...') : 'บันทึกการแก้ไข'}
        </Button>
        <Button type="button" variant="danger" className="w-full" disabled={busy} onClick={() => setAskDelete(true)}>
          <Icon name="trash" className="h-4 w-4" /> ลบงานนี้
        </Button>
      </form>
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
