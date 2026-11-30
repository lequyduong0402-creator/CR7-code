const el=id=>document.getElementById(id);
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function api(method,h,extra=''){
 const url='https://codeforces.com/api/'+method+'?handle='+encodeURIComponent(h)+extra;
 const res=await fetch(url,{signal:AbortSignal.timeout(17000)});
 if(!res.ok)throw Error('HTTP '+res.status);
 const body=await res.json();if(body.status!=='OK')throw Error(body.comment||'API chưa trả dữ liệu');
 return body.result;
}
export function summarize(submissions,ratings){
 const problems=new Map();
 for(const s of submissions){if(!s.verdict||s.verdict==='TESTING')continue;const p=s.problem,key=[p.contestId??s.contestId??p.problemsetName,p.index,p.name].join('/');const row=problems.get(key)??{tags:p.tags??[],tries:0,ac:false};row.tries++;row.ac ||= s.verdict==='OK';problems.set(key,row);}
 const topics=new Map();let solved=0,attempts=0;
 for(const p of problems.values()){solved+=Number(p.ac);attempts+=p.tries;for(const t of p.tags){const v=topics.get(t)??{tag:t,problems:0,open:0,tries:0};v.problems++;v.open+=Number(!p.ac);v.tries+=p.tries;topics.set(t,v);}}
 return {attempts,solved,problems:problems.size,topics:[...topics.values()].sort((a,b)=>b.open-a.open||b.tries-a.tries).slice(0,10),contests:ratings.slice(-8).reverse().map(r=>({contest:r.contestName,rank:r.rank,rating:r.newRating,delta:r.newRating-r.oldRating}))};
}
function table(node,headers,rows){node.replaceChildren();const t=document.createElement('table');for(const [i,row] of [headers,...rows].entries()){const tr=t.insertRow();for(const value of row){const cell=document.createElement(i?'td':'th');cell.textContent=value;tr.append(cell)}}node.append(t);}
let brief='';
el('handle').value=localStorage.getItem('cr7-handle')||'';
el('connect').onsubmit=async e=>{e.preventDefault();const btn=e.target.querySelector('button');btn.disabled=true;el('report').hidden=true;const h=el('handle').value.trim();el('statusText').textContent='Đang đọc Codeforces…';try{
 const subs=await api('user.status',h,'&from=1&count=1000');await pause(2200);const ratings=await api('user.rating',h);
 const data=summarize(subs,ratings);localStorage.setItem('cr7-handle',h);
 el('totals').textContent=h+' · '+data.attempts+' lượt nộp đã chấm · '+data.problems+' bài đã thử · '+data.solved+' bài có AC trong mẫu · '+ratings.length+' contest rated.';
 table(el('contests'),['Contest','Hạng','Rating','Thay đổi'],data.contests.map(r=>[r.contest,r.rank,r.rating,r.delta]));
 table(el('topics'),['Tag','Bài đã thử','Chưa AC','Lượt nộp'],data.topics.map(t=>[t.tag,t.problems,t.open,t.tries]));
 brief='Hãy làm huấn luyện viên Codeforces và phân tích bằng tiếng Việt cho '+h+', mục tiêu 2500. Dữ liệu gồm tối đa 1000 lượt nộp gần nhất và 8 contest rated gần nhất. Phân tích xu hướng rating và hạng, số lần thử, giới hạn mẫu, chọn 2 chủ đề cần luyện lại và lập kế hoạch 7 ngày. Tránh suy diễn từ tag ít bài. Dữ liệu: '+JSON.stringify(data);
 el('report').hidden=false;el('statusText').textContent='Đã cập nhật.';
 }catch(error){el('statusText').textContent='Chưa lấy được dữ liệu. Kiểm tra handle hoặc thử lại khi Codeforces sẵn sàng. '+error.message;}finally{btn.disabled=false;}};
el('coach').onclick=()=>window.open('https://chatgpt.com/?q='+encodeURIComponent(brief),'_blank','noopener,noreferrer');
