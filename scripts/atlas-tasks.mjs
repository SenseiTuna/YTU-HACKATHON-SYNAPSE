// The Markdown checklist is the only editable source of task states.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const board=fileURLToPath(new URL('../ATLAS-KAPSAMI/GOREVLER.md',import.meta.url));
const states=['Sırada','Çalışılıyor','Kontrolde','Düzeltilecek','Bitti'];
const [id,next,proof,...extra]=process.argv.slice(2);
const lines=readFileSync(board,'utf8').split(/\r?\n/);
const tasks=new Map();
const pattern=/^- \[([ x])\] \*\*([A-Z]\d\d) · ([^*]+)\*\* · (.+)$/;
for (const [i,line] of lines.entries()) {
  const row=line.match(pattern);
  if(!row)continue;
  const [,mark,key,state,content]=row;
  if(tasks.has(key)||!states.includes(state)||(mark==='x')!==(state==='Bitti'))throw Error('Geçersiz görev satırı '+key);
  tasks.set(key,{state,i,content});
}
if(!tasks.size)throw Error('Görevler okunamadı');
if(id) {
  const task=tasks.get(id);
  if(!task||!states.includes(next)||extra.length||/[\r\n]/.test(proof||''))throw Error('Örnek kullanım: npm run gorev -- M07 Çalışılıyor');
  if(['Bitti','Düzeltilecek'].includes(next)&&!proof?.trim())throw Error('Sonucu gösteren bağlantıyı veya sorunu son parametreye yaz.');
  task.state=next;
  const note=proof?.trim()?' · Kayıt — '+proof.trim():'';
  lines[task.i]='- ['+(next==='Bitti'?'x':' ')+'] **'+id+' · '+next+'** · '+task.content.split(' · Kayıt — ')[0]+note;
  writeFileSync(board,lines.join('\n'));
}
for (const state of states){
  const group=[...tasks].filter(([,task])=>task.state===state);
  console.log(state,group.length,group.map(([key])=>key).join(' '));
}
