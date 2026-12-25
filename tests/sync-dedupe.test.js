const fs=require('fs'); const src=fs.readFileSync(process.argv[2],'utf8');
let rows; const sheet={getLastRow:()=>rows.length+1,getRange:(r,c,nr,nc)=>({getValues:()=>rows.map(x=>x.slice()),clearContent:()=>{rows=[]},setValues:v=>{rows=v.map(x=>x.slice())}})};
const Utilities={formatDate:d=>d.toISOString().slice(0,10)};
const f=new Function('Utilities','sheet_',src.slice(src.indexOf('function dedupe_'))+';return dedupe_;')(Utilities,()=>sheet);
const R=(d,a,to,s)=>['id'+Math.random(),d,a,to,'',s];
rows=[R('2026-12-02',899,'Google Play - App Purchase Services','alert-si'),R('2026-12-02',899,'MSI*GOOGLEPLAY','alert'),
R('2026-11-30',649,'NETFLIX','alert-si'),R('2026-11-30',649,'MSI*NETFLIX','alert'),
R('2026-12-10',4128.82,'Coursiv Limited','alert-si'),R('2026-12-10',4128.82,'MSI*RAZ Coursiv','alert'),
R('2026-12-01',1499,'Amazon','alert-si'),R('2026-12-01',1499,'AMAZON INDIA CYBS SI','alert'),
R('2026-11-19',500,'Gamma','alert-si'),R('2026-11-19',520.65,'MSI*GAMMA APP','alert'),
R('2026-12-16',15815,'AMAZON PAY IN E COMMERCE','alert'),R('2026-12-16',15815,'AMAZON PAY IN E COMMERCE','alert'),
R('2026-11-20',649,'Cursor','alert-si'),R('2026-12-12',1999,'OpenAILLC','alert-si'),
R('2026-11-25',899,'Google Play - App Purchase Services','alert-si'),R('2026-11-25',899,'MSI*GOOGLEPLAY','alert'),R('2026-11-25',321,'MPS*SERVICEMEN','alert'),
R('2026-12-05',1000,'Amazon','alert-si'),R('2026-12-05',2000,'AMAZON PAY IN E COMMERCE','alert')];
f();
const si=rows.filter(r=>r[5]==='alert-si').map(r=>r[3]).sort(), card=rows.filter(r=>r[5]==='alert').length;
const ok=JSON.stringify(si)===JSON.stringify(['Amazon','Cursor','OpenAILLC'])&&card===10&&rows.filter(r=>r[2]===15815).length===2;
console.log(ok?'dedupe ok':'dedupe FAIL', si, card);
