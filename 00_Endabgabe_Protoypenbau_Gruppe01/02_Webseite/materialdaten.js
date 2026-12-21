export const profiles=[
 [160,160,42.6],[320,300,127],[340,300,134],[360,300,142],[500,300,187],[600,300,212],[800,300,262]
];
export const families={steel:'HEB-Träger',slab:'Deckenfelder',glass:'Glaselemente',wood:'Holzbauteile'};
export const colors={steel:0xb16a2a,slab:0x588477,glass:0x5199aa,wood:0x996c49};
export const materials=[
 ['HEB-Profilstahl','HEB 160, 320, 340, 360, 500, 600 und 800 im Plan','Kandidat für eine demontierbare Unterkonstruktion. Länge, Anschlüsse und Zustand je Einzelstück offen.','steel'],
 ['Beton und Stahlverbunddecken','Beton und Stahlverbunddecke im Plan','Geschnittene Platten als Plattform im Szenario. Teilbarkeit, Transport und Wiederverwendung offen.','slab'],
 ['Glas','Brandschutzverglasung und Glasstoßfuge im Plan','Intakte Scheiben als Windschutz. Abmessungen, Glasaufbau und Eignung für Außenräume prüfen.','glass'],
 ['Holz','Holzbestand im Klinikdatensatz unbestätigt','Rohlinge für formgefertigte Pavillonrippen wären nach Aufmaß und Materialprüfung eine Reuse-Option.','wood'],
 ['Kunststein und Fliesen','Beläge in den Raumstempeln','Mögliche Beläge bei lösbarer Befestigung. Verfügbarkeit und Stückmaße offen.'],
 ['Kautschuk, Kunststoff und Epoxidharz','Beläge in den Raumstempeln','Für den Pavillon nicht angesetzt. Trennbarkeit und Zustand vor Ort prüfen.']
];
export const fresh=[
 ['29 formgefertigte Rippen','Grundplatten- und HEB-Variante: alle 29 neu. Holzvariante: Bedarf abhängig von geeigneten rückgewonnenen Holzrohlingen.','Rippenkonturen aus GinaPavillion.3dm.'],
 ['18 Auflagerpunkte','Entwurfsraster mit drei Auflagerreihen zu sechs Punkten.','Fußplatten, Verankerung und Gründung nach Prüfung.'],
 ['Verbindungen und Fugen','Rippenfüße, Plattenfugen sowie bei HEB-Kopplung 28 Profilabschnitte mit Anschlüssen.','Stückliste der Verbindungsmittel nach Detailplanung.']
];
export const fmt=(n,d=2)=>n.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
export function piece(kind,i,length){
 if(kind==='steel'){const [h,b,kg]=profiles[i%profiles.length];return {name:'HEB '+h,h:h/1000,b:b/1000,l:length,kg:kg*length,unit:kg+' kg/m'}}
 const [name,h,b,rho]=kind==='slab'?['Deckenfeld',.15,1,2400]:kind==='glass'?['Glasfeld',1.2,.012,2500]:['Holzleiste',.04,.10,500];
 return {name,h,b,l:length,kg:h*b*length*rho,unit:rho+' kg/m³ (Annahme)'};
}
