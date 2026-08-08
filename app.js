const SVG_NS = 'http://www.w3.org/2000/svg';
const $ = (s) => document.querySelector(s);
const canvas = $('#canvas');
const figureLayer = $('#figureLayer');
const trailLayer = $('#trailLayer');
const drawingLayer = $('#drawingLayer');

const poses = {
  stand: { head:[0,-105], neck:[0,-72], hip:[0,0], lh:[-55,-18], rh:[55,-18], lf:[-30,85], rf:[30,85] },
  wave:  { head:[0,-105], neck:[0,-72], hip:[0,0], lh:[-48,-12], rh:[44,-118], lf:[-28,85], rf:[28,85] },
  run:   { head:[6,-104], neck:[0,-70], hip:[0,0], lh:[45,-42], rh:[-48,-85], lf:[-55,62], rf:[58,50] },
  sit:   { head:[0,-105], neck:[0,-72], hip:[0,0], lh:[-52,-25], rh:[52,-25], lf:[-50,48], rf:[55,45] }
};

const state = {
  selectedId: 1, frame: 0, playing: false, drawing: false, drawColor:'#e5484d', drawWidth:10, zoom: 1,
  characters: [makeCharacter(1,'Maya','#2e72f4',360,360,'wave'), makeCharacter(2,'Alex','#f09862',610,360,'stand')],
  frames: []
};

function makeCharacter(id,name,color,x,y,pose='stand'){ return {id,name,color,x,y,headAngle:0,points:structuredClone(poses[pose]),path:[[x,y]]}; }
function snapshot(title='Scene'){ return {title, duration:2, notes:$('#notes')?.value||'', drawings:[], characters:structuredClone(state.characters)}; }
state.frames=[snapshot('Hello!'),snapshot('The walk'),snapshot('Exit')];
state.frames[1].characters[0].x=455; state.frames[1].characters[0].points=structuredClone(poses.run); state.frames[1].characters[0].path=[[360,360],[405,355],[455,360]];
state.frames[2].characters[0].x=600; state.frames[2].characters[0].path=[[360,360],[455,360],[525,350],[600,360]];

function svgEl(tag,attrs={}){const el=document.createElementNS(SVG_NS,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));return el}
function selected(){return state.characters.find(c=>c.id===state.selectedId)}
function line(g,a,b,cls='bone'){const l=svgEl('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:cls});g.append(l);return l}

function renderFigure(c,{onion=false}={}){
  const g=svgEl('g',{class:`figure ${c.id===state.selectedId&&!onion?'active':''} ${onion?'onion':''}`,transform:`translate(${c.x} ${c.y})`,'data-id':c.id,style:`--char-color:${c.color}`});
  const p=c.points; line(g,p.neck,p.hip); line(g,p.neck,p.lh); line(g,p.neck,p.rh); line(g,p.hip,p.lf); line(g,p.hip,p.rf);
  const headGroup=svgEl('g',{transform:`rotate(${c.headAngle||0} ${p.head[0]} ${p.head[1]})`});
  headGroup.append(svgEl('circle',{cx:p.head[0],cy:p.head[1],r:28,class:'head'}));
  headGroup.append(svgEl('circle',{cx:p.head[0]-9,cy:p.head[1]-5,r:3,class:'face-mark'}));
  headGroup.append(svgEl('circle',{cx:p.head[0]+9,cy:p.head[1]-5,r:3,class:'face-mark'}));
  headGroup.append(svgEl('path',{d:`M ${p.head[0]-9} ${p.head[1]+9} Q ${p.head[0]} ${p.head[1]+16} ${p.head[0]+9} ${p.head[1]+9}`,class:'face-line'}));
  g.append(headGroup);
  if(!onion){
    Object.entries(p).filter(([key])=>key!=='head').forEach(([key,pt])=>{const hit=svgEl('circle',{cx:pt[0],cy:pt[1],r:16,class:'hit','data-joint':key});const j=svgEl('circle',{cx:pt[0],cy:pt[1],r:7,class:'joint','data-joint':key});g.append(hit,j)});
    const angle=(c.headAngle||0)*Math.PI/180,handleDistance=48;
    const hx=p.head[0]+Math.sin(angle)*handleDistance,hy=p.head[1]-Math.cos(angle)*handleDistance;
    line(g,p.head,[hx,hy],'rotate-guide');
    g.append(svgEl('circle',{cx:hx,cy:hy,r:8,class:'joint rotate-joint','data-action':'rotate-head'}));
    const tag=svgEl('g',{transform:'translate(0 112)'});tag.append(svgEl('rect',{x:-31,y:-12,width:62,height:23,rx:11,class:'name-tag'}));const text=svgEl('text',{x:0,y:4,class:'name-text'});text.textContent=c.name;tag.append(text);g.append(tag);
  }
  return g;
}

function render(){
  figureLayer.innerHTML=''; trailLayer.innerHTML=''; drawingLayer.innerHTML='';
  (state.frames[state.frame]?.drawings||[]).forEach(stroke=>{
    const points=Array.isArray(stroke)?stroke:stroke.points;
    drawingLayer.append(svgEl('polyline',{points:points.map(p=>p.join(',')).join(' '),class:'freehand',stroke:stroke.color||'#292d2a','stroke-width':stroke.width||5}));
  });
  const prev=state.frames[state.frame-1];
  if($('#onionToggle').checked&&prev) prev.characters.forEach(c=>figureLayer.append(renderFigure(c,{onion:true})));
  state.characters.forEach(c=>{
    if($('#pathToggle').checked&&c.path.length>1){const pts=c.path.map(p=>p.join(',')).join(' ');trailLayer.append(svgEl('polyline',{points:pts,class:'trail',stroke:c.color}));}
    figureLayer.append(renderFigure(c));
  });
  renderCharacters(); renderTimeline();
}

function renderCharacters(){
  $('#characterList').innerHTML='';
  state.characters.forEach(c=>{const card=document.createElement('div');card.className=`character-card ${c.id===state.selectedId?'active':''}`;card.innerHTML=`<div class="avatar">⋔</div><div class="character-info"><b>${c.name}</b><small>Stick figure</small></div><span class="color-dot" style="background:${c.color}"></span>`;card.onclick=()=>{state.selectedId=c.id;render()};$('#characterList').append(card)});
}
function renderTimeline(){
  $('#frames').innerHTML=''; $('#frameCount').textContent=`${state.frames.length} frame${state.frames.length===1?'':'s'}`;
  state.frames.forEach((f,i)=>{const card=document.createElement('div');card.className=`frame-card ${i===state.frame?'active':''}`;card.innerHTML=`<div class="frame-thumb"><span class="frame-number">${String(i+1).padStart(2,'0')}</span><span class="mini-figure">${i%3===0?'⚉':i%3===1?'⋔':'⚇'}</span></div><div class="frame-title">${f.title}</div>`;card.onclick=()=>loadFrame(i);$('#frames').append(card)});
}
function saveFrame(){const f=state.frames[state.frame];if(!f)return;f.characters=structuredClone(state.characters);f.notes=$('#notes').value;f.duration=Number($('#duration').value)}
function loadFrame(i){saveFrame();state.frame=Math.max(0,Math.min(i,state.frames.length-1));const f=state.frames[state.frame];state.characters=structuredClone(f.characters);state.selectedId=state.characters[0]?.id;$('#notes').value=f.notes||'';$('#duration').value=f.duration||2;$('#durationValue').textContent=`${f.duration||2} sec`;$('#sceneNumber').textContent=String(state.frame+1).padStart(2,'0');render()}

let drag=null;
canvas.addEventListener('pointerdown',e=>{
  const pointer=canvas.createSVGPoint();pointer.x=e.clientX;pointer.y=e.clientY;const canvasPos=pointer.matrixTransform(canvas.getScreenCTM().inverse());
  if(state.drawing){const frame=state.frames[state.frame];frame.drawings=frame.drawings||[];const stroke={points:[[canvasPos.x,canvasPos.y]],color:state.drawColor,width:state.drawWidth};frame.drawings.push(stroke);drag={drawing:true,points:stroke.points};canvas.setPointerCapture(e.pointerId);return;}
  const fig=e.target.closest('.figure'); if(!fig||fig.classList.contains('onion'))return;
  const id=Number(fig.dataset.id);state.selectedId=id;const c=selected();
  drag={id,joint:e.target.dataset.joint||null,action:e.target.dataset.action||null,start:[canvasPos.x,canvasPos.y],charStart:[c.x,c.y]};canvas.setPointerCapture(e.pointerId);render();
});
canvas.addEventListener('pointermove',e=>{
  if(!drag)return;const pt=canvas.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const pos=pt.matrixTransform(canvas.getScreenCTM().inverse());
  if(drag.drawing){drag.points.push([pos.x,pos.y]);render();return;}
  const c=state.characters.find(x=>x.id===drag.id);
  if(drag.action==='rotate-head'){
    const head=c.points.head,dx=pos.x-c.x-head[0],dy=pos.y-c.y-head[1];
    c.headAngle=Math.atan2(dx,-dy)*180/Math.PI;
  }else if(drag.joint){
    const next=[pos.x-c.x,pos.y-c.y];
    if(drag.joint==='neck'){
      const dx=next[0]-c.points.neck[0],dy=next[1]-c.points.neck[1];
      c.points.head=[c.points.head[0]+dx,c.points.head[1]+dy];
    }
    c.points[drag.joint]=next;
  }else{c.x=drag.charStart[0]+pos.x-drag.start[0];c.y=drag.charStart[1]+pos.y-drag.start[1]}
  render();
});
canvas.addEventListener('pointerup',()=>{if(drag){if(!drag.drawing){const c=state.characters.find(x=>x.id===drag.id);if(!drag.joint&&!drag.action)c.path.push([Math.round(c.x),Math.round(c.y)])}saveFrame();drag=null;render()}});

$('#addCharacterBtn').onclick=()=>{const id=Math.max(0,...state.characters.map(c=>c.id))+1;const colors=['#7d65d8','#e46073','#3aa37a'];const c=makeCharacter(id,`Character ${id}`,colors[id%3],480,350);state.characters.push(c);state.selectedId=id;saveFrame();render();toast('Character added')};
$('#deleteBtn').onclick=()=>{if(state.characters.length<=1)return toast('Keep at least one character');state.characters=state.characters.filter(c=>c.id!==state.selectedId);state.selectedId=state.characters[0].id;saveFrame();render();toast('Character removed')};
$('#addFrameBtn').onclick=()=>{saveFrame();state.frames.push(snapshot(`Frame ${state.frames.length+1}`));loadFrame(state.frames.length-1);toast('New frame added')};
$('#duplicateBtn').onclick=()=>{saveFrame();const copy=structuredClone(state.frames[state.frame]);copy.title=`${copy.title} copy`;state.frames.splice(state.frame+1,0,copy);loadFrame(state.frame+1);toast('Frame duplicated')};
$('#prevBtn').onclick=()=>loadFrame(state.frame-1);$('#nextBtn').onclick=()=>loadFrame(state.frame+1);
$('#duration').oninput=e=>{$('#durationValue').textContent=`${e.target.value} sec`;state.frames[state.frame].duration=Number(e.target.value)};
$('#notes').oninput=saveFrame;$('#pathToggle').onchange=render;$('#onionToggle').onchange=render;
$('#trailBtn').onclick=()=>{$('#pathToggle').checked=!$('#pathToggle').checked;$('#trailBtn').classList.toggle('active',$('#pathToggle').checked);render()};
$('#drawBtn').onclick=()=>{state.drawing=!state.drawing;$('#drawBtn').classList.toggle('active',state.drawing);canvas.classList.toggle('drawing-mode',state.drawing);toast(state.drawing?'Draw mode on':'Draw mode off')};
$('#clearDrawBtn').onclick=()=>{state.frames[state.frame].drawings=[];render();toast('Drawings cleared')};
$('#drawColor').oninput=e=>{state.drawColor=e.target.value};
$('#brushSize').oninput=e=>{state.drawWidth=Number(e.target.value);$('#brushLabel').textContent=`${state.drawWidth} px`};
$('#gridBtn').onclick=()=>{$('#stage').classList.toggle('no-grid');$('#gridBtn').classList.toggle('active')};
$('#zoomIn').onclick=()=>setZoom(.1);$('#zoomOut').onclick=()=>setZoom(-.1);
function setZoom(d){state.zoom=Math.min(1.3,Math.max(.7,state.zoom+d));canvas.style.transform=`scale(${state.zoom})`;$('#zoomLabel').textContent=`${Math.round(state.zoom*100)}%`}
$('#clearBtn').onclick=()=>{if(!confirm('Start a fresh storyboard?'))return;state.characters=[makeCharacter(1,'Maya','#2e72f4',470,360)];state.frames=[snapshot('New scene')];loadFrame(0);toast('New storyboard ready')};
$('#playBtn').onclick=async()=>{if(state.playing)return;saveFrame();state.playing=true;$('#playBtn').innerHTML='■ Stop';for(let i=0;i<state.frames.length&&state.playing;i++){loadFrame(i);await new Promise(r=>setTimeout(r,Math.min(state.frames[i].duration*500,1500)))}state.playing=false;$('#playBtn').innerHTML='<span class="play-icon">▶</span> Play scene'};
$('#exportBtn').onclick=exportVideo;

function drawVideoFrame(ctx,frame,w,h){
  ctx.fillStyle='#fbfaf6';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#e1dfd8';ctx.lineWidth=1;
  for(let x=0;x<w;x+=24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
  for(let y=0;y<h;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
  ctx.setLineDash([6,6]);ctx.strokeStyle='#aaa99f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(40,474);ctx.lineTo(920,474);ctx.stroke();ctx.setLineDash([]);
  (frame.drawings||[]).forEach(stroke=>{const pts=Array.isArray(stroke)?stroke:stroke.points;if(!pts.length)return;ctx.strokeStyle=stroke.color||'#292d2a';ctx.lineWidth=stroke.width||5;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(...pts[0]);pts.slice(1).forEach(p=>ctx.lineTo(...p));ctx.stroke()});
  frame.characters.forEach(c=>drawVideoFigure(ctx,c));
}
function drawVideoFigure(ctx,c){
  const p=c.points,world=pt=>[c.x+pt[0],c.y+pt[1]];
  ctx.strokeStyle='#242926';ctx.lineWidth=10;ctx.lineCap='round';
  [[p.neck,p.hip],[p.neck,p.lh],[p.neck,p.rh],[p.hip,p.lf],[p.hip,p.rf]].forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(...world(a));ctx.lineTo(...world(b));ctx.stroke()});
  const [hx,hy]=world(p.head);ctx.save();ctx.translate(hx,hy);ctx.rotate((c.headAngle||0)*Math.PI/180);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,28,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#242926';ctx.beginPath();ctx.arc(-9,-5,3,0,Math.PI*2);ctx.arc(9,-5,3,0,Math.PI*2);ctx.fill();ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-9,9);ctx.quadraticCurveTo(0,16,9,9);ctx.stroke();ctx.restore();
  ctx.font='700 12px system-ui';const tw=Math.max(62,ctx.measureText(c.name).width+22);ctx.fillStyle='#fff';ctx.strokeStyle='#d5d4ce';ctx.lineWidth=1;roundRect(ctx,c.x-tw/2,c.y+100,tw,24,12);ctx.fill();ctx.stroke();ctx.fillStyle='#333';ctx.textAlign='center';ctx.fillText(c.name,c.x,c.y+116);
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
async function exportVideo(){
  const btn=$('#exportBtn');if(btn.disabled)return;saveFrame();
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return toast('Video export is not supported in this browser');
  btn.disabled=true;btn.textContent='Preparing video…';
  const videoCanvas=document.createElement('canvas');videoCanvas.width=960;videoCanvas.height=560;const ctx=videoCanvas.getContext('2d');
  const mp4Types=['video/mp4;codecs="avc1.42E01E"','video/mp4'];const mp4Type=mp4Types.find(t=>MediaRecorder.isTypeSupported(t));const mimeType=mp4Type||'video/webm;codecs=vp9';
  if(!MediaRecorder.isTypeSupported(mimeType)){btn.disabled=false;btn.textContent='⇩ Export video';return toast('No compatible video encoder was found')}
  const stream=videoCanvas.captureStream(30),chunks=[],recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:5000000});
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const finished=new Promise(resolve=>recorder.onstop=resolve);recorder.start(250);
  const total=state.frames.reduce((sum,f)=>sum+(Number(f.duration)||2),0);let elapsed=0;
  for(const frame of state.frames){drawVideoFrame(ctx,frame,960,560);const duration=(Number(frame.duration)||2)*1000;const start=performance.now();while(performance.now()-start<duration){const now=performance.now()-start;btn.textContent=`Rendering ${Math.min(99,Math.round((elapsed+now/1000)/total*100))}%`;await new Promise(requestAnimationFrame)}elapsed+=duration/1000}
  recorder.stop();await finished;stream.getTracks().forEach(track=>track.stop());
  const isMp4=mimeType.startsWith('video/mp4'),blob=new Blob(chunks,{type:mimeType}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`${$('.project-title input').value.trim().replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'storyboard'}.${isMp4?'mp4':'webm'}`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  btn.disabled=false;btn.textContent='⇩ Export video';toast(isMp4?'MP4 downloaded':'Video downloaded as WebM (MP4 unavailable in this browser)');
}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1600)}
render();
