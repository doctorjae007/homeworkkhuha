import { useState } from 'react'
import { Button, Card, Empty, ErrorBox, Field, Icon, Layout, Section, Spinner, inputCls, useApi } from '../components/ui'
import { call, getTeacherCode } from '../lib/api'

/** แอดมิน: เพิ่ม/ลบอีเมลครูที่เข้าใช้หน้าสำหรับครูได้ */
export default function Teachers() {
  const code = getTeacherCode()
  const { data, loading, error, reload } = useApi('listTeachers', { code })
  const [form, setForm] = useState({ email: '', name: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [msg, setMsg] = useState('')

  const add = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)
    setMsg('')
    try {
      await call('addTeacher', { code, ...form })
      setMsg(`เพิ่ม ${form.email.trim()} แล้ว`)
      setForm({ email: '', name: '' })
      await reload(true)
    } catch (e) {
      setErr(e)
    }
    setBusy(false)
  }

  const remove = async (t) => {
    if (!confirm(`เอาสิทธิ์ครูของ ${t.name || t.email} ออก?\nครูคนนี้จะเข้าหน้าสำหรับครูไม่ได้อีก`)) return
    setErr(null)
    setMsg('')
    try {
      await call('removeTeacher', { code, email: t.email })
      await reload(true)
    } catch (e) {
      setErr(e)
    }
  }

  return (
    <Layout back="/teacher" title="จัดการครู">
      <div className="mb-5">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">อีเมลครูที่เข้าใช้ได้</h2>
        <p className="mt-1 text-sm text-neutral-600">ครูต้องเข้าสู่ระบบด้วยบัญชี Google ที่ตรงกับอีเมลในรายการนี้</p>
      </div>

      <Card className="mb-6">
        <form onSubmit={add} className="space-y-3">
          <Field label="อีเมล Google ของครู *">
            <input className={inputCls} type="email" required placeholder="name@gmail.com" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
          </Field>
          <Field label="ชื่อครู">
            <input className={inputCls} placeholder="เช่น ครูสมศรี" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </Field>
          <Button className="w-full" disabled={busy || !form.email.trim()}>
            <Icon name="plus" className="h-4 w-4" /> {busy ? 'กำลังเพิ่ม...' : 'เพิ่มครู'}
          </Button>
          {msg && <p className="text-center text-sm font-medium text-emerald-700">{msg}</p>}
        </form>
      </Card>

      <ErrorBox error={err || error} onRetry={error ? reload : undefined} />
      {loading && !data ? (
        <Spinner />
      ) : data ? (
        <>
          <Section title={`ครู ${data.teachers.length} คน`} className="mb-6">
            {data.teachers.length === 0 ? (
              <Empty>ยังไม่มีครู — เพิ่มอีเมลด้านบน</Empty>
            ) : (
              <Card className="divide-y divide-neutral-100 p-0">
                {data.teachers.map((t) => (
                  <div key={t.email} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-medium text-neutral-900">{t.name || t.email}</p>
                      {t.name && <p className="truncate text-sm text-neutral-500">{t.email}</p>}
                    </div>
                    <button onClick={() => remove(t)} aria-label={`ลบ ${t.email}`} className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-rose-100 hover:text-rose-600">
                      <Icon name="trash" className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                ))}
              </Card>
            )}
          </Section>
          {data.admins.length > 0 && (
            <Section title="แอดมิน">
              <Card className="divide-y divide-neutral-100 p-0">
                {data.admins.map((e) => (
                  <p key={e} className="truncate px-4 py-3 text-sm text-neutral-700">{e}</p>
                ))}
              </Card>
              <p className="mt-2 px-1 text-sm text-neutral-500">เปลี่ยนแอดมินได้ที่ Apps Script → คุณสมบัติของสคริปต์ → ADMIN_EMAIL</p>
            </Section>
          )}
        </>
      ) : null}
    </Layout>
  )
}
