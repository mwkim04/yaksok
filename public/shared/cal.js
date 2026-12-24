// 확정된 약속을 캘린더에 넣는다. 시간을 안 정했으면 하루 종일 일정, 정했으면 2시간짜리 일정이다.
const p2 = n => String(n).padStart(2, '0'), day = d => d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate());
export function calSpan([y, m], d, time) {
  if (!time) return { all: true, a: day(new Date(Date.UTC(y, m - 1, d))), b: day(new Date(Date.UTC(y, m - 1, d + 1))) };
  const [h, mi] = time.split(':').map(Number), t = n => { const x = new Date(Date.UTC(y, m - 1, d, h - 9 + n, mi)); return day(x) + 'T' + p2(x.getUTCHours()) + p2(x.getUTCMinutes()) + '00Z'; };   // 한국 시간 → 세계 표준시
  return { all: false, a: t(0), b: t(2) };
}
export function calUrl(e) { const s = calSpan(e.month, e.day, e.time); return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: s.a + '/' + s.b, location: e.where, details: e.memo }); }
export function calFile(e, now = new Date()) {
  const s = calSpan(e.month, e.day, e.time), x = t => String(t).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n'), v = s.all ? ';VALUE=DATE:' : ':', at = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const fold = l => { const o = []; let c = '', n = 0; for (const ch of l) { const k = new TextEncoder().encode(ch).length; if (n + k > 73) { o.push(c); c = ' '; n = 1; } c += ch; n += k; } return [...o, c].join('\r\n'); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//yaksok-menu//KO', 'BEGIN:VEVENT', 'UID:' + e.uid + '@yaksok-menu', 'DTSTAMP:' + at, 'DTSTART' + v + s.a, 'DTEND' + v + s.b, 'SUMMARY:' + x(e.title), 'LOCATION:' + x(e.where), 'DESCRIPTION:' + x(e.memo), 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
