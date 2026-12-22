import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Card, Empty, ErrorBox, Field, Icon, Layout, Section, Spinner, inputCls, useApi } from '../components/ui'
import { call, getTeacherCode, setTeacherCode } from '../lib/api'
import { parseRoster } from '../lib/roster'

/** จัดการรายชื่อนักเรียน: ครูวางรายชื่อจาก Excel หรือพิมพ์เพิ่มเองได้ ไม่ต้องเข้า Google Sheet */
export default function Roster() {
  const [params, setParams] = useSearchParams()
  const config = useApi('config', {})
  const students = useApi('listStudents', {})
  const [classroom, setClassroom] = useState(params.get('c') || '')
  const [newRoom, setNewRoom] = useState('')
  const [text, setText] = useState('')
  const [code, setCode] = useState(getTeacherCode)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [msg, setMsg] = useState(null)

  const all = students.data || []
  const classrooms = useMemo(() => [...new Set(all.map((s) => s.classroom))].sort(), [all])
  const current = classroom ? all.filter((s) => s.classroom === classroom) : []
  const nextNo = current.reduce((m, s) => Math.max(m, Number(s.no) || 0), 0) + 1
  const preview = useMemo(() => parseRoster(text, nextNo), [text, nextNo])
  const needCode = config.data?.requireCode

  const pick = (c) => {
    setClassroom(c)
    setParams(c ? { c } : {}, { replace: true })
    setMsg(null)
    setErr(null)
  }

  const save = async () => {
    setBusy(true)
    setErr(null)
    setMsg(null)
    try {
      const res = await call('addStudents', { classroom, students: preview, createCode: code })
      setTeacherCode(code)
      setText('')
      setMsg(res)
      await students.reload(true)
    } catch (e) {
      setErr(e)
    } finally {
      setBusy(false)
    }
  }

  const remove = async (s) => {
    if (!confirm(`ลบ ${s.name} ออกจากรายชื่อ ${s.classroom}?\nห้องวิชาที่มีชื่อนี้อยู่จะไม่เห็นนักเรียนคนนี้อีก`)) return
    setErr(null)
    try {
      await call('removeStudent', { studentId: s.id, createCode: code })
      setTeacherCode(code)
      await students.reload(true)
    } catch (e) {
      setErr(e)
    }
  }

  const addNewRoom = (e) => {
    e.preventDefault()
    const c = newRoom.trim()
    if (c) {
      pick(c)
      setNewRoom('')
    }
  }

  return (
    <Layout back="/teacher" title="รายชื่อนักเรียน">
      <div className="mb-6">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">รายชื่อนักเรียน</h2>
        <p className="mt-1 text-sm text-neutral-600">เพิ่มรายชื่อห้องเรียนของคุณ เพื่อใช้ตอนสร้างห้องวิชา</p>
      </div>

      {needCode && (
        <Card className="mb-5">
          <Field label="รหัสครู" hint="ขอรหัสนี้จากผู้ดูแลระบบ ต้องใช้ตอนเพิ่มหรือลบรายชื่อ">
            <input className={inputCls} type="password" value={code} onChange={(e) => setCode(e.target.value)} placeholder="รหัสครู" />
          </Field>
        </Card>
      )}

      <ErrorBox error={students.error || config.error} onRetry={students.reload} />
      {students.loading && !students.data ? (
        <Spinner />
      ) : (
        <>
          <Section title="1. เลือกห้องเรียน" className="mb-6">
            <div className="flex flex-wrap gap-2">
              {[...classrooms, ...(classroom && !classrooms.includes(classroom) ? [classroom] : [])].map((c) => (
                <button key={c} onClick={() => pick(c)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${classroom === c ? 'bg-indigo-600 text-white' : 'border border-neutral-200 bg-white text-neutral-700 hover:border-indigo-300'}`}>
                  {c}
                </button>
              ))}
            </div>
            <form onSubmit={addNewRoom} className="mt-3 flex gap-2">
              <input className={inputCls} placeholder="หรือพิมพ์ห้องใหม่ เช่น ม.4/2" value={newRoom} onChange={(e) => setNewRoom(e.target.value)} />
              <Button variant="secondary" className="shrink-0 whitespace-nowrap" disabled={!newRoom.trim()}>
                <Icon name="plus" className="h-4 w-4" /> เพิ่ม
              </Button>
            </form>
          </Section>

          {classroom && (
            <>
              <Section title={`2. เพิ่มรายชื่อเข้า ${classroom}`} className="mb-6">
                <Card className="space-y-3">
                  <p className="text-sm text-neutral-700">
                    คัดลอกรายชื่อจาก Excel แล้ววางในช่องด้านล่าง (1 บรรทัดต่อ 1 คน) หรือพิมพ์เองก็ได้
                    <span className="block text-neutral-500">ระบบแยก เลขที่ ชื่อ และรหัสนักเรียนให้อัตโนมัติ คอลัมน์คะแนนจะถูกข้ามไป</span>
                  </p>
                  <textarea
                    className={inputCls + ' min-h-40 font-mono text-sm'}
                    placeholder={'1\t4075\tเด็กชาย ภูริวัฒน์ จีนการณ์\n2\t4104\tเด็กชาย อัครเดช นุ่นสุวรรณ์\nหรือ: ด.ญ.มานี มีนา'}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                  {preview.length > 0 && (
                    <div className="overflow-hidden rounded-xl border border-indigo-100">
                      <div className="bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700">ตรวจสอบก่อนบันทึก — {preview.length} คน</div>
                      <table className="w-full text-sm">
                        <thead className="text-left text-neutral-500">
                          <tr><th className="w-14 px-3 py-1.5 font-medium">เลขที่</th><th className="px-3 py-1.5 font-medium">ชื่อ-สกุล</th><th className="w-20 px-3 py-1.5 font-medium">รหัส</th></tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                          {preview.map((s, i) => (
                            <tr key={i}>
                              <td className="px-3 py-1.5 tabular-nums text-neutral-600">{s.no}</td>
                              <td className="px-3 py-1.5 text-neutral-900">{s.name}</td>
                              <td className="px-3 py-1.5 tabular-nums text-neutral-600">{s.code || '–'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <ErrorBox error={err} />
                  {msg && (
                    <div className="rounded-xl bg-emerald-100/70 px-3 py-2.5 text-sm text-emerald-800">
                      เพิ่มแล้ว {msg.added} คน
                      {msg.skipped?.length > 0 && <span className="block text-amber-800">ข้าม {msg.skipped.length} คน: {msg.skipped.join(', ')}</span>}
                    </div>
                  )}
                  <Button className="w-full py-3" disabled={busy || preview.length === 0 || (needCode && !code)} onClick={save}>
                    {busy ? 'กำลังบันทึก...' : `บันทึก ${preview.length} คน เข้า ${classroom}`}
                  </Button>
                </Card>
              </Section>

              <Section title={`รายชื่อใน ${classroom} (${current.length} คน)`}>
                {current.length === 0 ? (
                  <Empty>ยังไม่มีรายชื่อในห้องนี้</Empty>
                ) : (
                  <Card className="divide-y divide-neutral-100 p-0">
                    {current.map((s) => (
                      <div key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                        <span className="w-7 text-right tabular-nums text-neutral-500">{s.no}</span>
                        <span className="flex-1 text-neutral-900">{s.name}</span>
                        {s.code && <span className="text-sm tabular-nums text-neutral-500">{s.code}</span>}
                        <button onClick={() => remove(s)} className="rounded-lg p-1.5 text-neutral-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`ลบ ${s.name}`}>
                          <Icon name="x" className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </Card>
                )}
              </Section>
            </>
          )}
        </>
      )}
    </Layout>
  )
}
