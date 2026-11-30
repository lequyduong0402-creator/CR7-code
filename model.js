export const ranks = [
  [0,'Newbie','#bdc9c0'],[1200,'Pupil','#a5ef8c'],[1400,'Specialist','#77ead7'],
  [1600,'Expert','#a5b9ff'],[1900,'Candidate Master','#e0aaff'],
  [2100,'Master','#ffd080'],[2300,'International Master','#ffc275'],
  [2400,'Grandmaster','#ff9b93'],[2600,'International Grandmaster','#ff877d'],
  [3000,'Legendary Grandmaster','#ff756a']
];
export const dayFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
export const numberFormat = new Intl.NumberFormat('vi-VN');
export const toDay = date => dayFormat.format(date);
export function shift(day, amount) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0,10);
}
export function metrics(entries,today) {
  let solved = 0;
  let xp = 0;
  let latest = '';
  let active = new Set();
  for (const [day,entry] of Object.entries(entries)) {
    if (day > today) continue;
    solved += entry.solved;
    const amount = entry.solved + entry.ac + entry.upsolve;
    xp += amount;
    if (amount > 0) active.add(day);
    if (entry.rating !== null && day > latest) latest = day;
  }
  let cursor = active.has(today) ? today : shift(today,-1);
  let streak = 0;
  while (active.has(cursor)) {
    streak++;
    cursor = shift(cursor,-1);
  }
  return {solved,xp,streak,trees:Math.floor(solved/1000),rating:latest ? entries[latest].rating : null};
}
export const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/gi,'d').toLowerCase().trim();
const clean = value => value.replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g,'$1').replace(/[*`]/g,'').trim();
const links = value => [...value.matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g)].map(([,label,url]) => ({label,url}));

export function parseRoadmap(markdown) {
  const chapters = [];
  let chapter = {title:'Chương I · Nền tảng',items:[]};
  let checkpoint = null;
  const used = new Set();

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    const mark = line.match(/^\*{0,2}(CỘT MỐC.*)\*{0,2}$/i);
    if (mark) {
      checkpoint = {text:clean(mark[1])};
      chapter.items.push(checkpoint);
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      if (chapter.items.length) chapters.push(chapter);
      chapter = {title:clean(heading[1]),items:[]};
      checkpoint = null;
      continue;
    }
    const row = line.match(/^\|?\s*\*{0,2}(\d+)\*{0,2}\s*\|\s*([^|]+)(.*)$/)
      ?? line.match(/^(\d+)[.)]\s+(.+)$/);
    if (row) {
      const id = Number(row[1]);
      const title = clean(row[2]);
      if (!Number.isSafeInteger(id) || id < 1 || !title || used.has(id)) {
        throw new Error('STT phải là số nguyên dương và không trùng. Kiểm tra dòng ' + row[1] + '.');
      }
      used.add(id);
      chapter.items.push({id,title,refs:links(line)});
      checkpoint = null;
      continue;
    }
    if (checkpoint && line) checkpoint.text += '\n' + clean(line);
  }
  if (chapter.items.length) chapters.push(chapter);
  if (!used.size) throw new Error('Chưa thấy bài học. Dán bảng có STT hoặc danh sách đánh số.');
  return {chapters,count:used.size};
}
