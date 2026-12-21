// แยกรายชื่อที่ครูวาง (คัดลอกจาก Excel หรือพิมพ์เอง) ออกเป็น เลขที่ / ชื่อ / รหัส
// รองรับ:  "1  ด.ช.สมชาย ใจดี  4075"   "4075 เด็กหญิง สมหญิง รักเรียน"   "สมชาย ใจดี"

const HEADER = /^(เลขที่|ที่|ลำดับ|ชื่อ|ชื่อ\s*-\s*สกุล|ชื่อ-นามสกุล|รหัส|รหัสนักเรียน|no\.?|name)$/i

export function cleanName(n) {
  return String(n)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^เด็กชาย\s*/, 'ด.ช.')
    .replace(/^เด็กหญิง\s*/, 'ด.ญ.')
}

export function parseRoster(text, nextNo = 1) {
  const out = []
  let n = nextNo
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    let parts = line.split(/\t|,/).map((x) => x.trim()).filter(Boolean)
    if (parts.length === 1) parts = line.split(/\s+/)
    if (parts.some((x) => HEADER.test(x))) continue // แถวหัวตาราง
    let no = ''
    let code = ''
    const nameParts = []
    for (const part of parts) {
      if (/^\d{4,}$/.test(part) && !code) code = part
      else if (/^\d{1,3}\.?$/.test(part) && !no && !nameParts.length) no = Number(part.replace('.', ''))
      else if (/^[\d.\-–/%]+$/.test(part)) continue // คะแนน/เครื่องหมายในคอลัมน์อื่น
      else nameParts.push(part)
    }
    const name = cleanName(nameParts.join(' '))
    if (!name || /^[\d\s.]+$/.test(name)) continue
    if (no === '') no = n
    n = Number(no) + 1
    out.push({ no, name, code })
  }
  return out
}
