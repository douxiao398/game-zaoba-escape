import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
const [out='qa/check.jpg',columns='4',width='290',height='175',...files]=process.argv.slice(2);
let names=files.flatMap(file=>{
  if(!file.includes('*'))return [file];
  const dir=path.dirname(file);
  const re=new RegExp('^'+path.basename(file).split('*').join('.*')+'$','i');
  return fs.readdirSync(dir).filter(f=>re.test(f)).map(f=>path.join(dir,f));
});
const w=Number(width),h=Number(height),num=Number(columns),layers=[];
for(let i=0;i<names.length;i++){
  const img=names[i],left=(i%num)*w,top=Math.floor(i/num)*(h+25);
  layers.push({input:await sharp(img).resize({width:w,height:h,fit:'contain',background:'#16191d'}).toBuffer(),left,top});
  const label=Buffer.from('<svg width="'+w+'" height="23"><text x="8" y="16" fill="white" font-size="14">'+path.basename(img)+'</text></svg>');
  layers.push({input:label,left,top:top+h});
}
await sharp({create:{height:Math.ceil(names.length/num)*(h+25),width:num*w,channels:3,background:'#16191d'}}).composite(layers).jpeg({quality:89}).toFile(out);
