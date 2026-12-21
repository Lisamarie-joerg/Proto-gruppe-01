import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {fmt} from './materialdaten.js';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
const point=(x,y,z)=>new T.Vector3(x,y,z);
const color=c=>new T.MeshStandardMaterial({color:c,side:T.DoubleSide});
export function createGina(group,make){
 const ribs=[],deck=[],ties=[],newFeet=[];let extent='',last='';
 const wood=color(0xa97943),steel=color(0xbe713a),concrete=color(0x5c907a),extra=color(0x9a4f98);
 function add(kind,i,obj,dest){group.add(obj);deck.push({kind,i,obj,dest})}
 function block(w,h,d,m){return new T.Mesh(new T.BoxGeometry(w,h,d),m)}
 new GLTFLoader().loadAsync('Gina-Pavillon.glb').then(({scene})=>{
  const base=scene.getObjectByName('Grundplatte');const b=new T.Box3().setFromObject(base),dim=b.getSize(point());
  const full=new T.Box3().setFromObject(scene).getSize(point());
  extent=[full.x,full.z,full.y].map(n=>fmt(n)).join(' × ')+' m';$('pavSize').textContent=extent+' · Originalmaß, einschließlich Grundplatte';
  const l=dim.x/5,w=dim.z/5,crowns=[];
  for(let i=0;i<25;i++){
   const x=12-dim.x/2+l*((i%5)+.5),z=-3.5-dim.z/2+w*(Math.floor(i/5)+.5);
   add('slab',i,block(l,.15,w,concrete),point(x,dim.y-.075,z));
  }
  for(let i=0;i<15;i++){
   const x=12-dim.x/2+l*((i%5)+.5),z=-3.5+(Math.floor(i/5)-1)*dim.z*.45;
   add('steel',i,make('steel',0,l),point(x,.17,z));
  }
  for(let i=0;i<18;i++){
   const foot=block(.35,.09,.35,extra);foot.position.set(12-dim.x/2+l*(i%6),.045,-3.5+(Math.floor(i/6)-1)*dim.z*.45);group.add(foot);newFeet.push(foot)
  }
  for(const part of [...scene.children].filter(o=>o.name.startsWith('Rippe')).sort((a,b)=>a.name.localeCompare(b.name))){
   part.geometry.computeVertexNormals();part.position.set(12,0,-3.5);group.add(part);ribs.push(part);
   const p=part.geometry.attributes.position;
   let high=0;for(let j=1;j<p.count;j++)if(p.getY(j)>p.getY(high))high=j;
   crowns.push(point(12+p.getX(high),p.getY(high)-.09,-3.5+p.getZ(high)));
  }
  for(let i=1;i<crowns.length;i++){
   const a=crowns[i-1],b=crowns[i],delta=b.clone().sub(a);
   const obj=make('steel',0,delta.length());obj.position.copy(a).lerp(b,.5);
   obj.quaternion.setFromUnitVectors(point(1,0,0),delta.normalize());group.add(obj);ties.push(obj);
  }
 }).catch(e=>{$('pavSize').textContent='Gina-Pavillon konnte nicht geladen werden: '+e.message});
 return function draw(t,trucks){
  const mode=$('frameReuse').value;
  if(mode!==last){last=mode;
   $('variantInfo').textContent=mode==='wood'?'Holzgerüst: 29 formgefertigte Rippen. Klinikholz ist eine Option nach Bestandsaufnahme und Materialprüfung. Ohne geeigneten Fund sind die Rippen neu zu fertigen.':mode==='heb'?'HEB-Gerüstergänzung: Gerade HEB-160-Abschnitte koppeln die 29 formgefertigten Rippen am Hochpunkt. Passung, Stöße, Biegung der Gesamtkontur und Anschlüsse sind offen. Die Rippen sind Neubedarf.':'Grundplattenvariante: Klinikprofile und Deckenfelder werden in der Grundplatte untersucht. Die 29 formgefertigten Rippen sind Neubedarf.';
  }
  // Five batches, each with three longitudinal profiles and five deck fields.
  const trip=(t-.12)/.12,batch=Math.max(0,Math.min(4,Math.floor(trip)));
  const phase=Math.max(0,Math.min(1,trip-batch));
  const move=clamp(phase,.28,.59)-(batch<4?clamp(phase,.81,1):0);
  trucks.forEach(o=>o.position.x=t<.12?-7:t>=.72?12:-7+19*move);
  for(const {kind,i,obj,dest} of deck){
   const count=kind==='steel'?3:5,n=Math.floor(i/count),slot=i%count,f=trip-n;
   const source=point(-12+(i%3)*1.25,1+(i%5)*.49,-4+(kind==='steel'?0:2));
   const load=point(trucks[kind==='steel'?0:1].position.x,1.34+(kind==='steel'?.08:slot*.151),trucks[kind==='steel'?0:1].position.z+(kind==='steel'?(slot-1)*.38:0));
   const store=point(12+(n-2)*1.6,kind==='steel'?.18+slot*.20:.1+slot*.16,kind==='steel'?2.8:1);
   const install=clamp(t,.72+n*.014,.80+n*.014);
   obj.visible=t>=.025;
   let lift=0;
   if(f<0)obj.position.copy(source);
   else if(f<.28){const p=clamp(f,slot*.018,.20+slot*.018);obj.position.lerpVectors(source,load,p);lift=p}
   else if(f<.59)obj.position.copy(load);
   else if(f<.81){const p=clamp(f,.59,.81);obj.position.lerpVectors(load,store,p);lift=p}
   else{obj.position.lerpVectors(store,dest,install);lift=install}
   obj.position.y+=Math.sin(Math.PI*lift)*2;
  }
  ribs.forEach((o,i)=>{const f=clamp(t,.81+i*.004,.875+i*.004);o.visible=f>0;o.position.y=(1-f)*1.8;o.material=mode==='wood'?wood:extra});
  ties.forEach((o,i)=>o.visible=mode==='heb'&&t>=.87+i*.0045);
  newFeet.forEach(o=>o.visible=t>=.72);
 };
}
