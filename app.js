import {streakAt,attended} from './attendance.js';
import {metrics,numberFormat,normalize,parseRoadmap,ranks,shift,toDay} from './model.js';
import {wallet,celebrate,treeRank} from './game.js?v=dragon1';
import {readings} from './resources.js';

import {missions,dragon,grant,rewardKey} from './quests.js';
const $ = id => document.getElementById(id);
const nf = n => numberFormat.format(n);
const currentDay = () => toDay(new Date());
const fields = ['solved','ac','upsolve','rating'];
const key = 'cf2500-garden-v1';
let state = {entries:{},markdown:''};
try { state = JSON.parse(localStorage.getItem(key)) ?? state; } catch {}
let original = '';
let originalRefs = new Map();
let roadmap;
let lastDay = currentDay();

function persist() {
  try { localStorage.setItem(key,JSON.stringify(state)); return true; }
  catch { return false; }
}
function elt(tag,text,attributes={}) {
  const node = document.createElement(tag);
  if (text !== null) node.textContent = text;
  for (const [name,value] of Object.entries(attributes)) node.setAttribute(name,value);
  return node;
}
function rankText(node,text,rank) {
  node.textContent = text;
  node.style.color = rank?.[2] ?? '';
}
const formatDay = day => day.split('-').reverse().join('/');
const positions = [[42,67],[54,74],[34,75],[49,82],[61,80],[69,47],[78,54],[87,48],[37,44],[29,49]];
let grove = 0;
let treeCount = 0;
let previousGarden = '';

function renderGarden() {
  const pages = Math.max(1,Math.ceil(treeCount/positions.length));
  grove = Math.min(grove,pages-1);
  const signature = treeCount+'-'+grove;
  if (previousGarden === signature) return;
  const slots = positions.slice(0,Math.max(0,treeCount-grove*positions.length));
  $('trees').replaceChildren(...slots.map(([x,y],i) => {
    const node = elt('img',null,{class:'tree',src:'tree-'+((grove*positions.length+i)%3)+'.png',alt:''});
    node.style.left=x+'%';
    node.style.top=y+'%';
    node.style.animationDelay=i*60+'ms';
    return node;
  }));
  $('tree-count').textContent = nf(treeCount)+' cây'+(pages > 1 ? ' · Vườn '+(grove+1)+'/'+pages : '');
  $('grove-prev').hidden = $('grove-next').hidden = pages === 1;
  $('grove-prev').disabled = grove === 0;
  $('grove-next').disabled = grove === pages-1;
  previousGarden = signature;
}
$('grove-prev').onclick = () => {grove--;renderGarden();};
$('grove-next').onclick = () => {grove++;renderGarden();};

function dailyRows(today){
  return missions(today,state.entries[today],Number(localStorage.getItem('cr7-chain:'+today)||0));
}
function renderQuests(today){
  const rows=dailyRows(today);
  grant(today,rows);
  let complete=0;
  const nodes=rows.map(([id,title,count,target,coins])=>{
    const paid=localStorage.getItem(rewardKey(today,id))!==null;
    if(paid)complete++;
    const row=elt('div',null,{class:'quest-row'});
    const label=elt('div',null);
    label.append(elt('strong',title),elt('small',paid?'✓ Đã nhận '+coins+' xu':Math.min(count,target)+' / '+target+' · Thưởng '+coins+' xu'));
    row.append(label);
    if(id==='topic'&&!paid){
      const form=elt('form',null);
      const input=elt('input',null,{type:'number',min:0,max:5,required:'',value:count,'aria-label':'Số bài liên tiếp đã giải theo chủ đề'});
      form.append(input,elt('button','Ghi',{class:'subtle',type:'submit'}));
      form.onsubmit=event=>{event.preventDefault();if(currentDay()===today)localStorage.setItem('cr7-chain:'+today,input.value);renderStats();$('quest-msg').textContent='Đã cập nhật thử thách.';};
      row.append(form);
    }else row.append(elt('progress',null,{value:paid?target:Math.min(count,target),max:target,'aria-label':title}));
    return row;
  });
  $('quests').replaceChildren(...nodes);
  $('quest-score').textContent=complete+' / 5 hoàn thành';
}
function renderStats() {
  const today = currentDay();
  const streak=streakAt(today);
  const {solved,xp,trees,rating} = metrics(state.entries,today);
  dragon(streak);
  renderQuests(today);
  const powerRank = ranks[treeRank()];
  const cfRank = rating === null ? null : ranks.findLast(([min]) => rating >= min);
  $('streak').textContent = streak + ' ngày';
  document.querySelector('.flame').classList.toggle('active',streak > 0);
  $('xp').textContent = nf(xp) + ' XP';
  const extra = 0;
  rankText($('power'),powerRank[1] + (extra ? ' +' + extra : ''),powerRank);
  rankText($('cf-rank'),cfRank ? cfRank[1] + ' · ' + nf(rating) : 'Chưa ghi rating',cfRank);
  if (trees > treeCount) grove = Math.floor((trees-1)/positions.length);
  treeCount = trees;
  renderGarden();
  $('next-count').textContent = nf(wallet())+' xu';
  $('tree-progress').value = solved % 1000;
  $('rating-target').textContent = rating === null ? 'Nhập rating từ hồ sơ Codeforces sau contest.' : rating >= 2500 ? 'Đã chạm mục tiêu 2.500 rating.' : 'Còn '+nf(2500-rating)+' rating tới mốc 2.500.';

  $('calendar').replaceChildren(...Array.from({length:7},(_,i) => {
    const day = shift(today,i-6);
    const entry = state.entries[day];
    const active = attended(day);
    const weekday = new Intl.DateTimeFormat('vi-VN',{weekday:'short',timeZone:'UTC'}).format(new Date(day));
    const button = elt('button',null,{type:'button',class:'day'+(active?' done':''),'aria-label':formatDay(day)+(active?' · Đã điểm danh':''),'aria-pressed':String(day===$('day').value)});
    button.append(elt('span',weekday),elt('b',active?'✓':day.slice(-2)));
    button.addEventListener('click',() => chooseDay(day));
    return button;
  }));
  const history = Object.entries(state.entries).sort(([a],[b]) => b.localeCompare(a));
  $('history').replaceChildren(...history.map(([day,e]) => {
    const button = elt('button',formatDay(day)+' · '+e.solved+' giải / '+e.ac+' AC / '+e.upsolve+' upsolve',{type:'button',class:'subtle history-row'});
    button.addEventListener('click',() => { chooseDay(day); $('log').scrollIntoView(); });
    return button;
  }));
  if (!history.length) $('history').append(elt('p','Chưa có ngày nào được lưu.'));
}
function chooseDay(day) {
  $('day').value = day;
  const entry = state.entries[day];
  for (const field of fields) $(field).value = entry?.[field] ?? (field === 'rating' ? '' : '0');
  $('saved').textContent = '';
  renderStats();
}
const table = elt('table',null);
const head = elt('tr',null);
for (const title of ['Bậc','Chiến lực','Rating CF']) head.append(elt('th',title,{scope:'col'}));
const thead = elt('thead',null);
thead.append(head);
const tbody = elt('tbody',null);
ranks.forEach(([min,name],i) => {
  const tr = elt('tr',null);
  tr.append(elt('td',name),elt('td',nf(i*100)),elt('td',nf(min)+'+'));
  tbody.append(tr);
});
table.append(thead,tbody);
$('rank-table').append(table);
$('day').max = lastDay;
chooseDay(lastDay);
window.addEventListener("cr7-attended",renderStats);
$('today').onclick = () => chooseDay(currentDay());
$('day').addEventListener('change',() => { if ($('day').value && $('day').validity.valid) chooseDay($('day').value); });
$('entry').addEventListener('submit',event => {
  event.preventDefault();
  const day = $('day').value;
  const values = Object.fromEntries(fields.map(field => [field,$(field).value === '' ? null : Number($(field).value)]));
  const before = metrics(state.entries,currentDay()).trees;
  if (values.solved + values.ac + values.upsolve === 0 && values.rating === null) delete state.entries[day];
  else state.entries[day] = values;
  const after = metrics(state.entries,currentDay()).trees;
  const ok = persist();
  renderStats();
  $('saved').textContent = !ok ? 'Trình duyệt chưa lưu được dữ liệu.' : 'Đã lưu ngày '+formatDay(day)+'.';
});
function updateDay() {
  const today = currentDay();
  if (today === lastDay) return;
  $('day').max = today;
  const follow = $('day').value === lastDay && !fields.some(field => document.activeElement === $(field));
  lastDay = today;
  if (follow) chooseDay(today);
  else renderStats();
}
document.addEventListener('visibilitychange',updateDay);
setInterval(updateDay,15000);

function drawRoadmap() {
  const query = normalize($('search').value);
  $('chapters').replaceChildren();
  $('road-count').textContent = roadmap.count + ' bài';
  for (const {title,items} of roadmap.chapters) {
    const visible = items.filter(item => query ? item.id && normalize(item.id+' '+item.title).includes(query) : true);
    if (!visible.length) continue;
    const chapter = elt('details',null,{class:'chapter'});
    chapter.open = Boolean(query) || (!query && !$('chapters').children.length);
    const summary = elt('summary',title);
    summary.append(elt('small',visible.filter(i => i.id).length+' bài'));
    const body = elt('div',null,{class:'chapter-body'});
    for (const item of visible) {
      if (!item.id) {
        body.append(elt('p',item.text,{class:'checkpoint'}));
        continue;
      }
      const lesson = elt('details',null,{class:'lesson'});
      const title = elt('summary',null);
      title.append(elt('b',String(item.id).padStart(3,'0')),document.createTextNode(item.title));
      const links = elt('div',null,{class:'lesson-body'});
      const refs = [...item.refs,...(originalRefs.get(normalize(item.title)) ?? [])];
      const unique = [...new Map(refs.map(ref => [ref.url,ref])).values()].slice(0,3);
      for (const ref of unique) {
        const link = elt('a',ref.label,{class:'resource',href:ref.url,target:'_blank',rel:'noopener noreferrer'});
        link.append(elt('span',null,{class:'arrow arrow-up','aria-hidden':'true'}));
        links.append(link);
      }
      if (!unique.length) links.append(elt('span','Bài này chưa có link. Có thể dán kèm link Markdown.',{class:'muted'}));
      const box=elt('input',null,{type:'checkbox','aria-label':'Hoàn thành '+item.title});
      const completedKey='cr7-done:'+normalize(item.title);
      box.checked=localStorage.getItem(completedKey)==='1';
      box.addEventListener('click',event=>event.stopPropagation());
      box.addEventListener('change',()=>{localStorage.setItem(completedKey,box.checked?'1':'0');if(box.checked)celebrate(item.title,item.id);});
      title.prepend(box);
      lesson.append(title,links);
      body.append(lesson);
    }
    chapter.append(summary,body);
    $('chapters').append(chapter);
  }
  if (!$('chapters').children.length) $('chapters').append(elt('p','Không tìm thấy bài phù hợp.',{class:'muted'}));
}
function applyImport(markdown) {
  try {
    roadmap = parseRoadmap(markdown || original);
    state.markdown = markdown;
    $('search').value = '';
    drawRoadmap();
    if (!persist()) {
      $('import-error').textContent = 'Đã mở roadmap nhưng trình duyệt chưa lưu được dữ liệu.';
      return;
    }
    $('import-dialog').close();
  } catch (error) {
    $('import-error').textContent = error.message;
  }
}
$('search').addEventListener('input',() => {if (roadmap) drawRoadmap();});
$('import-open').onclick = () => {
  $('paste').value = state.markdown;
  $('import-error').textContent = '';
  $('import-dialog').showModal();
};
$('close-dialog').onclick = () => $('import-dialog').close();
$('restore').onclick = () => applyImport('');
$('import-form').addEventListener('submit',event => {event.preventDefault();applyImport($('paste').value.trim());});
try {
  const response = await fetch('roadmap.md');
  if (!response.ok) throw new Error();
  original = await response.text();
  const baseline = parseRoadmap(original);
  originalRefs = new Map(baseline.chapters.flatMap(chapter => chapter.items.filter(item => item.id).map(item => [normalize(item.title),readings[item.id] ?? []])));
  roadmap = state.markdown ? parseRoadmap(state.markdown) : baseline;
  drawRoadmap();
} catch {
  $('chapters').textContent = 'Chưa tải được roadmap. Con có thể tải lại trang hoặc dán roadmap.';
}
