const forms = ['Trứng rồng','Rồng con','Rồng lá','Rồng nước','Rồng gió','Rồng băng','Rồng lửa','Rồng sấm','Rồng tinh tú','Rồng hoàng kim','Rồng thiên hà'];
const colors = ['#ffe2ae','#a0efb5','#83da74','#62d2ee','#94e2cb','#b4edff','#ff946f','#d4afff','#bdafff','#ffd06a','#d4a5ff'];
const topics = ['sắp xếp','tìm kiếm nhị phân','tổng tiền tố','tham lam','hai con trỏ','cửa sổ trượt'];
export function stage(days){return Math.min(10,Math.floor(days/10));}
export function missions(day, entry={}, chain=0){
  const d=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
  const goal=2+d%3;
  return [
    ['warm','Khởi động · giải 1 bài',entry.solved||0,1,2],
    ['ac','Đạt '+goal+' AC',entry.ac||0,goal,goal+2],
    ['review','Upsolve 1 bài',entry.upsolve||0,1,3],
    ['volume','Giải '+(goal+2)+' bài',entry.solved||0,goal+2,goal+4],
    ['topic','Giải liên tiếp 5 bài '+topics[d%topics.length],chain,5,10]
  ];
}
export function rewardKey(day,id){return 'cr7-quest:'+day+':'+id;}
export function rewardTotal(){let sum=0;for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key?.startsWith('cr7-quest:'))sum+=Number(localStorage.getItem(key))||0;}return sum;}
export function grant(day,rows){for(const [id,,done,target,coins] of rows){if(done>=target)localStorage.setItem(rewardKey(day,id),String(coins));}}
export function dragon(days){
 const level=stage(days), canvas=document.getElementById('dragon-art'), ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,32,28);ctx.fillStyle=colors[level];
 const rect=(x,y,w,h)=>ctx.fillRect(x,y,w,h);
 if(!level){[[14,6,5,2],[12,8,9,3],[10,11,13,5],[9,16,15,6],[11,22,11,2]].forEach(a=>rect(...a));ctx.fillStyle='#c69165';rect(13,16,3,2);rect(16,18,3,2);}
 else{
 rect(7,17,14,6);rect(17,10,7,10);rect(21,13,7,4);rect(7,22,3,3);rect(17,22,3,3);rect(4,16,5,4);rect(2,14,3,3);
 rect(18,9-Math.min(4,level),2,5);if(level>=3)rect(22,6,2,5);
 ctx.fillStyle=colors[level];for(let i=0;i<Math.min(10,level+2);i++){rect(13-i,15-i,2,3+i%4);}
 ctx.fillStyle='#162232';rect(22,12,2,2);
 if(level>=6){ctx.fillStyle=level===10?'#e5c7ff':'#ffd679';rect(28,12,2,2);rect(30,10,2,2);}
 }
 document.getElementById('dragon-name').textContent=forms[level];
 document.getElementById('dragon-note').textContent=days+' ngày · '+(level===10?'Đã đạt hình thái cuối':'Còn '+((level+1)*10-days)+' ngày tới '+forms[level+1]);
}