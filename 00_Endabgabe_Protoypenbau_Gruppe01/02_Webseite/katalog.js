import {farben} from './klinikfarben.js';
const $=id=>document.getElementById(id);
const regeln=[
 ['glass','Pavillon Wohnbau Gewerbebau','Verglasung oder Windschutz. Glasaufbau und Kanten prüfen.'],
 ['frame','Wohnbau Gewerbebau','Fensterrahmen. Profil, Maße und Anschluss prüfen.'],
 ['wall','Wohnbau Gewerbebau','Wandfeld. Aufbau und zerstörungsfreie Trennbarkeit prüfen.'],
 ['slab','Pavillon Wohnbau Gewerbebau','Boden- oder Plattformfeld. Tragfähigkeit und Auflager prüfen.'],
 ['roof','Pavillon Gewerbebau','Dachfeld. Schichtenaufbau und Abdichtung prüfen.'],
 ['light','Gewerbebau Wohnbau','Tageslichtöffnung. Einbaumaß und Dichtheit prüfen.']
];
const norm=s=>s.toLocaleLowerCase('de').normalize('NFD').replace(/\p{M}/gu,'');
const katalog=farben.map(f=>{
 const rules=regeln.filter(([key])=>f.groups.includes(key));
 const name=f.names.join(' / '),zweck=rules.map(r=>r[2]).join(' ')||'Verwendung offen. Bauteil vor Ort bestimmen.';
 return {name,zweck,text:norm([name,...rules.flatMap(r=>r.slice(1))].join(' '))};
});
let rows=[],hits=[],page=0;
const size=60;
function show(){
 const pages=Math.ceil(hits.length/size);
 $('blatt').textContent=pages?'Seite '+(page+1)+' von '+pages:'';
 $('zurueck').disabled=page===0;$('weiter').disabled=page+1>=pages;
 $('treffer').textContent=hits.length.toLocaleString('de-DE')+' von '+rows.length.toLocaleString('de-DE')+' Modellabschnitten';
 const frag=document.createDocumentFragment();
 for(const [id,slot,...dims] of hits.slice(page*size,(page+1)*size)){
  const tr=document.createElement('tr');
  for(const value of ['K-'+id,katalog[slot].name,dims.map(x=>x.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:3})).join(' × '),katalog[slot].zweck]){
   tr.insertCell().textContent=value;
  }
  frag.append(tr);
 }
 $('katalogzeilen').replaceChildren(frag);
}
function filter(){
 const terms=norm($('suchwort').value.trim()).split(/[\s,;]+/).filter(Boolean);
 hits=rows.filter(([id,slot])=>terms.every(t=>/^k-\d+$/.test(t)?t==='k-'+id:katalog[slot].text.includes(t)));
 page=0;show();
}
$('suchwort').oninput=filter;
$('weiter').onclick=()=>{page++;show()};$('zurueck').onclick=()=>{page--;show()};
try{
 const res=await fetch('./katalog.json');if(!res.ok)throw Error();
 rows=(await res.json()).sort((a,b)=>a[0]-b[0]);filter();
}catch{$('treffer').textContent='Der Bauteilkatalog konnte nicht geladen werden.'}
