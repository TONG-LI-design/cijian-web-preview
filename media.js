let ambient=null,ambientKind=null,remaining=0,played=0,lastTick=0,timer=null,endCallback=()=>{};
export const noiseState=()=>({playing:!!ambient&&!ambient.paused,remaining,seconds:played,kind:ambientKind});
function countTime(){const now=performance.now();if(ambient&&!ambient.paused){const delta=(now-lastTick)/1000;played+=delta;if(remaining>0){remaining=Math.max(0,remaining-delta);if(!remaining){ambient.pause();endCallback();}}}lastTick=now;}
export async function startNoise(kind,volume=.22,seconds=0,onEnd=()=>{}){
 stopNoise();const file=({rain:'rain',eaves:'rain',ocean:'ocean',stream:'ocean',forest:'forest',wind:'forest'})[kind];
 if(!file)throw Error('没有找到这段环境声');
 ambient=new Audio(new URL('./audio/'+file+'.wav',import.meta.url).href);ambient.loop=true;ambient.volume=volume;ambientKind=kind;remaining=seconds;endCallback=onEnd;
 try{await ambient.play();}catch(e){stopNoise();throw Error('声音未能播放，请再次点击，或用 Safari / Chrome 打开');}
 lastTick=performance.now();timer=setInterval(countTime,250);
}
export function pauseNoise(){countTime();ambient?.pause();}
export async function resumeNoise(){if(!ambient)return;lastTick=performance.now();await ambient.play();}
export function timeNoise(seconds,onEnd){countTime();remaining=seconds;if(onEnd)endCallback=onEnd;}
export function volumeNoise(value){if(ambient)ambient.volume=value;}
export function stopNoise(){clearInterval(timer);ambient?.pause();if(ambient){ambient.removeAttribute('src');ambient.load();}ambient=null;ambientKind=null;remaining=0;played=0;}
export function speak(text,onEnd=()=>{}){
 if(!window.speechSynthesis)throw Error('此浏览器不支持朗读');
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=.75;u.onend=onEnd;u.onerror=onEnd;speechSynthesis.speak(u);
}
export function stopSpeech(){window.speechSynthesis?.cancel();}
export async function beginRecording(){
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('当前浏览器不支持录音，请用 Safari / Chrome 打开，或上传音频');
 const stream=await navigator.mediaDevices.getUserMedia({audio:true});
 let recorder;try{const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm'].find(t=>MediaRecorder.isTypeSupported(t));recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);}catch(e){stream.getTracks().forEach(t=>t.stop());throw e;}
 const chunks=[];let autoTimer;
 const result=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=e=>{clearTimeout(autoTimer);stream.getTracks().forEach(t=>t.stop());reject(e.error||Error('录音失败'));};recorder.onstop=()=>{clearTimeout(autoTimer);stream.getTracks().forEach(t=>t.stop());resolve(new Blob(chunks,{type:recorder.mimeType}));};});
 recorder.start(1000);autoTimer=setTimeout(()=>{if(recorder.state==='recording')recorder.stop();},300000);
 return {result,stop:()=>{if(recorder.state==='recording')recorder.stop();}};
}
export function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);}
export async function imageData(file){
 if(!file.type.startsWith('image/'))throw Error('请选择图片文件');
 if(file.size>12*1024*1024)throw Error('请选择小于 12 MB 的图片');
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('图片读取失败'));r.readAsDataURL(file);});
}
