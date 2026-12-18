import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import StudentPicker from '../components/StudentPicker'
import { Button, Card, ErrorBox, Field, Layout, Spinner, inputCls, useApi, useRoomAuth } from '../components/ui'
import { call, setRoomPassword } from '../lib/api'

/** สร้างห้องใหม่ หรือแก้ไขห้อง (เมื่อมี roomId) */
export default function RoomForm() {
  const { roomId } = useParams()
  const editing = !!roomId
  const nav = useNavigate()
  const auth = useRoomAuth(roomId)
  const students = useApi('listStudents', {})
  const room = useApi(editing ? 'getRoom' : 'ping', { roomId }, [roomId])

  const [form, setForm] = useState({ subject: '', teacher: '', classroom: '', password: '', password2: '', createCode: '' })
  const [selected, setSelected] = useState([])
  const [filter, setFilter] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  useEffect(() => {
    if (editing && room.data?.roomId) {
      const r = room.data
      setForm((f) => ({ ...f, subject: r.subject, teacher: r.teacher || '', classroom: r.classroom || '' }))
      setSelected(r.studentIds)
      setFilter(r.classroom || '')
    }
  }, [editing, room.data])

  const all = students.data || []
  const classrooms = useMemo(() => [...new Set(all.map((s) => s.classroom))].sort(), [all])
  const shown = filter ? all.filter((s) => s.classroom === filter) : all

  // เลือกห้องเรียน → ติกนักเรียนห้องนั้นให้ทั้งหมดอัตโนมัติ (แก้ไขทีหลังได้)
  const pickClassroom = (c) => {
    setFilter(c)
    if (!editing) {
      setForm((f) => ({ ...f, classroom: c }))
      setSelected(c ? all.filter((s) => s.classroom === c).map((s) => s.id) : [])
    }
  }

  const ordered = () => {
    const idx = new Map(all.map((s, i) => [s.id, i]))
    return [...selected].sort((a, b) => (idx.get(a) ?? 1e9) - (idx.get(b) ?? 1e9))
  }

  const submit = async (e) => {
    e.preventDefault()
    setErr(null)
    if (!editing && form.password !== form.password2) return setErr(new Error('รหัสผ่านทั้งสองช่องไม่ตรงกัน'))
    if (editing && form.password && form.password !== form.password2) return setErr(new Error('รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน'))
    if (selected.length === 0) return setErr(new Error('กรุณาเลือกนักเรียนอย่างน้อย 1 คน'))
    setBusy(true)
    try {
      const base = { subject: form.subject, teacher: form.teacher, classroom: form.classroom, studentIds: ordered() }
      if (editing) {
        await call('updateRoom', { roomId, password: auth.password, ...base, newPassword: form.password || undefined })
        if (form.password) setRoomPassword(roomId, form.password)
        nav(`/room/${roomId}`)
      } else {
        const { roomId: id } = await call('createRoom', { ...base, password: form.password, createCode: form.createCode })
        setRoomPassword(id, form.password)
        nav(`/room/${id}`, { replace: true })
      }
    } catch (e) {
      setErr(e)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirm(`ลบห้อง “${form.subject}” พร้อมงานและรูปทั้งหมด?\nการลบนี้ย้อนกลับไม่ได้`)) return
    setBusy(true)
    try {
      await call('deleteRoom', { roomId, password: auth.password })
      setRoomPassword(roomId, '')
      nav('/', { replace: true })
    } catch (e) {
      setErr(e)
      setBusy(false)
    }
  }

  if (editing && !auth.canEdit)
    return (
      <Layout back={`/room/${roomId}`} title="แก้ไขห้อง">
        <Card className="text-center text-neutral-600">ต้องเข้าโหมดแก้ไขก่อน (กด 🔒 ที่หน้าห้อง)</Card>
      </Layout>
    )

  return (
    <Layout back={editing ? `/room/${roomId}` : '/'} title={editing ? 'แก้ไขห้อง' : 'สร้างห้องวิชาใหม่'}>
      {(students.loading && !students.data) || (editing && room.loading && !room.data) ? (
        <Spinner />
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <ErrorBox error={students.error || room.error} />
          <Card className="space-y-3">
            <Field label="ชื่อวิชา *">
              <input className={inputCls} required placeholder="เช่น คณิตศาสตร์ ค21101" value={form.subject} onChange={set('subject')} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="ครูผู้สอน">
                <input className={inputCls} placeholder="ชื่อครู" value={form.teacher} onChange={set('teacher')} />
              </Field>
              <Field label="ห้องเรียน">
                <input className={inputCls} list="classrooms" placeholder="เช่น ม.1/1" value={form.classroom} onChange={set('classroom')} />
                <datalist id="classrooms">{classrooms.map((c) => <option key={c} value={c} />)}</datalist>
              </Field>
            </div>
          </Card>

          <Card className="space-y-3">
            <div>
              <h3 className="font-medium text-neutral-900">รายชื่อนักเรียน</h3>
              <p className="text-sm text-neutral-500">เลือกห้องเรียนเพื่อดึงรายชื่อ แล้วติกเฉพาะคนที่เรียนวิชานี้</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {['', ...classrooms].map((c) => (
                <button type="button" key={c || 'all'} onClick={() => pickClassroom(c)}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${filter === c ? 'bg-neutral-900 text-white ring-neutral-900' : 'bg-white text-neutral-700 ring-neutral-300 hover:bg-neutral-50'}`}>
                  {c || 'ทุกห้อง'}
                </button>
              ))}
            </div>
            {all.length === 0 ? (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">ยังไม่มีรายชื่อนักเรียน — ใส่รายชื่อในชีต “Students” ก่อน</p>
            ) : (
              <StudentPicker students={shown} selected={selected} onChange={setSelected} />
            )}
          </Card>

          <Card className="space-y-3">
            <h3 className="font-medium text-neutral-900">{editing ? 'เปลี่ยนรหัสผ่านห้อง (ไม่บังคับ)' : 'รหัสผ่านสำหรับแก้ไข *'}</h3>
            <p className="text-sm text-neutral-500">คนทั่วไปเข้ามาดูได้อย่างเดียว ต้องใช้รหัสนี้จึงจะเพิ่มงาน/ติกส่งงานได้</p>
            <div className="grid grid-cols-2 gap-3">
              <input type="password" className={inputCls} required={!editing} minLength={4} placeholder="รหัสผ่าน" value={form.password} onChange={set('password')} />
              <input type="password" className={inputCls} required={!editing || !!form.password} placeholder="ยืนยันรหัสผ่าน" value={form.password2} onChange={set('password2')} />
            </div>
            {!editing && (
              <Field label="รหัสสร้างห้อง" hint="ใส่เฉพาะเมื่อผู้ดูแลตั้ง CREATE_CODE ไว้ใน Apps Script">
                <input className={inputCls} placeholder="(ถ้ามี)" value={form.createCode} onChange={set('createCode')} />
              </Field>
            )}
          </Card>

          <ErrorBox error={err} />
          <Button className="w-full py-3 text-base" disabled={busy}>
            {busy ? 'กำลังบันทึก...' : editing ? 'บันทึกการแก้ไข' : `สร้างห้อง (${selected.length} คน)`}
          </Button>
          {editing && (
            <Button type="button" variant="danger" className="w-full" disabled={busy} onClick={remove}>
              ลบห้องนี้
            </Button>
          )}
        </form>
      )}
    </Layout>
  )
}
