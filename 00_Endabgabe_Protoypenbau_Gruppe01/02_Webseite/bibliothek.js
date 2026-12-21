const field=document.getElementById('libSearch'),out=document.getElementById('libResults'),status=document.getElementById('libCount');
let rows=[];
function draw(){
 const needle=field.value.trim().toLocaleLowerCase('de');
 const matches=rows.filter(r=>(r.name+' '+r.group+' '+r.id).toLocaleLowerCase('de').includes(needle));
 status.textContent=matches.length+' von '+rows.length+' Bibliothekseinträgen · '+Math.min(matches.length,100)+' angezeigt';
 const table=document.createElement('table'),head=table.createTHead().insertRow();
 for(const h of ['Bibliotheksobjekt','Gruppe','Haupt-GUID']){const th=document.createElement('th');th.textContent=h;head.append(th)}
 const body=table.createTBody();
 for(const r of matches.slice(0,100)){const row=body.insertRow();for(const v of [r.name,r.group,r.id])row.insertCell().textContent=v}
 out.replaceChildren(table);
}
field.oninput=draw;
try{const res=await fetch('archicad/PLN-Objektreferenzen.json');if(!res.ok)throw Error(res.status);rows=await res.json();draw()}catch(e){status.textContent='Verzeichnis konnte nicht geladen werden.'}
