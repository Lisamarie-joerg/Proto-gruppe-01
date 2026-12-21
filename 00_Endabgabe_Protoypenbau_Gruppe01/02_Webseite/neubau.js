import {farben} from './klinikfarben.js';
const $=id=>document.getElementById(id), form=$('brief'), floor=$('geschoss');
const fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
let stock,plan;
function layout(area,ratio,levels,rooms,type){
 const w=Math.sqrt(area*ratio),d=area/w;
 const corridor=type==='Pavillon'?0:Math.min(type==='Wohnungsbau'?1.8:2.4,d*.22);
 const bays=Math.floor((w+.00001)/3.5),rows=Math.floor((d+.00001)/1.8);
 return {w,d,corridor,bays,rows,levels,rooms,type,score:Math.min(stock.slab.length,bays*rows*levels)+Math.min(stock.glass.length,bays*2*levels)};
}
function generate(){
 const data=new FormData(form),area=Number(data.get('bgf')),levels=Number(data.get('eg')),rooms=Number(data.get('räume')),type=data.get('typ'),reuse=data.has('reuse');
 if(rooms<levels){$('bilanz').textContent='Bitte mindestens einen Nutzraum pro Geschoss vorsehen.';return}
 const ratio={Wohnungsbau:1.55,Gewerbebau:2.2,Pavillon:1.3}[type];
 const variants=[ratio,...Array.from({length:41},(_,i)=>ratio*(.8+i*.01))].map(r=>layout(area/levels,r,levels,rooms,type));
 plan=reuse?variants.reduce((a,b)=>a.score>=b.score?a:b):variants[0];
 const {w,d,bays,rows}=plan;
 plan.parts=[];let si=0,gi=0;
 for(let f=0;f<levels;f++){
  if(reuse){
   for(let j=0;j<rows&&si<stock.slab.length;j++)for(let i=0;i<bays&&si<stock.slab.length;i++)plan.parts.push({item:stock.slab[si++],f,x:i*3.5,y:j*1.8,kind:'Deckenfeld'});
   for(const y of [0,d])for(let i=0;i<bays&&gi<stock.glass.length;i++)plan.parts.push({item:stock.glass[gi++],f,x:i*3.5,y,kind:'Glasfeld'});
  }
 }
 $('titel').textContent=type+' · '+data.get('ort');
 $('bilanz').textContent=fmt(area)+' m² BGF · '+rooms+' Nutzräume · '+levels+' Geschosse · '+si+' Deckenfelder und '+gi+' Glasfelder aus dem Bestand';
 $('mass').textContent='Außenmaße je Geschoss '+fmt(w)+' × '+fmt(d)+' m. Angesetzte Bestands-Deckenfläche '+fmt(si*6.3)+' m². Übrige Deckenfläche '+fmt(Math.max(0,area-si*6.3))+' m². Rastervergleich über 41 Seitenverhältnisse bei bevorzugtem Bestand.';
 floor.replaceChildren(...Array.from({length:levels},(_,i)=>new Option(i?i+'. Obergeschoss':'Erdgeschoss',i)));
 const frag=document.createDocumentFragment();
 for(const p of plan.parts){
  const [id,slot,...dims]=p.item,tr=document.createElement('tr');
  for(const s of ['K-'+id,farben[slot].names.join(' / '),(p.f?'OG '+p.f:'EG')+' · '+p.kind,dims.map(fmt).join(' × ')])tr.insertCell().textContent=s;
  frag.append(tr);
 }
 $('stuecke').replaceChildren(frag);draw();
}
function draw(){
 if(!plan)return;
 const f=Number(floor.value),{w,d,corridor,rooms,levels,type}=plan,can=$('grundriss'),c=can.getContext('2d'),k=Math.min(900/w,410/d);
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1000,500);c.translate((1000-w*k)/2,(500-d*k)/2);c.scale(k,k);
 c.fillStyle='white';c.fillRect(0,0,w,d);
 for(const p of plan.parts.filter(p=>p.f===f&&p.kind==='Deckenfeld')){
  c.fillStyle='#ded1fe';c.fillRect(p.x,p.y,3.5,1.8);c.strokeStyle='#bba4dd';c.lineWidth=.8/k;c.strokeRect(p.x,p.y,3.5,1.8);
 }
 const n=Math.floor(rooms/levels)+(f<rooms%levels?1:0),two=corridor>0&&n>1;
 const h=two?(d-corridor)/2:d-corridor;
 if(corridor){c.fillStyle='#d5d5d2';c.fillRect(0,h,w,corridor)}
 let index=1;
 for(const [count,y] of (two?[[Math.ceil(n/2),0],[Math.floor(n/2),h+corridor]]:[[n,0]])){
  for(let i=0;i<count;i++){
   const bw=w/count;c.strokeStyle='#222';c.lineWidth=2/k;c.strokeRect(i*bw,y,bw,h);
   if(bw*k>18){c.fillStyle='#221d29';c.font='bold '+Math.min(17/k,bw*.36)+'px Arial';c.textAlign='center';c.fillText(String(index),(i+.5)*bw,y+h/2)}
   index++;
  }
 }
 c.strokeStyle='#222';c.lineWidth=3/k;c.strokeRect(0,0,w,d);
 for(const p of plan.parts.filter(p=>p.f===f&&p.kind==='Glasfeld')){
  c.strokeStyle='#529100';c.lineWidth=6/k;c.beginPath();c.moveTo(p.x+.04,p.y);c.lineTo(p.x+3.46,p.y);c.stroke();
 }
}
floor.onchange=draw;
form.onsubmit=e=>{e.preventDefault();if(stock)generate()};
try{
 const res=await fetch('katalog.json');if(!res.ok)throw Error();
 const all=await res.json();
 stock={slab:all.filter(([,s,x,y,z])=>farben[s].groups.includes('slab')&&x===3.5&&y===0&&z===1.8),glass:all.filter(([,s,x,y,z])=>farben[s].groups.includes('glass')&&x===3.5&&y>=1&&y<=2&&z===0)};
 generate();
}catch{$('bilanz').textContent='Der Rückbaukatalog konnte nicht geladen werden.'}
