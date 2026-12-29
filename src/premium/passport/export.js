import indiaMap from '@svg-maps/india';
import {drawings} from './stampPaths.js';
export function mapFill(ids,stamps,wishes=[]){
 const states=ids.map(id=>stamps[id]?'visited':wishes.includes(id)?'wishlist':'unvisited');
 if(new Set(states).size>1)return 'mixed';
 return states[0]||'unvisited';
}
export const mapColors={visited:'#d5ae53',unvisited:'#535d6a',wishlist:'#87b5cc',mixed:'#9396a5'};
function canvasSummary(data,opts){
 const c=document.createElement('canvas');c.width=1080;c.height=1920;
 const ctx=c.getContext('2d');if(!ctx)throw Error('Canvas export is unavailable on this device.');
 const gold='#e7c477',ink='#f5efdf';
 ctx.fillStyle='#14263d';ctx.fillRect(0,0,1080,1920);
 ctx.strokeStyle=gold;ctx.lineWidth=4;ctx.strokeRect(45,45,990,1830);ctx.strokeRect(59,59,962,1802);
 const text=(value,x,y,size,color=ink,style='normal',align='center')=>{ctx.fillStyle=color;ctx.font=style+' '+size+'px Georgia, serif';ctx.textAlign=align;ctx.fillText(String(value),x,y,960);};
 text('✦  INDIAN DIVERSITY  ✦',540,135,30,gold,'bold');
 text('My India Travel Passport',540,223,57,gold);
 text('VIRTUAL TRAVEL COLLECTION',540,282,24,gold);
 if(opts.name)text(opts.name,540,345,36);
 text(data.stats.visited+' / 36',540,455,105,gold,'bold');
 text(data.stats.percentage+'% of regions explored',540,512,36);
 ctx.save();ctx.translate(245,554);ctx.scale(.96,.96);
 if(typeof Path2D!=='undefined'){
  for(const shape of indiaMap.locations){const ids=data.regions.filter(r=>r.mapIds.includes(shape.id)).map(r=>r.id);ctx.fillStyle=mapColors[mapFill(ids,data.stamps)];ctx.strokeStyle='#14263d';ctx.lineWidth=1.1;const path=new Path2D(shape.path);ctx.fill(path);ctx.stroke(path);}
 }else{ctx.fillStyle=gold;ctx.font='30px Georgia';ctx.fillText('Regional map unavailable in this browser',0,150);}
 ctx.restore();
 text('Gold = explored • Gray = unexplored • Mixed = legacy boundary',540,1265,20,ink);
 text('Legacy map: Jammu & Kashmir and Ladakh share a shape',540,1300,20,ink);
 text('Stamps '+data.stats.visited+'     •     XP '+data.xp+'     •     Level '+data.level.number,540,1375,36,gold);
 const earned=data.achievements.filter(a=>a.unlocked&&opts.achievements.includes(a.id)).slice(0,5);
 text('SELECTED ACHIEVEMENTS',540,1445,24,gold,'bold');
 if(!earned.length)text('My journey is just beginning',540,1495,30);
 earned.forEach((a,i)=>text('✦ '+a.title,540,1495+i*43,30));
 const fav=data.regions.filter(r=>opts.stamps.includes(r.id)&&data.stamps[r.id]).slice(0,5);
 if(fav.length){text('FAVOURITE COLLECTED STAMPS',540,1718,23,gold,'bold');
  fav.forEach((r,i)=>{const x=540+(i-(fav.length-1)/2)*184;ctx.save();ctx.translate(x-65,1730);ctx.fillStyle='#f5efdf';ctx.fillRect(0,0,130,92);ctx.strokeStyle=r.color;ctx.lineWidth=2;ctx.strokeRect(4,4,122,84);if(typeof Path2D!=='undefined'){ctx.translate(5,3);ctx.stroke(new Path2D(drawings[r.id]));}ctx.restore();text(r.name,x,1817,17,ink);});
 }
 text('Self-reported travel • Not an official document',540,1840,22,ink);
 return c;
}
const enc=new TextEncoder();
function pdfBlob(jpeg,width,height){
 const chunks=[],offsets=[0];let length=0;
 const push=v=>{const a=typeof v==='string'?enc.encode(v):v;chunks.push(a);length+=a.byteLength;};
 push('%PDF-1.4\n%Passport\n');
 const obj=(n,body)=>{offsets[n]=length;push(n+' 0 obj\n');body();push('\nendobj\n');};
 obj(1,()=>push('<< /Type /Catalog /Pages 2 0 R >>'));
 obj(2,()=>push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
 obj(3,()=>push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 540 960] /Resources << /XObject << /Img 4 0 R >> >> /Contents 5 0 R >>'));
 obj(4,()=>{push('<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');push(jpeg);push('\nendstream');});
 const commands='q\n540 0 0 960 0 0 cm\n/Img Do\nQ\n';
 obj(5,()=>push('<< /Length '+enc.encode(commands).length+' >>\nstream\n'+commands+'endstream'));
 const xref=length;push('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 return new Blob(chunks,{type:'application/pdf'});
}
const blobFrom=(canvas,mime)=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not generate the image.')),mime,.92));
export async function createSummary(data,opts,format='png'){
 const c=canvasSummary(data,opts);
 if(format==='pdf'){const b=await blobFrom(c,'image/jpeg');return pdfBlob(new Uint8Array(await b.arrayBuffer()),c.width,c.height);}
 return blobFrom(c,'image/png');
}
export function downloadSummary(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
