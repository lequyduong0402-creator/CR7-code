import {shift,toDay} from './model.js';
const today=()=>toDay(new Date());
const prefix='cr7-checkin:';
export const attended=day=>localStorage.getItem(prefix+day)==='1';
if(!localStorage.getItem('cr7-attendance-imported')){
  const entries=JSON.parse(localStorage.getItem('cf2500-garden-v1')||'{}').entries||{};
  for(const [day,e] of Object.entries(entries)){
    if(day<today() && e.solved+e.ac+e.upsolve>0)localStorage.setItem(prefix+day,'1');
  }
  localStorage.setItem('cr7-attendance-imported','1');
}
export function streakAt(day){
  let cursor=attended(day)?day:shift(day,-1),days=0;
  while(attended(cursor)){days++;cursor=shift(cursor,-1);}
  return days;
}
const dialog=document.createElement('dialog');
dialog.className='attendance';
dialog.setAttribute('aria-labelledby','arrival-title');
dialog.innerHTML='<small class="overline">CR7 CODE · ĐIỂM DANH</small><div class="arrival-count" aria-hidden="true"></div><h2 id="arrival-title"></h2><p aria-live="polite"></p><button type="button" class="primary"></button>';
document.body.append(dialog);
const count=dialog.querySelector('.arrival-count'), title=dialog.querySelector('h2'), message=dialog.querySelector('p'), button=dialog.querySelector('button');
let shown='',won=false;
function refresh(){
  const day=today();
  if(attended(day)){if(dialog.open&&(!won||shown!==day))dialog.close();return;}
  if(shown===day&&dialog.open)return;
  shown=day;won=false;dialog.classList.remove('won');
  const next=streakAt(day)+1;
  count.textContent=next;title.textContent='Sẵn sàng vào sân?';
  message.textContent='Điểm danh để nối chuỗi hôm nay.';button.textContent='Chiến ngày '+next;
  if(!dialog.open)dialog.showModal();
}
button.onclick=()=>{
  if(shown!==today()){refresh();return;}
  if(won||attended(shown)){dialog.close();return;}
  localStorage.setItem(prefix+shown,'1');won=true;
  const days=streakAt(shown);
  count.textContent=days;title.textContent='Chuỗi '+days+' ngày!';
  message.textContent=days%10===0&&days<=100?'Chúc mừng! Rồng của con vừa tiến hóa.':'Chúc mừng con đã có mặt hôm nay!';
  button.textContent='Vào sân';dialog.classList.add('won');
  window.dispatchEvent(new Event('cr7-attended'));
};
window.addEventListener('storage',e=>{if(e.key?.startsWith(prefix)){refresh();window.dispatchEvent(new Event('cr7-attended'));}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
let observed=today();setInterval(()=>{const day=today();if(day!==observed){observed=day;refresh();}},10000);
refresh();