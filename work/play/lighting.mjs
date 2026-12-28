import {chromium} from 'playwright-core';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']});
try{
 const page=await browser.newPage({viewport:{width:542,height:396},offline:true});
 page.on('pageerror',e=>console.error(e.message));
 await page.goto(pathToFileURL('qa/demo.html').href+'?qa&bake');
 await page.waitForFunction(()=>window.qa);
 for(const id of process.argv.slice(2)){
  const data=await page.evaluate(id=>{const sc=qa.setupBake(id);return qa.exportBake(sc,id)},id);
  fs.writeFileSync('qa/'+id+'-tri.bin',Buffer.from(data.mesh,'base64'));
  fs.writeFileSync('qa/'+id+'-rect.json',JSON.stringify(data.quads));
  console.log('static',id,Object.keys(data.quads).length,Buffer.from(data.mesh,'base64').length/36);
 }
}finally{await browser.close()}
