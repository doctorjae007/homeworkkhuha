/**
 * ระบบห้องการบ้าน — Backend (Google Apps Script)
 * ใช้ Google Sheet เป็นฐานข้อมูล และ Google Drive เก็บรูปงาน
 *
 * วิธีติดตั้งดูที่ README.md ของโปรเจค
 *   1) เปิด Google Sheet → ส่วนขยาย → Apps Script → วางไฟล์นี้
 *   2) เลือกฟังก์ชัน setup แล้วกด Run (ครั้งแรกจะขอสิทธิ์)
 *   3) Deploy → New deployment → Web app
 *        Execute as: Me      Who has access: Anyone
 *   4) คัดลอก URL ที่ลงท้ายด้วย /exec ไปใส่ในไฟล์ .env ของเว็บ (VITE_API_URL)
 */

// ID ของ Google Sheet "บันทึกการบ้านคูหา"
const SPREADSHEET_ID = '1_tzr6NGbhOUvmQBL1JSua2BnK_n4wKO0AgCJ7bCj2PM';

function ss_() {
  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActive();
}

const SHEETS = {
  students: { name: 'Students', headers: ['ห้อง', 'เลขที่', 'ชื่อ-สกุล', 'รหัสนักเรียน'] },
  rooms: { name: 'Rooms', headers: ['roomId', 'subject', 'teacher', 'classroom', 'studentIds', 'passwordHash', 'createdAt', 'ownerEmail'] },
  assignments: { name: 'Assignments', headers: ['assignmentId', 'roomId', 'title', 'description', 'dueDate', 'images', 'createdAt'] },
  submissions: { name: 'Submissions', headers: ['assignmentId', 'studentId', 'submitted', 'updatedAt'] },
  teachers: { name: 'Teachers', headers: ['email', 'name', 'addedAt'] },
};

// ---------- ติดตั้งครั้งแรก ----------
function setup() {
  const ss = ss_();
  Object.keys(SHEETS).forEach(function (k) {
    const def = SHEETS[k];
    let sh = ss.getSheetByName(def.name);
    if (!sh) sh = ss.insertSheet(def.name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(def.headers);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, def.headers.length).setFontWeight('bold');
    }
  });
  getFolder_();
  const def = ss.getSheetByName('Sheet1') || ss.getSheetByName('ชีต1');
  if (def && def.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(def);
  Logger.log('ติดตั้งเสร็จแล้ว โฟลเดอร์รูป: ' + getFolder_().getUrl());
}

function getFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { /* ถูกลบไปแล้ว สร้างใหม่ */ }
  }
  const folder = DriveApp.createFolder('ห้องการบ้าน - รูปงาน');
  props.setProperty('FOLDER_ID', folder.getId());
  return folder;
}

// ---------- HTTP ----------
function doGet(e) {
  if (e && e.parameter && e.parameter.action) return handle_(e.parameter);
  return json_({ ok: true, message: 'Homework API is running' });
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { return json_({ ok: false, error: 'JSON ไม่ถูกต้อง' }); }
  return handle_(body);
}

function handle_(p) {
  try {
    const fn = ACTIONS[p.action];
    if (!fn) throw new Error('ไม่รู้จักคำสั่ง: ' + p.action);
    const data = fn(p);
    return json_({ ok: true, data: data });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Sheet helpers ----------
function sheet_(key) {
  let sh = ss_().getSheetByName(SHEETS[key].name);
  if (!sh && key === 'teachers') {
    sh = ss_().insertSheet(SHEETS.teachers.name);
    sh.appendRow(SHEETS.teachers.headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 3).setFontWeight('bold');
  }
  if (!sh) throw new Error('ไม่พบชีต ' + SHEETS[key].name + ' — กรุณารันฟังก์ชัน setup ก่อน');
  return sh;
}

/** อ่านทั้งชีตเป็น array ของ object (key = header ใน SHEETS) พร้อมเลขแถว */
function rows_(key) {
  const sh = sheet_(key);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const headers = SHEETS[key].headers;
  const values = sh.getRange(2, 1, last - 1, headers.length).getValues();
  return values.map(function (r, i) {
    const o = { _row: i + 2 };
    headers.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}

function toRow_(key, obj) {
  return SHEETS[key].headers.map(function (h) { return obj[h] === undefined ? '' : obj[h]; });
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function uid_(prefix) {
  return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
}

function hash_(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'hw::' + String(text), Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function parseJson_(s, fallback) {
  try { return s ? JSON.parse(s) : fallback; } catch (e) { return fallback; }
}

function iso_(v) {
  if (v instanceof Date) return v.toISOString();
  return v ? String(v) : '';
}

function dateOnly_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return v ? String(v) : '';
}

// ---------- Data ----------
function students_() {
  return rows_('students')
    .filter(function (r) { return String(r['ชื่อ-สกุล']).trim() !== ''; })
    .map(function (r) {
      const classroom = String(r['ห้อง']).trim();
      const no = r['เลขที่'] === '' ? '' : Number(r['เลขที่']);
      const code = String(r['รหัสนักเรียน'] || '').trim();
      return {
        id: code || classroom + '#' + no,
        classroom: classroom,
        no: no,
        name: String(r['ชื่อ-สกุล']).trim(),
        code: code,
      };
    });
}

function publicRoom_(r) {
  return {
    roomId: r.roomId,
    subject: r.subject,
    teacher: r.teacher,
    classroom: r.classroom,
    studentIds: parseJson_(r.studentIds, []),
    createdAt: iso_(r.createdAt),
  };
}

function publicAssignment_(a) {
  return {
    assignmentId: a.assignmentId,
    roomId: a.roomId,
    title: a.title,
    description: a.description,
    dueDate: dateOnly_(a.dueDate),
    images: parseJson_(a.images, []),
    createdAt: iso_(a.createdAt),
  };
}

function findRoom_(roomId) {
  const r = rows_('rooms').filter(function (x) { return x.roomId === roomId; })[0];
  if (!r) throw new Error('ไม่พบห้องนี้');
  return r;
}

/** รหัสแอดมินหลัก (ตั้งใน Script Properties ชื่อ ADMIN_PASSWORD) ใช้แทนรหัสผ่านได้ทุกห้อง */
function isAdmin_(password) {
  const admin = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  return !!admin && !!password && String(password) === admin;
}

function requireRoomPassword_(roomId, password) {
  const r = findRoom_(roomId);
  if (isAdmin_(password)) return r;
  if (!password || hash_(password) !== r.passwordHash) throw new Error('รหัสผ่านห้องไม่ถูกต้อง');
  return r;
}

function submittedSet_(assignmentId) {
  const set = {};
  rows_('submissions').forEach(function (s) {
    if (s.assignmentId === assignmentId && (s.submitted === true || s.submitted === 'TRUE')) set[s.studentId] = iso_(s.updatedAt);
  });
  return set;
}

function saveImages_(images, title) {
  if (!images || !images.length) return [];
  const folder = getFolder_();
  return images.map(function (img, i) {
    const bytes = Utilities.base64Decode(img.data);
    const blob = Utilities.newBlob(bytes, img.mime || 'image/jpeg', (title || 'งาน') + '_' + (i + 1) + '.jpg');
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return file.getId();
  });
}

// ---------- Actions ----------
const ACTIONS = {
  ping: function () { return { pong: true }; },

  listClassrooms: function () {
    const map = {};
    students_().forEach(function (s) { map[s.classroom] = (map[s.classroom] || 0) + 1; });
    return Object.keys(map).sort().map(function (c) { return { classroom: c, count: map[c] }; });
  },

  listStudents: function (p) {
    return students_().filter(function (s) { return !p.classroom || s.classroom === p.classroom; });
  },

  /** ค่าตั้งที่หน้าเว็บต้องรู้ */
  config: function () {
    const props = PropertiesService.getScriptProperties();
    const clientId = googleClientId_();
    return {
      requireCode: !!props.getProperty('CREATE_CODE') && !clientId,
      lockTeacher: teacherLocked_(),
      googleClientId: clientId,
    };
  },

  /** ตรวจรหัสเข้าหน้า "สำหรับครู" (รหัสครู CREATE_CODE หรือรหัสแอดมิน) */
  verifyTeacher: function (p) {
    requireTeacher_(p, true);
    return { ok: true, admin: isAdmin_(p.code) };
  },

  /** ครูที่ล็อกอินด้วย Google อยู่ตอนนี้ — { email, name, allowed, admin } */
  whoami: function (p) {
    if (!p.idToken) throw new Error('กรุณาเข้าสู่ระบบด้วยบัญชี Google');
    return teacherOf_(p.idToken);
  },

  /** รายชื่ออีเมลครูที่เข้าใช้ได้ (แอดมินเท่านั้น) */
  listTeachers: function (p) {
    requireAdmin_(p);
    return {
      admins: adminEmails_(),
      teachers: rows_('teachers').filter(function (t) { return t.email; }).map(function (t) {
        return { email: String(t.email).trim().toLowerCase(), name: String(t.name || ''), addedAt: iso_(t.addedAt) };
      }),
    };
  },

  addTeacher: function (p) {
    requireAdmin_(p);
    const email = String(p.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('อีเมลไม่ถูกต้อง');
    return withLock_(function () {
      const exists = rows_('teachers').some(function (t) { return String(t.email).trim().toLowerCase() === email; });
      if (exists) throw new Error('มีอีเมลนี้อยู่แล้ว');
      sheet_('teachers').appendRow([email, String(p.name || '').trim(), new Date()]);
      return { ok: true };
    });
  },

  removeTeacher: function (p) {
    requireAdmin_(p);
    const email = String(p.email || '').trim().toLowerCase();
    return withLock_(function () {
      const t = rows_('teachers').filter(function (x) { return String(x.email).trim().toLowerCase() === email; })[0];
      if (!t) throw new Error('ไม่พบอีเมลนี้');
      sheet_('teachers').deleteRow(t._row);
      return { ok: true };
    });
  },

  /** เพิ่มรายชื่อนักเรียนเข้าชีต Students — students: [{no, name, code}] */
  addStudents: function (p) {
    requireTeacher_(p, false);
    const classroom = String(p.classroom || '').trim();
    if (!classroom) throw new Error('กรุณาใส่ชื่อห้องเรียน');
    const list = (p.students || []).filter(function (s) { return String(s.name || '').trim(); });
    if (!list.length) throw new Error('ไม่มีรายชื่อที่จะเพิ่ม');
    return withLock_(function () {
      const existing = students_();
      const codes = {};
      const keys = {};
      existing.forEach(function (s) {
        if (s.code) codes[s.code] = s;
        keys[s.classroom + '#' + s.no] = s;
      });
      const rows = [];
      const skipped = [];
      list.forEach(function (s) {
        const code = String(s.code || '').trim();
        const no = Number(s.no) || '';
        const name = String(s.name).replace(/\s+/g, ' ').trim();
        if (code && codes[code]) return skipped.push(name + ' (รหัส ' + code + ' มีแล้ว)');
        if (!code && no && keys[classroom + '#' + no]) return skipped.push(name + ' (เลขที่ ' + no + ' ซ้ำ)');
        if (code) codes[code] = true;
        if (no) keys[classroom + '#' + no] = true;
        rows.push([classroom, no, name, code]);
      });
      if (rows.length) {
        const sh = sheet_('students');
        const start = sh.getLastRow() + 1;
        sh.getRange(start, 4, rows.length, 1).setNumberFormat('@');
        sh.getRange(start, 1, rows.length, 4).setValues(rows);
      }
      return { added: rows.length, skipped: skipped };
    });
  },

  removeStudent: function (p) {
    requireTeacher_(p, false);
    return withLock_(function () {
      const target = rows_('students').filter(function (r) {
        const classroom = String(r['ห้อง']).trim();
        const code = String(r['รหัสนักเรียน'] || '').trim();
        const no = r['เลขที่'] === '' ? '' : Number(r['เลขที่']);
        return (code || classroom + '#' + no) === String(p.studentId);
      })[0];
      if (!target) throw new Error('ไม่พบนักเรียนคนนี้');
      sheet_('students').deleteRow(target._row);
      return { ok: true };
    });
  },

  listRooms: function (p) {
    requireTeacher_(p, true);
    const me = currentTeacher_(p);
    const myName = me ? normName_(me.name) : '';
    const counts = {};
    rows_('assignments').forEach(function (a) { counts[a.roomId] = (counts[a.roomId] || 0) + 1; });
    return rows_('rooms').map(function (r) {
      const o = publicRoom_(r);
      o.assignmentCount = counts[r.roomId] || 0;
      o.studentCount = o.studentIds.length;
      delete o.studentIds;
      const owner = String(r.ownerEmail || '').trim().toLowerCase();
      // ห้องของฉัน: สร้างตอนล็อกอินด้วยอีเมลนี้ หรือห้องเก่าที่ไม่มีอีเมลแต่ชื่อครูตรงกับชื่อในรายชื่อครู
      o.mine = !!me && (owner ? owner === me.email : !!myName && normName_(r.teacher) === myName);
      return o;
    }).reverse();
  },

  getRoom: function (p) {
    const room = publicRoom_(findRoom_(p.roomId));
    const all = students_();
    const byId = {};
    all.forEach(function (s) { byId[s.id] = s; });
    room.students = room.studentIds.map(function (id) { return byId[id]; }).filter(Boolean);
    const ids = {};
    room.studentIds.forEach(function (id) { ids[id] = true; });
    const subs = rows_('submissions');
    room.assignments = rows_('assignments')
      .filter(function (a) { return a.roomId === p.roomId; })
      .map(function (a) {
        const o = publicAssignment_(a);
        o.submittedCount = subs.filter(function (s) {
          return s.assignmentId === a.assignmentId && ids[s.studentId] && (s.submitted === true || s.submitted === 'TRUE');
        }).length;
        return o;
      })
      .reverse();
    return room;
  },

  verifyRoom: function (p) {
    requireRoomPassword_(p.roomId, p.password);
    return { ok: true, admin: isAdmin_(p.password) };
  },

  createRoom: function (p) {
    requireTeacher_(p, false);
    if (!p.subject) throw new Error('กรุณาใส่ชื่อวิชา');
    const me = currentTeacher_(p);
    if (!p.password || String(p.password).length < 4) throw new Error('รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร');
    return withLock_(function () {
      const room = {
        roomId: uid_('r'),
        subject: String(p.subject).trim(),
        teacher: String(p.teacher || '').trim(),
        classroom: String(p.classroom || '').trim(),
        studentIds: JSON.stringify(p.studentIds || []),
        passwordHash: hash_(p.password),
        createdAt: new Date(),
        ownerEmail: me ? me.email : '',
      };
      const sh = sheet_('rooms');
      if (!sh.getRange(1, 8).getValue()) sh.getRange(1, 8).setValue('ownerEmail').setFontWeight('bold');
      sh.appendRow(toRow_('rooms', room));
      return { roomId: room.roomId };
    });
  },

  updateRoom: function (p) {
    return withLock_(function () {
      const r = requireRoomPassword_(p.roomId, p.password);
      const next = {
        roomId: r.roomId,
        subject: p.subject !== undefined ? String(p.subject).trim() : r.subject,
        teacher: p.teacher !== undefined ? String(p.teacher).trim() : r.teacher,
        classroom: p.classroom !== undefined ? String(p.classroom).trim() : r.classroom,
        studentIds: p.studentIds ? JSON.stringify(p.studentIds) : r.studentIds,
        passwordHash: p.newPassword ? hash_(p.newPassword) : r.passwordHash,
        createdAt: r.createdAt,
        ownerEmail: r.ownerEmail,
      };
      sheet_('rooms').getRange(r._row, 1, 1, SHEETS.rooms.headers.length).setValues([toRow_('rooms', next)]);
      return { ok: true };
    });
  },

  deleteRoom: function (p) {
    return withLock_(function () {
      const r = requireRoomPassword_(p.roomId, p.password);
      const asg = rows_('assignments').filter(function (a) { return a.roomId === p.roomId; });
      asg.reverse().forEach(function (a) { deleteAssignmentRows_(a); });
      sheet_('rooms').deleteRow(findRoom_(p.roomId)._row);
      return { ok: true, deletedAssignments: asg.length, room: r.subject };
    });
  },

  /** งานทั้งหมดของนักเรียน 1 คน จากทุกห้องที่มีชื่ออยู่ (สำหรับผู้ปกครอง/นักเรียนดูงานค้าง) */
  studentWork: function (p) {
    const sid = String(p.studentId || '');
    const student = students_().filter(function (s) { return String(s.id) === sid; })[0];
    if (!student) throw new Error('ไม่พบนักเรียนคนนี้');
    const rooms = {};
    rows_('rooms').forEach(function (r) {
      const ids = parseJson_(r.studentIds, []).map(String);
      if (ids.indexOf(sid) >= 0) rooms[r.roomId] = { roomId: r.roomId, subject: r.subject, teacher: r.teacher, classroom: r.classroom };
    });
    const done = {};
    rows_('submissions').forEach(function (s) {
      if (String(s.studentId) === sid && (s.submitted === true || s.submitted === 'TRUE')) done[s.assignmentId] = iso_(s.updatedAt);
    });
    const items = rows_('assignments')
      .filter(function (a) { return rooms[a.roomId]; })
      .map(function (a) {
        const o = publicAssignment_(a);
        o.room = rooms[a.roomId];
        o.submitted = !!done[a.assignmentId];
        o.submittedAt = done[a.assignmentId] || '';
        return o;
      });
    return { student: student, rooms: Object.keys(rooms).map(function (k) { return rooms[k]; }), items: items };
  },

  getAssignment: function (p) {
    const a = rows_('assignments').filter(function (x) { return x.assignmentId === p.assignmentId; })[0];
    if (!a) throw new Error('ไม่พบงานนี้');
    const room = ACTIONS.getRoom({ roomId: a.roomId });
    const assignment = publicAssignment_(a);
    return {
      assignment: assignment,
      room: { roomId: room.roomId, subject: room.subject, teacher: room.teacher, classroom: room.classroom },
      students: room.students,
      submitted: submittedSet_(a.assignmentId),
    };
  },

  createAssignment: function (p) {
    requireRoomPassword_(p.roomId, p.password);
    if (!p.title) throw new Error('กรุณาใส่ชื่องาน');
    const imageIds = saveImages_(p.images, p.title);
    return withLock_(function () {
      const a = {
        assignmentId: uid_('a'),
        roomId: p.roomId,
        title: String(p.title).trim(),
        description: String(p.description || ''),
        dueDate: p.dueDate || '',
        images: JSON.stringify(imageIds),
        createdAt: new Date(),
      };
      const sh = sheet_('assignments');
      sh.appendRow(toRow_('assignments', a));
      sh.getRange(sh.getLastRow(), 5).setNumberFormat('@').setValue(a.dueDate);
      return { assignmentId: a.assignmentId };
    });
  },

  addAssignmentImages: function (p) {
    requireRoomPassword_(p.roomId, p.password);
    const ids = saveImages_(p.images, 'เพิ่ม');
    return withLock_(function () {
      const a = rows_('assignments').filter(function (x) { return x.assignmentId === p.assignmentId && x.roomId === p.roomId; })[0];
      if (!a) throw new Error('ไม่พบงานนี้');
      const images = parseJson_(a.images, []).concat(ids);
      sheet_('assignments').getRange(a._row, 6).setValue(JSON.stringify(images));
      return { images: images };
    });
  },

  /** แก้ไขงาน: ชื่อ รายละเอียด วันส่ง ลบรูปที่เลือก (removeImages) และเพิ่มรูปใหม่ (images) */
  updateAssignment: function (p) {
    requireRoomPassword_(p.roomId, p.password);
    if (p.title !== undefined && !String(p.title).trim()) throw new Error('กรุณาใส่ชื่องาน');
    const newIds = saveImages_(p.images, p.title || 'งาน');
    return withLock_(function () {
      const a = rows_('assignments').filter(function (x) { return x.assignmentId === p.assignmentId && x.roomId === p.roomId; })[0];
      if (!a) throw new Error('ไม่พบงานนี้');
      const remove = {};
      (p.removeImages || []).forEach(function (id) { remove[id] = true; });
      const images = parseJson_(a.images, []).filter(function (id) {
        if (!remove[id]) return true;
        try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* ข้าม */ }
        return false;
      }).concat(newIds);
      const sh = sheet_('assignments');
      if (p.title !== undefined) sh.getRange(a._row, 3).setValue(String(p.title).trim());
      if (p.description !== undefined) sh.getRange(a._row, 4).setValue(String(p.description));
      if (p.dueDate !== undefined) sh.getRange(a._row, 5).setNumberFormat('@').setValue(p.dueDate || '');
      sh.getRange(a._row, 6).setValue(JSON.stringify(images));
      return { ok: true, images: images };
    });
  },

  deleteAssignment: function (p) {
    requireRoomPassword_(p.roomId, p.password);
    return withLock_(function () {
      const a = rows_('assignments').filter(function (x) { return x.assignmentId === p.assignmentId && x.roomId === p.roomId; })[0];
      if (!a) throw new Error('ไม่พบงานนี้');
      deleteAssignmentRows_(a);
      return { ok: true };
    });
  },

  /** ติก/ยกเลิก ส่งงาน — studentIds เป็น array (ติกทีละคนหรือหลายคนก็ได้) */
  setSubmissions: function (p) {
    requireRoomPassword_(p.roomId, p.password);
    const ids = p.studentIds || (p.studentId ? [p.studentId] : []);
    const value = !!p.submitted;
    return withLock_(function () {
      const sh = sheet_('submissions');
      const existing = {};
      rows_('submissions').forEach(function (s) {
        if (s.assignmentId === p.assignmentId) existing[s.studentId] = s._row;
      });
      const now = new Date();
      const append = [];
      ids.forEach(function (id) {
        if (existing[id]) {
          sh.getRange(existing[id], 3, 1, 2).setValues([[value, now]]);
        } else if (value) {
          append.push([p.assignmentId, id, true, now]);
        }
      });
      if (append.length) sh.getRange(sh.getLastRow() + 1, 1, append.length, 4).setValues(append);
      return { submitted: submittedSet_(p.assignmentId) };
    });
  },
};

// ---------- สิทธิ์ครู ----------
// GOOGLE_CLIENT_ID  : OAuth Client ID (ตั้งแล้ว = ครูต้องล็อกอินด้วย Google และอีเมลต้องอยู่ในชีต Teachers)
// ADMIN_EMAIL       : อีเมลแอดมิน (คั่นด้วย , ได้หลายอีเมล) — จัดการรายชื่อครูได้
// ADMIN_PASSWORD    : รหัสแอดมิน ใช้แทนรหัสห้อง/สิทธิ์ครูได้ทุกที่
// CREATE_CODE       : รหัสครูแบบเดิม (ใช้เมื่อไม่ได้ตั้ง GOOGLE_CLIENT_ID)
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function googleClientId_() { return prop_('GOOGLE_CLIENT_ID').trim(); }
function adminEmails_() {
  return prop_('ADMIN_EMAIL').toLowerCase().split(/[\s,;]+/).filter(function (x) { return x; });
}

function teacherLocked_() {
  return !!(googleClientId_() || prop_('CREATE_CODE') || prop_('ADMIN_PASSWORD'));
}

/** ตรวจ Google ID token กับ Google แล้วคืน { email, name } (จำผลไว้ 10 นาที) */
function verifyIdToken_(idToken) {
  const cache = CacheService.getScriptCache();
  const key = 'tok:' + hash_(idToken).slice(0, 40);
  const hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('การเข้าสู่ระบบหมดอายุ กรุณาเข้าสู่ระบบใหม่');
  const info = JSON.parse(res.getContentText());
  if (info.aud !== googleClientId_()) throw new Error('การเข้าสู่ระบบไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่');
  if (String(info.email_verified) !== 'true' || !info.email) throw new Error('บัญชีนี้ยังไม่ยืนยันอีเมล');
  const who = { email: String(info.email).toLowerCase(), name: info.name || '' };
  const ttl = Math.min(600, Number(info.exp) - Math.floor(Date.now() / 1000));
  if (ttl > 30) cache.put(key, JSON.stringify(who), ttl);
  return who;
}

function teacherOf_(idToken) {
  if (!googleClientId_()) throw new Error('ยังไม่ได้ตั้งค่าการเข้าสู่ระบบด้วย Google');
  const who = verifyIdToken_(idToken);
  const admin = adminEmails_().indexOf(who.email) >= 0;
  const row = rows_('teachers').filter(function (t) { return String(t.email).trim().toLowerCase() === who.email; })[0];
  return { email: who.email, name: (row && row.name) || who.name, allowed: admin || !!row, admin: admin };
}

/**
 * ต้องเป็นครู: รหัสแอดมิน หรือ (ถ้าตั้ง GOOGLE_CLIENT_ID) ล็อกอิน Google ด้วยอีเมลที่ได้รับสิทธิ์
 * ถ้าไม่ได้ตั้ง Google ใช้รหัสครู CREATE_CODE แบบเดิม
 * strict = true สำหรับการดูรายการห้อง (ล็อกเมื่อมี ADMIN_PASSWORD อย่างเดียวด้วย)
 */
function requireTeacher_(p, strict) {
  if (isAdmin_(p.code) || isAdmin_(p.createCode)) return;
  if (googleClientId_()) {
    if (!p.idToken) throw new Error('กรุณาเข้าสู่ระบบด้วยบัญชี Google ของครู');
    const t = teacherOf_(p.idToken);
    if (!t.allowed) throw new Error('อีเมล ' + t.email + ' ยังไม่ได้รับสิทธิ์ครู กรุณาติดต่อแอดมิน');
    return;
  }
  const code = prop_('CREATE_CODE');
  const given = String(p.code || p.createCode || '').trim();
  if (code) {
    if (given !== code) throw new Error('รหัสครูไม่ถูกต้อง');
    return;
  }
  if (strict && prop_('ADMIN_PASSWORD')) throw new Error('รหัสครูไม่ถูกต้อง');
}

/** ครูที่ล็อกอินด้วย Google อยู่ (ไม่มี = null) */
function currentTeacher_(p) {
  if (!googleClientId_() || !p.idToken) return null;
  try { return teacherOf_(p.idToken); } catch (e) { return null; }
}

function normName_(n) {
  return String(n || '').replace(/^\s*ครู/, '').replace(/\s+/g, '').toLowerCase();
}

function requireAdmin_(p) {
  if (isAdmin_(p.code)) return;
  if (googleClientId_() && p.idToken && teacherOf_(p.idToken).admin) return;
  throw new Error('เฉพาะแอดมินเท่านั้น');
}

function deleteAssignmentRows_(a) {
  parseJson_(a.images, []).forEach(function (id) {
    try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { /* ข้าม */ }
  });
  const sh = sheet_('submissions');
  const subs = rows_('submissions').filter(function (s) { return s.assignmentId === a.assignmentId; });
  subs.reverse().forEach(function (s) { sh.deleteRow(s._row); });
  const row = rows_('assignments').filter(function (x) { return x.assignmentId === a.assignmentId; })[0];
  if (row) sheet_('assignments').deleteRow(row._row);
}
