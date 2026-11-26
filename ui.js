import {escapeHTML as esc,moods} from './domain.js';
export {esc};
export const asset=n=>'./assets/'+(n==='AppIcon.png'?n:n.replace(/\.png$/,'.webp'));
export const picture=(name,alt='',cls='')=>'<img class="'+cls+'" src="'+asset(name)+'" alt="'+esc(alt)+'">';
export function moodButtons(selected,prefix='mood'){return moods.map((m,i)=>'<button type="button" class="mood '+(i===selected?'active':'')+'" data-'+prefix+'="'+i+'" aria-label="'+m+'" aria-pressed="'+(i===selected)+'">'+picture('mood-'+String(i+1).padStart(2,'0')+'.png')+'<span>'+m+'</span></button>').join('');}
export const marble=m=>picture('marble-'+String(m+1).padStart(2,'0')+'.png',moods[m]);
let toastTimer,cleanup=null,canClose=null,previousFocus;
const dialog=document.getElementById('modal');
export function toast(text){const node=document.getElementById('toast');node.textContent=text;node.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),3300);}
export function closeModal(force=false){if(!force&&canClose&&!canClose())return false;cleanup?.();cleanup=null;canClose=null;dialog.close();dialog.innerHTML='';previousFocus?.focus?.();return true;}
export function modal(title,body,setup=()=>{},options={}){
 if(dialog.open)closeModal(true);
 previousFocus=document.activeElement;
 dialog.innerHTML='<header><h2 id="modal-title">'+esc(title)+'</h2><button type="button" class="icon-btn" aria-label="关闭" id="modal-close">×</button></header>'+body;
 cleanup=options.cleanup;canClose=options.canClose;
 dialog.querySelector('#modal-close').onclick=()=>closeModal();
 dialog.showModal();setup(dialog);
}
dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal();});
export const dateText=r=>new Date(r.createdAt).toLocaleString('zh-CN',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});
export function empty(title,text){return '<div class="empty">'+picture('brand-tent-shared.png')+'<strong>'+esc(title)+'</strong><p>'+esc(text)+'</p></div>';}
export async function guarded(fn){try{return await fn();}catch(e){console.error(e);toast(e.name==='NotAllowedError'?'未获得麦克风权限，可以选择上传音频':e.message||'操作未完成，请重试');}}

// Native-style navigation stays inside the application viewport, unlike a dialog.
const pages=[];
export const hasPages=()=>pages.length>0;
export async function popPage(){const page=pages.at(-1);if(!page||page.leaving)return;page.leaving=true;try{await page.onBack?.();}catch(e){page.leaving=false;throw e;}page.cleanup?.();page.node.remove();pages.pop();const previous=pages.at(-1);if(previous)previous.node.hidden=false;document.querySelector('#app').hidden=!!previous;document.querySelector('#nav').hidden=previous?.hideNav??false;window.scrollTo(0,page.scroll);}
export function clearPages(){for(const page of pages){page.cleanup?.();page.node.remove();}pages.length=0;document.querySelector('#app').hidden=false;}
export function pushPage(title,body,setup=()=>{},options={}){const current=pages.at(-1);if(current)current.node.hidden=true;const node=document.createElement('section');node.className='subpage';node.innerHTML=`<header class="subpage-header"><button class="subpage-back" aria-label="返回">‹ <span>返回</span></button><h1>${esc(title)}</h1></header><div class="subpage-body">${body}</div>`;const page={node,hideNav:options.hideNav??true,cleanup:options.cleanup,onBack:options.onBack,scroll:window.scrollY};pages.push(page);document.querySelector('#shell').append(node);document.querySelector('#app').hidden=true;document.querySelector('#nav').hidden=page.hideNav;node.querySelector('.subpage-back').onclick=()=>guarded(popPage);window.scrollTo(0,0);setup(node);}
function alignSheet(){const rect=document.querySelector('#shell').getBoundingClientRect();document.documentElement.style.setProperty('--sheet-left',rect.left+'px');document.documentElement.style.setProperty('--sheet-width',rect.width+'px');}
new ResizeObserver(alignSheet).observe(document.querySelector('#shell'));window.addEventListener('resize',alignSheet);alignSheet();
