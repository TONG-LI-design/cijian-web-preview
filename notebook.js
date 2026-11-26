import {createArt} from './art.js';
import {id,calendar,dayKey} from './domain.js';
import {modal,closeModal,esc,toast,picture,guarded} from './ui.js';
import {imageData} from './media.js';
export function openEditor(root,book,callbacks){
 let pageIndex=-1,mode='select',selected=null,dirty=false,color='#66597d',penWidth=3,disposed=false;
 const page=()=>book.pages[pageIndex];
 const mark=()=>{dirty=true;const status=root.querySelector('#save-state');if(status)status.textContent='有未保存的修改';};
 const save=async()=>{book.updated=new Date().toISOString();await callbacks.onSave(structuredClone(book));dirty=false;root.querySelector('#save-state').textContent='已保存在本机';toast('纸页已保存');};
 const exit=()=>{if(dirty&&!confirm('纸页还未保存，确定放弃本次修改吗？'))return;disposed=true;callbacks.onExit();};
 function draw(){
 if(pageIndex===-1){drawCalendar();return;}
 root.innerHTML='<div class="page-editor"><header><button class="icon-btn" id="editor-back" aria-label="返回画册">‹</button><div class="flex1"><h2 style="font-size:18px">'+esc(book.name)+'</h2><p id="save-state">'+(dirty?'有未保存的修改':'已保存在本机')+'</p></div><button class="primary" id="save-book">保存</button></header><div class="toolbar" aria-label="纸页工具"><button data-tool="select" class="'+(mode==='select'?'active':'')+'">选择</button><button data-tool="text">文字</button><button data-tool="draw" class="'+(mode==='draw'?'active':'')+'">手绘</button><button data-tool="image">图片</button>'+(callbacks.ai?'<button data-tool="ai">AI 画 · 演示</button>':'')+'<button data-tool="undo">撤销笔画</button></div><div class="editor-settings">'+(mode==='draw'?'<label>笔色 <input id="pen-color" type="color" value="'+color+'"></label><label>粗细 <input id="pen-width" type="range" min="1" max="12" value="'+penWidth+'"></label>':'<span class="hint">选择素材后可拖动位置、缩放或编辑文字</span>')+'</div><div class="paper" id="paper" aria-label="手账纸页"><canvas id="draw-canvas" width="750" height="1000" aria-label="手绘画布"></canvas><div id="layers"></div></div><div id="layer-tools"></div><div class="row between" style="margin-top:16px"><button class="icon-btn" id="prev-page" aria-label="上一页" '+(pageIndex===-1?'disabled':'')+'>‹</button><span class="hint">第 '+(pageIndex+1)+' / '+book.pages.length+' 页</span><button class="icon-btn" id="next-page" aria-label="下一页" '+(pageIndex===book.pages.length-1?'disabled':'')+'>›</button><button class="secondary" id="new-page">＋ 新页</button></div><div class="row between section"><button class="link" id="book-settings">手账名称与封面</button><button class="link" id="delete-page">删除此页</button></div><input type="file" accept="image/*" id="page-photo" hidden></div>';
 root.querySelector('#editor-back').onclick=exit;
 root.querySelector('#save-book').onclick=()=>guarded(save);
 root.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>guarded(()=>tool(b.dataset.tool)));
 root.querySelector('#prev-page').onclick=()=>{pageIndex--;selected=null;draw();};
 root.querySelector('#next-page').onclick=()=>{pageIndex++;selected=null;draw();};
 root.querySelector('#new-page').onclick=()=>{book.pages.push({id:id(),layers:[],strokes:[]});pageIndex=book.pages.length-1;selected=null;mark();draw();};
 root.querySelector('#page-photo').onchange=e=>guarded(async()=>{const file=e.target.files[0];if(!file)return;addLayer({type:'image',src:await imageData(file)});});
 root.querySelector('#delete-page').onclick=()=>{if(book.pages.length===1)return toast('保留至少一页，可以删除素材或撤销笔画');if(confirm('删除当前整页？保存后无法恢复。')){book.pages.splice(pageIndex,1);pageIndex=Math.max(0,pageIndex-1);selected=null;mark();draw();}};
 root.querySelector('#book-settings').onclick=bookSettings;
 if(mode==='draw'){root.querySelector('#pen-color').oninput=e=>color=e.target.value;root.querySelector('#pen-width').oninput=e=>penWidth=+e.target.value;}
 renderLayers();paint();bindDrawing();
 }
 function addLayer(data){const layer={id:id(),x:15,y:15,w:55,...data};page().layers.push(layer);selected=layer.id;mode='select';mark();draw();}
 function renderLayers(){
 const host=root.querySelector('#layers');host.innerHTML=page().layers.map(l=>'<div class="paper-layer '+l.type+' '+(selected===l.id?'selected':'')+'" data-layer="'+l.id+'" style="left:'+l.x+'%;top:'+l.y+'%;width:'+l.w+'%;'+(mode==='draw'?'pointer-events:none;':'')+'">'+(l.type==='image'?'<img src="'+esc(l.src)+'" alt="我的纸页图片">':esc(l.text))+'</div>').join('');
 root.querySelectorAll('[data-layer]').forEach(el=>{
  el.onpointerdown=e=>{if(mode==='draw')return;e.preventDefault();const l=page().layers.find(l=>l.id===el.dataset.layer);selected=l.id;root.querySelectorAll('[data-layer]').forEach(x=>x.classList.toggle('selected',x===el));layerTools();el.setPointerCapture(e.pointerId);const rect=root.querySelector('#paper').getBoundingClientRect(),start={x:e.clientX,y:e.clientY,lx:l.x,ly:l.y};el.onpointermove=ev=>{const height=el.getBoundingClientRect().height/rect.height*100;l.x=Math.max(0,Math.min(100-l.w,start.lx+(ev.clientX-start.x)/rect.width*100));l.y=Math.max(0,Math.min(Math.max(0,100-height),start.ly+(ev.clientY-start.y)/rect.height*100));el.style.left=l.x+'%';el.style.top=l.y+'%';mark();};el.onpointerup=()=>{el.onpointermove=null;};el.onpointercancel=()=>{el.onpointermove=null;};};
  el.ondblclick=()=>{const l=page().layers.find(l=>l.id===el.dataset.layer);if(l.type==='text')editText(l);};
 });layerTools();
 }
 function layerTools(){
 const host=root.querySelector('#layer-tools'),l=page().layers.find(l=>l.id===selected);
 if(!l||mode==='draw'){host.innerHTML='';return;}
 host.innerHTML='<div class="layer-tools"><label for="layer-size">素材宽度</label><input id="layer-size" type="range" min="15" max="95" value="'+l.w+'"><div class="row">'+(l.type==='text'?'<button class="secondary flex1" id="edit-text">编辑文字</button>':'')+'<button class="secondary flex1" id="delete-layer">删除此素材</button></div></div>';
 host.querySelector('#layer-size').oninput=e=>{l.w=+e.target.value;l.x=Math.min(l.x,100-l.w);const el=root.querySelector('[data-layer="'+l.id+'"]');el.style.width=l.w+'%';el.style.left=l.x+'%';mark();};
 host.querySelector('#delete-layer').onclick=()=>{page().layers=page().layers.filter(x=>x.id!==l.id);selected=null;mark();renderLayers();};
 const edit=host.querySelector('#edit-text');if(edit)edit.onclick=()=>editText(l);
 }
 function editText(layer=null){modal(layer?'编辑纸页文字':'写下此刻','<form id="text-form"><label for="page-text">写下此刻</label><textarea id="page-text" required maxlength="500" placeholder="不需要完整，也不需要漂亮。">'+esc(layer?.text||'')+'</textarea><div class="actions"><button class="primary">'+(layer?'更新文字':'加入纸页')+'</button></div></form>',d=>d.querySelector('form').onsubmit=e=>{e.preventDefault();const text=d.querySelector('textarea').value.trim();if(!text)return;closeModal(true);if(layer){layer.text=text;mark();renderLayers();}else addLayer({type:'text',text});});}
 function paint(){
 const c=root.querySelector('#draw-canvas'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.lineCap='round';ctx.lineJoin='round';
 for(const stroke of page().strokes){ctx.strokeStyle=stroke.color;ctx.fillStyle=stroke.color;ctx.lineWidth=stroke.width*2;ctx.beginPath();stroke.points.forEach((p,i)=>i?ctx.lineTo(p[0]*750,p[1]*1000):ctx.moveTo(p[0]*750,p[1]*1000));if(stroke.points.length===1){ctx.arc(stroke.points[0][0]*750,stroke.points[0][1]*1000,stroke.width,0,Math.PI*2);ctx.fill();}else ctx.stroke();}
 }
 function bindDrawing(){
 const c=root.querySelector('#draw-canvas');c.style.zIndex=mode==='draw'?2:0;let current=null;
 const point=e=>{const r=c.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];};
 let swipeX=null;c.onpointerdown=e=>{if(mode!=='draw'){swipeX=e.clientX;return;}e.preventDefault();c.setPointerCapture(e.pointerId);current={color,width:penWidth,points:[point(e)]};page().strokes.push(current);mark();paint();};
 c.onpointermove=e=>{if(!current)return;current.points.push(point(e));paint();};
 c.onpointerup=e=>{if(mode!=='draw'&&swipeX!==null){const dx=e.clientX-swipeX;if(dx < -45 && pageIndex<book.pages.length-1){pageIndex++;draw();}else if(dx>45){pageIndex--;draw();}swipeX=null;}current=null;};c.onpointercancel=()=>{current=null;swipeX=null;};
 }
 function tool(key){if(pageIndex===-1){pageIndex=0;draw();}if(key==='text')return editText();if(key==='image')return root.querySelector('#page-photo').click();if(key==='ai')return aiDemo();if(key==='undo'){if(page().strokes.length){page().strokes.pop();mark();paint();}return;}mode=key;draw();}
 function aiDemo(){createArt({ai:callbacks.ai,onInsert:src=>addLayer({type:'image',src})});}
 function bookSettings(){editCover(book,()=>{mark();draw();},async()=>{await callbacks.onDelete();disposed=true;});}
 function drawCalendar(){
 const date=new Date(book.createdAt||book.updated),days=calendar(date.getFullYear(),date.getMonth());
 root.innerHTML=`<div class="page-editor"><header><button class="icon-btn" id="editor-back" aria-label="返回画册">‹</button><div class="flex1"><h2>${esc(book.name)}</h2><p id="save-state">${dirty?'有未保存的修改':'已保存在本机'}</p></div><button class="primary" id="save-book">保存</button></header><div class="toolbar"><button data-tool="text">文字</button><button data-tool="draw">手绘</button><button data-tool="image">图片</button>${callbacks.ai?'<button data-tool="ai">AI 画 · 演示</button>':''}</div><div class="paper calendar-paper"><h3>${date.getFullYear()}年${date.getMonth()+1}月</h3><div class="notebook-calendar">${['一','二','三','四','五','六','日'].map(d=>'<span>'+d+'</span>').join('')}${days.map(d=>{if(!d)return '<span></span>';const item=(callbacks.records||[]).find(r=>r.day===d);return `<button data-book-day="${d}"><small>${Number(d.slice(-2))}</small>${item?picture('mood-'+String(item.mood+1).padStart(2,'0')+'.png'):''}</button>`;}).join('')}</div><div class="paper-foot">CIJIAN <span>第 1 页</span></div></div><div class="row between"><button class="icon-btn" disabled aria-label="上一页">‹</button><span class="hint">第 1 / ${book.pages.length+1} 页</span><button class="icon-btn" id="next-page" aria-label="下一页">›</button><button class="secondary" id="new-page">＋ 新页</button></div><button class="link wide" id="book-settings">手账名称与封面</button></div>`;
 root.querySelector('#editor-back').onclick=exit;root.querySelector('#save-book').onclick=()=>guarded(save);root.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>guarded(()=>tool(b.dataset.tool)));root.querySelector('#next-page').onclick=()=>{pageIndex=0;draw();};root.querySelector('#new-page').onclick=()=>{book.pages.push({id:id(),layers:[],strokes:[]});pageIndex=book.pages.length-1;mark();draw();};root.querySelector('#book-settings').onclick=bookSettings;root.querySelectorAll('[data-book-day]').forEach(b=>b.onclick=()=>callbacks.onDay?.(b.dataset.bookDay));
 const paper=root.querySelector('.paper');let sx=0;paper.onpointerdown=e=>sx=e.clientX;paper.onpointerup=e=>{if(sx-e.clientX>45){pageIndex=0;draw();}};
 }
 draw();return {dirty:()=>!disposed&&dirty};
}
export const coverColors=[['#c4b8d6','雾紫'],['#a6c2b0','鼠尾草'],['#dbb392','暖杏'],['#82adc7','海盐蓝'],['#db9ead','樱花粉'],['#e3bf61','奶油黄'],['#575c63','石墨灰'],['#a88063','奶茶棕']];
export function editCover(book,onChange,onDelete){let photo=book.coverPhoto||null;
 modal('手账设置',`<form id="edit-book-form"><label for="edit-book-name">手账名称</label><input id="edit-book-name" value="${esc(book.name)}" maxlength="24" required><label for="edit-book-color">封面颜色</label><select id="edit-book-color">${coverColors.map(([v,t])=>`<option value="${v}" ${book.color===v?'selected':''}>${t}</option>`).join('')}</select><label for="edit-pattern">封面图案</label><select id="edit-pattern">${[['solid','纯色'],['stripes','条纹'],['dots','波点'],['photo','自定义照片']].map(([v,t])=>`<option value="${v}" ${(book.coverPattern||'solid')===v?'selected':''}>${t}</option>`).join('')}</select><label for="cover-photo">封面照片</label><input id="cover-photo" type="file" accept="image/*"><div class="actions"><button class="primary">应用修改</button></div></form><button class="danger wide" id="delete-book" style="margin-top:15px">永久删除整本手账</button>`,d=>{
 d.querySelector('#cover-photo').onchange=e=>guarded(async()=>{if(e.target.files[0]){photo=await imageData(e.target.files[0]);d.querySelector('#edit-pattern').value='photo';}});
 d.querySelector('form').onsubmit=e=>{e.preventDefault();guarded(async()=>{const name=d.querySelector('#edit-book-name').value.trim();if(!name)return;const pattern=d.querySelector('#edit-pattern').value;if(pattern==='photo'&&!photo)return toast('请先选择一张封面照片');Object.assign(book,{name,color:d.querySelector('#edit-book-color').value,coverPattern:pattern,coverPhoto:photo});closeModal(true);await onChange();});};
 d.querySelector('#delete-book').onclick=()=>guarded(async()=>{if(!confirm('永久删除整本手账及所有纸页？此操作无法恢复。'))return;await onDelete();closeModal(true);});});}
