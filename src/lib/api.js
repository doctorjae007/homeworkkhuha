// เชื่อมต่อ Google Apps Script (Sheet + Drive)
// ถ้าไม่ได้ตั้ง VITE_API_URL จะใช้โหมดทดลองที่เก็บข้อมูลใน localStorage

const API_URL = (import.meta.env.VITE_API_URL || '').trim()
export const DEMO = !API_URL

// ส่ง Google ID token ของครู (ถ้าล็อกอินอยู่) ไปกับทุกคำสั่ง
const authParams = () => {
  const t = getIdToken()
  return t ? { idToken: t } : {}
}

export async function call(action, params = {}) {
  if (DEMO) return demo(action, { ...authParams(), ...params })
  // ใช้ text/plain เพื่อไม่ให้เบราว์เซอร์ส่ง preflight (Apps Script ไม่รองรับ CORS preflight)
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...authParams(), ...params }),
    redirect: 'follow',
  })
  if (!res.ok) throw new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ (' + res.status + ')')
  const json = await res.json()
  if (!json.ok) throw new Error(json.error || 'เกิดข้อผิดพลาด')
  return json.data
}

/** URL สำหรับแสดงรูปจาก Drive */
export function imageUrl(id, size = 1200) {
  if (id.startsWith('data:')) return id
  return `https://drive.google.com/thumbnail?id=${id}&sz=w${size}`
}
export function imageLink(id) {
  if (id.startsWith('data:')) return id
  return `https://drive.google.com/file/d/${id}/view`
}

// ---------- รหัสผ่านห้อง (เก็บไว้ในแท็บนี้เท่านั้น) ----------
const pwKey = (roomId) => 'hw-pw:' + roomId
export const getRoomPassword = (roomId) => sessionStorage.getItem(pwKey(roomId)) || ''
export const setRoomPassword = (roomId, pw) =>
  pw ? sessionStorage.setItem(pwKey(roomId), pw) : sessionStorage.removeItem(pwKey(roomId))

// =====================================================================
// โหมดทดลอง: จำลอง backend เดียวกันด้วย localStorage
// =====================================================================
const DB_KEY = 'hw-demo-db'
const DEMO_ADMIN = 'admin1234'
const DEMO_ADMIN_EMAIL = 'admin@demo.com' // โหมดทดลอง: อีเมลแอดมิน

function seed() {
  const names = [
    'กนกพร ใจดี', 'กิตติพัฒน์ สุขสม', 'ขวัญใจ ดวงดี', 'ชนาธิป ศรีสุข', 'ณัฐวุฒิ มั่นคง',
    'ธนพร แสงทอง', 'นภัสสร รักเรียน', 'ปกรณ์ ทองดี', 'พิมพ์ชนก วงศ์ใหญ่', 'ภูมิพัฒน์ เก่งกล้า',
  ]
  const names2 = ['วรเมธ ใฝ่รู้', 'ศศิธร มีสุข', 'สุภาวดี ชัยชนะ', 'อนุชา บุญมา', 'อรอุมา แก้วใส', 'ฐิติพงษ์ พากเพียร']
  const students = [
    ...names.map((n, i) => ({ classroom: 'ม.1/1', no: i + 1, name: n, code: '' })),
    ...names2.map((n, i) => ({ classroom: 'ม.1/2', no: i + 1, name: n, code: '' })),
  ].map((s) => ({ ...s, id: s.classroom + '#' + s.no }))
  return { students, rooms: [], assignments: [], submissions: [] }
}

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(DB_KEY)) || seed()
  } catch {
    return seed()
  }
}
const save = (db) => {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    throw new Error('พื้นที่ของโหมดทดลองเต็ม ลองลบงานเก่าหรือใช้รูปน้อยลง')
  }
}
const uid = (p) => p + Math.random().toString(36).slice(2, 12)
const hash = async (t) => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hw::' + t))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function demo(action, p) {
  await new Promise((r) => setTimeout(r, 150))
  const db = load()
  const room = (id) => {
    const r = db.rooms.find((x) => x.roomId === id)
    if (!r) throw new Error('ไม่พบห้องนี้')
    return r
  }
  const auth = async (id, pw) => {
    const r = room(id)
    if (pw === DEMO_ADMIN) return r // โหมดทดลอง: รหัสแอดมินคือ admin1234
    if (!pw || (await hash(pw)) !== r.passwordHash) throw new Error('รหัสผ่านห้องไม่ถูกต้อง')
    return r
  }
  const subSet = (aid) =>
    Object.fromEntries(db.submissions.filter((s) => s.assignmentId === aid && s.submitted).map((s) => [s.studentId, s.updatedAt]))
  const pub = ({ passwordHash, ownerEmail, ...r }) => r
  const subOf = (sid) =>
    Object.fromEntries(db.submissions.filter((s) => s.studentId === sid && s.submitted).map((s) => [s.assignmentId, s.updatedAt]))

  db.teachers ||= []
  // จำลองการล็อกอิน Google: idToken = 'demo:<email>'
  const who = () => {
    const email = String(p.idToken || '').replace(/^demo:/, '').toLowerCase()
    const row = db.teachers.find((t) => t.email === email)
    const isAdmin = email === DEMO_ADMIN_EMAIL
    return { email, name: row?.name || '', allowed: isAdmin || !!row, admin: isAdmin }
  }
  const teacher = () => {
    if (p.code === DEMO_ADMIN) return
    if (!p.idToken) throw new Error('กรุณาเข้าสู่ระบบด้วยบัญชี Google ของครู')
    const w = who()
    if (!w.allowed) throw new Error(`อีเมล ${w.email} ยังไม่ได้รับสิทธิ์ครู กรุณาติดต่อแอดมิน`)
  }
  const admin = () => {
    if (p.code === DEMO_ADMIN || (p.idToken && who().admin)) return
    throw new Error('เฉพาะแอดมินเท่านั้น')
  }

  switch (action) {
    case 'ping':
      return { pong: true }
    case 'listClassrooms': {
      const m = {}
      db.students.forEach((s) => (m[s.classroom] = (m[s.classroom] || 0) + 1))
      return Object.keys(m).sort().map((c) => ({ classroom: c, count: m[c] }))
    }
    case 'config':
      return { requireCode: false, lockTeacher: true, googleClientId: 'demo' }
    case 'verifyTeacher':
      teacher()
      return { ok: true, admin: p.code === DEMO_ADMIN }
    case 'whoami':
      if (!p.idToken) throw new Error('กรุณาเข้าสู่ระบบด้วยบัญชี Google')
      return who()
    case 'listTeachers':
      admin()
      return { admins: [DEMO_ADMIN_EMAIL], teachers: db.teachers }
    case 'addTeacher': {
      admin()
      const email = String(p.email || '').trim().toLowerCase()
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('อีเมลไม่ถูกต้อง')
      if (db.teachers.some((t) => t.email === email)) throw new Error('มีอีเมลนี้อยู่แล้ว')
      db.teachers.push({ email, name: String(p.name || '').trim(), addedAt: new Date().toISOString() })
      save(db)
      return { ok: true }
    }
    case 'removeTeacher': {
      admin()
      const email = String(p.email || '').trim().toLowerCase()
      if (!db.teachers.some((t) => t.email === email)) throw new Error('ไม่พบอีเมลนี้')
      db.teachers = db.teachers.filter((t) => t.email !== email)
      save(db)
      return { ok: true }
    }
    case 'addStudents': {
      const classroom = String(p.classroom || '').trim()
      if (!classroom) throw new Error('กรุณาใส่ชื่อห้องเรียน')
      const codes = new Set(db.students.filter((s) => s.code).map((s) => s.code))
      const keys = new Set(db.students.map((s) => s.classroom + '#' + s.no))
      let added = 0
      const skipped = []
      for (const s of p.students || []) {
        const name = String(s.name || '').replace(/\s+/g, ' ').trim()
        if (!name) continue
        const code = String(s.code || '').trim()
        const no = Number(s.no) || ''
        if (code && codes.has(code)) { skipped.push(`${name} (รหัส ${code} มีแล้ว)`); continue }
        if (!code && no && keys.has(classroom + '#' + no)) { skipped.push(`${name} (เลขที่ ${no} ซ้ำ)`); continue }
        if (code) codes.add(code)
        keys.add(classroom + '#' + no)
        db.students.push({ classroom, no, name, code, id: code || classroom + '#' + no })
        added++
      }
      save(db)
      return { added, skipped }
    }
    case 'removeStudent': {
      const before = db.students.length
      db.students = db.students.filter((s) => s.id !== p.studentId)
      if (db.students.length === before) throw new Error('ไม่พบนักเรียนคนนี้')
      save(db)
      return { ok: true }
    }
    case 'listStudents':
      return db.students.filter((s) => !p.classroom || s.classroom === p.classroom)
    case 'listRooms':
      teacher()
      {
        const me = p.idToken ? who() : null
        const norm = (n) => String(n || '').replace(/^\s*ครู/, '').replace(/\s+/g, '').toLowerCase()
        const myName = me ? norm(me.name) : ''
        return db.rooms
        .map((r) => {
          const { studentIds, ...o } = pub(r)
          const mine = !!me && (r.ownerEmail ? r.ownerEmail === me.email : !!myName && norm(r.teacher) === myName)
          return { ...o, mine, studentCount: studentIds.length, assignmentCount: db.assignments.filter((a) => a.roomId === r.roomId).length }
        })
        .reverse()
      }
    case 'getRoom': {
      const r = pub(room(p.roomId))
      const ids = new Set(r.studentIds)
      return {
        ...r,
        students: r.studentIds.map((id) => db.students.find((s) => s.id === id)).filter(Boolean),
        assignments: db.assignments
          .filter((a) => a.roomId === p.roomId)
          .map((a) => ({ ...a, submittedCount: db.submissions.filter((s) => s.assignmentId === a.assignmentId && s.submitted && ids.has(s.studentId)).length }))
          .reverse(),
      }
    }
    case 'verifyRoom':
      await auth(p.roomId, p.password)
      return { ok: true }
    case 'createRoom': {
      if (!p.subject) throw new Error('กรุณาใส่ชื่อวิชา')
      if (!p.password || p.password.length < 4) throw new Error('รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร')
      const r = {
        roomId: uid('r'), subject: p.subject.trim(), teacher: (p.teacher || '').trim(), classroom: p.classroom || '',
        studentIds: p.studentIds || [], passwordHash: await hash(p.password), createdAt: new Date().toISOString(),
        ownerEmail: p.idToken ? who().email : '',
      }
      db.rooms.push(r)
      save(db)
      return { roomId: r.roomId }
    }
    case 'updateRoom': {
      const r = await auth(p.roomId, p.password)
      if (p.subject !== undefined) r.subject = p.subject.trim()
      if (p.teacher !== undefined) r.teacher = p.teacher.trim()
      if (p.classroom !== undefined) r.classroom = p.classroom
      if (p.studentIds) r.studentIds = p.studentIds
      if (p.newPassword) r.passwordHash = await hash(p.newPassword)
      save(db)
      return { ok: true }
    }
    case 'deleteRoom': {
      await auth(p.roomId, p.password)
      const aids = new Set(db.assignments.filter((a) => a.roomId === p.roomId).map((a) => a.assignmentId))
      db.assignments = db.assignments.filter((a) => !aids.has(a.assignmentId))
      db.submissions = db.submissions.filter((s) => !aids.has(s.assignmentId))
      db.rooms = db.rooms.filter((r) => r.roomId !== p.roomId)
      save(db)
      return { ok: true }
    }
    case 'studentWork': {
      const student = db.students.find((s) => s.id === p.studentId)
      if (!student) throw new Error('ไม่พบนักเรียนคนนี้')
      const rooms = db.rooms.filter((r) => r.studentIds.includes(p.studentId)).map(({ roomId, subject, teacher, classroom }) => ({ roomId, subject, teacher, classroom }))
      const byId = Object.fromEntries(rooms.map((r) => [r.roomId, r]))
      const done = subOf(p.studentId)
      return {
        student,
        rooms,
        items: db.assignments
          .filter((a) => byId[a.roomId])
          .map((a) => ({ ...a, room: byId[a.roomId], submitted: !!done[a.assignmentId], submittedAt: done[a.assignmentId] || '' })),
      }
    }
    case 'getAssignment': {
      const a = db.assignments.find((x) => x.assignmentId === p.assignmentId)
      if (!a) throw new Error('ไม่พบงานนี้')
      const r = room(a.roomId)
      return {
        assignment: a,
        room: { roomId: r.roomId, subject: r.subject, teacher: r.teacher, classroom: r.classroom },
        students: r.studentIds.map((id) => db.students.find((s) => s.id === id)).filter(Boolean),
        submitted: subSet(a.assignmentId),
      }
    }
    case 'createAssignment': {
      await auth(p.roomId, p.password)
      if (!p.title) throw new Error('กรุณาใส่ชื่องาน')
      const a = {
        assignmentId: uid('a'), roomId: p.roomId, title: p.title.trim(), description: p.description || '',
        dueDate: p.dueDate || '', images: (p.images || []).map((i) => `data:${i.mime};base64,${i.data}`),
        createdAt: new Date().toISOString(),
      }
      db.assignments.push(a)
      save(db)
      return { assignmentId: a.assignmentId }
    }
    case 'addAssignmentImages': {
      await auth(p.roomId, p.password)
      const a = db.assignments.find((x) => x.assignmentId === p.assignmentId)
      if (!a) throw new Error('ไม่พบงานนี้')
      a.images.push(...(p.images || []).map((i) => `data:${i.mime};base64,${i.data}`))
      save(db)
      return { images: a.images }
    }
    case 'updateAssignment': {
      await auth(p.roomId, p.password)
      const a = db.assignments.find((x) => x.assignmentId === p.assignmentId)
      if (!a) throw new Error('ไม่พบงานนี้')
      if (p.title !== undefined && !String(p.title).trim()) throw new Error('กรุณาใส่ชื่องาน')
      if (p.title !== undefined) a.title = p.title.trim()
      if (p.description !== undefined) a.description = p.description
      if (p.dueDate !== undefined) a.dueDate = p.dueDate || ''
      const rm = new Set(p.removeImages || [])
      a.images = a.images.filter((id) => !rm.has(id)).concat((p.images || []).map((i) => `data:${i.mime};base64,${i.data}`))
      save(db)
      return { ok: true, images: a.images }
    }
    case 'deleteAssignment': {
      await auth(p.roomId, p.password)
      db.assignments = db.assignments.filter((a) => a.assignmentId !== p.assignmentId)
      db.submissions = db.submissions.filter((s) => s.assignmentId !== p.assignmentId)
      save(db)
      return { ok: true }
    }
    case 'setSubmissions': {
      await auth(p.roomId, p.password)
      const now = new Date().toISOString()
      for (const id of p.studentIds || []) {
        const s = db.submissions.find((x) => x.assignmentId === p.assignmentId && x.studentId === id)
        if (s) Object.assign(s, { submitted: !!p.submitted, updatedAt: now })
        else if (p.submitted) db.submissions.push({ assignmentId: p.assignmentId, studentId: id, submitted: true, updatedAt: now })
      }
      save(db)
      return { submitted: subSet(p.assignmentId) }
    }
    default:
      throw new Error('ไม่รู้จักคำสั่ง: ' + action)
  }
}

// ---------- รหัสครู (CREATE_CODE) จำไว้ในแท็บนี้ ----------
export const getTeacherCode = () => sessionStorage.getItem('hw-teacher-code') || ''
export const setTeacherCode = (c) => sessionStorage.setItem('hw-teacher-code', c || '')

// ---------- ครูที่ล็อกอินด้วย Google (ID token) จำไว้ในแท็บนี้ ----------
export const getIdToken = () => sessionStorage.getItem('hw-id-token') || ''
export const setIdToken = (t) => (t ? sessionStorage.setItem('hw-id-token', t) : sessionStorage.removeItem('hw-id-token'))
