export const moods=['开心','无聊','愤怒','焦虑','厌恶','难过','害怕','说不清','尴尬'];
export const id=()=>crypto.randomUUID();
export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function makeRecord(input,now=new Date()){
 if(!Number.isInteger(input.mood)||input.mood<0||input.mood>8)throw Error('请选择一种情绪');
 if(input.type==='voice'&&!input.audio?.size)throw Error('请先录音或上传音频');
 return {...input,id:id(),createdAt:now.toISOString(),day:dayKey(now),type:input.type||'mood',note:input.note||'',deletedAt:null};
}
export function summarize(rows){const active=rows.filter(r=>!r.deletedAt);return {total:active.length,days:new Set(active.map(r=>r.day)).size,moods:moods.map((_,i)=>active.filter(r=>r.mood===i).length)};}
export function calendar(year,month){const first=new Date(year,month,1);return [...Array((first.getDay()+6)%7).fill(null),...Array.from({length:new Date(year,month+1,0).getDate()},(_,i)=>dayKey(new Date(year,month,i+1)))];}
export function elapsed(timer,now=performance.now()){const e=timer.accumulated+(timer.running?(now-timer.started)/1000:0);return timer.target?Math.min(e,timer.target):e;}
export const escapeHTML=(value='')=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const clock=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
