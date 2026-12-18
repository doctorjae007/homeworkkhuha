export function thaiDate(value, withTime = false) {
  if (!value) return ''
  const d = new Date(value.length === 10 ? value + 'T00:00:00' : value)
  if (isNaN(d)) return value
  return d.toLocaleDateString('th-TH', {
    day: 'numeric', month: 'short', year: '2-digit',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

export function dueStatus(dueDate) {
  if (!dueDate) return null
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const d = new Date(dueDate + 'T00:00:00')
  const diff = Math.round((d - today) / 86400000)
  if (diff < 0) return { label: 'เลยกำหนด', tone: 'red' }
  if (diff === 0) return { label: 'ส่งวันนี้', tone: 'amber' }
  if (diff === 1) return { label: 'ส่งพรุ่งนี้', tone: 'amber' }
  return { label: `อีก ${diff} วัน`, tone: 'slate' }
}
