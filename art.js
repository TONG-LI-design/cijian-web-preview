import {id,dayKey} from './domain.js';
import {modal,closeModal,esc,toast,guarded,dateText,empty} from './ui.js';
import {imageData} from './media.js';
import * as db from './db.js';
export const artRow=r=>'<button class="record-row" data-art="'+r.id+'"><img src="'+esc(r.result||r.original)+'" alt=""><span class="copy"><strong>'+(r.type==='ai'?'AI 演示版本':'手绘原画')+' · '+esc(r.prompt||'画下此刻')+'</strong><small>'+dateText(r)+'</small></span><span aria-hidden="true">›</span></button>';
export function artGallery(rows){return '<section class="section"><div class="section-head"><h2>我的画作</h2><span class="hint">'+rows.length+' 条创作记录</span></div>'+rows.map(artRow).join('')+(!rows.length?empty('留住自己的笔触','手绘原画和 AI 延展的每个版本都可以在这里找到。'):'')+'</section>';}
export function createArt(options={},seed=null){
 const draft={workId:seed?.workId||id(),original:seed?.original||null,reference:seed?.reference||null,prompt:seed?.prompt||'',style:seed?.style||'柔和水彩'};
 let strokes=[],changed=false,drawColor='#66597d';
 const done=async r=>{await db.put('artworks',r);await options.onChange?.();detailArt(r.id,options);};
 function paintScreen(){
 modal('画下此刻','<p class="hint">先自由画一画。可以只保存原画，也可以选择 AI 延展。</p><canvas id="art-canvas" width="600" height="600" aria-label="自由手绘画板"></canvas><div class="row between"><label for="art-color">画笔颜色</label><input id="art-color" type="color" value="'+drawColor+'"><button class="link" id="art-undo">撤销</button><button class="link" id="art-clear">清空</button></div><div class="actions"><button class="secondary" id="art-save-original">保存原画</button>'+(options.ai===false?'':'<button class="primary" id="art-next">用 AI 延展</button>')+'</div>',d=>{
 const c=d.querySelector('canvas'),ctx=c.getContext('2d');let base=null,line=null;
 function paint(){ctx.fillStyle='#fffaf0';ctx.fillRect(0,0,600,600);if(base)ctx.drawImage(base,0,0,600,600);ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';for(const s of strokes){ctx.strokeStyle=s.color;ctx.beginPath();s.points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();}}
 if(draft.original){const img=new Image();img.onload=()=>{base=img;paint();};img.src=draft.original;}paint();
 const point=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width*600,(e.clientY-r.top)/r.height*600];};
 c.onpointerdown=e=>{e.preventDefault();c.setPointerCapture(e.pointerId);line={color:drawColor,points:[point(e)]};strokes.push(line);changed=true;};
 c.onpointermove=e=>{if(line){line.points.push(point(e));paint();}};c.onpointerup=c.onpointercancel=()=>{line=null;};
 d.querySelector('#art-color').oninput=e=>drawColor=e.target.value;
 d.querySelector('#art-undo').onclick=()=>{strokes.pop();paint();};
 d.querySelector('#art-clear').onclick=()=>{if(confirm('清空这张画板？')){base=null;draft.original=null;strokes=[];changed=true;paint();}};
 const capture=()=>{if(!strokes.length&&!draft.original)throw Error('先在画板上留下几笔吧');draft.original=c.toDataURL('image/png');strokes=[];};
 d.querySelector('#art-save-original').onclick=()=>guarded(async()=>{capture();const r={id:id(),...structuredClone(draft),type:'original',result:null,createdAt:new Date().toISOString(),day:dayKey()};await done(r);});
 const next=d.querySelector('#art-next');if(next)next.onclick=()=>guarded(()=>{capture();configScreen();});
 },{canClose:()=>!changed||confirm('当前画作还未保存，确定退出吗？')});
 }
 function configScreen(){
 modal('AI 延展 · 演示','<span class="badge">固定样例 · 未连接生图服务</span><p style="margin-top:12px">本版演示生成与版本回看流程。原图、参考图和描述词只保存在本机，图片结果不会根据输入变化。</p><img class="art-original-thumb" src="'+esc(draft.original)+'" alt="本次手绘原图"><label for="art-reference">参考图（可选）</label><input type="file" accept="image/*" id="art-reference"><div id="art-ref-preview">'+(draft.reference?'<img class="art-original-thumb" src="'+esc(draft.reference)+'" alt="参考图"><button class="link" id="remove-reference">移除参考图</button>':'')+'</div><label for="art-style">风格</label><select id="art-style">'+['柔和水彩','温暖蜡笔','梦境插画','不指定'].map(s=>'<option '+(s===draft.style?'selected':'')+'>'+s+'</option>').join('')+'</select><label for="art-prompt">描述词</label><textarea id="art-prompt" maxlength="1000" placeholder="描绘你想象中的画面…">'+esc(draft.prompt)+'</textarea><div class="actions"><button class="secondary" id="back-art">返回画板</button><button class="primary" id="generate-art">生成演示版本</button></div>',d=>{
 const read=()=>{draft.prompt=d.querySelector('#art-prompt').value.trim();draft.style=d.querySelector('#art-style').value;};
 const bindRemove=()=>{const b=d.querySelector('#remove-reference');if(b)b.onclick=()=>{draft.reference=null;d.querySelector('#art-ref-preview').innerHTML='';d.querySelector('#art-reference').value='';};};bindRemove();
 d.querySelector('#art-reference').onchange=e=>guarded(async()=>{const f=e.target.files[0];if(!f)return;draft.reference=await imageData(f);d.querySelector('#art-ref-preview').innerHTML='<img class="art-original-thumb" src="'+esc(draft.reference)+'" alt="参考图"><button class="link" id="remove-reference">移除参考图</button>';bindRemove();});
 d.querySelector('#back-art').onclick=()=>{read();paintScreen();};
 d.querySelector('#generate-art').onclick=()=>guarded(async()=>{read();const b=d.querySelector('#generate-art');b.disabled=true;try{await done({id:id(),...structuredClone(draft),type:'ai',demo:true,result:'./assets/sample.jpg',createdAt:new Date().toISOString(),day:dayKey()});toast('演示版本及创作输入已保存到历史');}catch(e){b.disabled=false;throw e;}});
 },{canClose:()=>confirm('输入尚未生成并保存，确定退出吗？原有历史版本不会改变。')});
 }
 if(seed)configScreen();else paintScreen();
}
export async function detailArt(recordId,options={}){
 const all=await db.all('artworks'),r=all.find(r=>r.id===recordId);if(!r)return;const versions=all.filter(v=>v.workId===r.workId).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 modal('创作详情','<p class="hint">'+dateText(r)+' · '+(r.type==='ai'?'AI 演示版本':'手绘原画')+'</p><img class="art-result" src="'+esc(r.result||r.original)+'" alt="当前作品"><div class="chips">'+versions.map((v,i)=>'<button class="chip '+(v.id===r.id?'active':'')+'" data-version="'+v.id+'">版本 '+(i+1)+'</button>').join('')+'</div><h3 class="section">当次创作输入</h3><div class="art-inputs"><div><p>手绘原图</p><img data-input-image src="'+esc(r.original)+'" alt="当次手绘原图"></div><div><p>参考图</p>'+(r.reference?'<img data-input-image src="'+esc(r.reference)+'" alt="当次参考图">':'<p class="hint">未使用参考图</p>')+'</div></div>'+(r.type==='ai'?'<p class="hint">风格：'+esc(r.style)+'</p><h3>当时的描述词</h3><p class="art-prompt">'+esc(r.prompt||'未输入描述词')+'</p><p class="hint">这是固定演示作品，未进行真实 AI 推理。各版本保留独立输入快照。</p>':'')+'<div class="actions">'+(options.ai===false?'':'<button class="secondary" id="art-regenerate">'+(r.type==='ai'?'再次生成':'用 AI 延展')+'</button>')+'<button class="primary" id="art-insert">放入手账</button></div><button class="link wide" id="delete-art">永久删除此版本</button>',d=>{
 d.querySelectorAll('[data-version]').forEach(b=>b.onclick=()=>guarded(()=>detailArt(b.dataset.version,options)));
 const regen=d.querySelector('#art-regenerate');if(regen)regen.onclick=()=>createArt(options,r);
 d.querySelector('#delete-art').onclick=()=>guarded(async()=>{if(!confirm('删除此版本和它保存的输入？其他历史版本与手账中已放入的图片会保留。'))return;await db.remove('artworks',r.id);closeModal(true);await options.onChange?.();});
 d.querySelector('#art-insert').onclick=()=>guarded(async()=>{if(options.onInsert){options.onInsert(r.result||r.original);closeModal(true);return;}const books=await db.all('books');if(!books.length)return toast('请先在心象画册里新建一本手账');modal('选择一本手账',books.map(b=>'<button class="record-row" data-target-book="'+b.id+'">'+esc(b.name)+'</button>').join(''),d=>d.querySelectorAll('[data-target-book]').forEach(b=>b.onclick=()=>guarded(async()=>{const book=books.find(x=>x.id===b.dataset.targetBook);book.pages.push({id:id(),strokes:[],layers:[{id:id(),type:'image',src:r.result||r.original,x:10,y:10,w:80}]});book.updated=new Date().toISOString();await db.put('books',book);closeModal(true);await options.onChange?.();toast('已放入手账的新纸页');})));});
 });
}
