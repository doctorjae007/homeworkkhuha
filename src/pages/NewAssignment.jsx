import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import PhotoPicker from '../components/PhotoPicker'
import { Button, Card, ErrorBox, Field, Layout, inputCls, useRoomAuth } from '../components/ui'
import { call } from '../lib/api'

export default function NewAssignment() {
  const { roomId } = useParams()
  const nav = useNavigate()
  const auth = useRoomAuth(roomId)
  const [photos, setPhotos] = useState([])
  const [form, setForm] = useState({ title: '', description: '', dueDate: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    try {
      const { assignmentId } = await call('createAssignment', {
        roomId,
        password: auth.password,
        ...form,
        images: photos.map(({ mime, data }) => ({ mime, data })),
      })
      nav(`/a/${assignmentId}`, { replace: true })
    } catch (e) {
      setErr(e)
      setBusy(false)
    }
  }

  if (!auth.canEdit)
    return (
      <Layout back={`/room/${roomId}`} title="เพิ่มงาน">
        <Card className="text-center text-neutral-600">ต้องเข้าโหมดแก้ไขก่อน (กด 🔒 ที่หน้าห้อง)</Card>
      </Layout>
    )

  return (
    <Layout back={`/room/${roomId}`} title="เพิ่มงานใหม่">
      <form onSubmit={submit} className="space-y-4">
        <Card>
          <h3 className="mb-2 font-medium text-neutral-900">รูปงาน</h3>
          <PhotoPicker photos={photos} onChange={setPhotos} />
        </Card>
        <Card className="space-y-3">
          <Field label="ชื่องาน *">
            <input className={inputCls} required placeholder="เช่น แบบฝึกหัด 1.2 หน้า 15" value={form.title} onChange={set('title')} />
          </Field>
          <Field label="รายละเอียด">
            <textarea className={inputCls} rows={3} placeholder="คำสั่งเพิ่มเติม (ถ้ามี)" value={form.description} onChange={set('description')} />
          </Field>
          <Field label="กำหนดส่ง">
            <input type="date" className={inputCls} value={form.dueDate} onChange={set('dueDate')} />
          </Field>
        </Card>
        <ErrorBox error={err} />
        <Button className="w-full py-3 text-base" disabled={busy || !form.title}>
          {busy ? (photos.length ? `กำลังอัปโหลดรูป ${photos.length} รูป...` : 'กำลังบันทึก...') : 'บันทึกงาน'}
        </Button>
      </form>
    </Layout>
  )
}
