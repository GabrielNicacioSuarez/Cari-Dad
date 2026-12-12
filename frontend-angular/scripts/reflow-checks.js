const BASE=process.env.M2_BASE_URL||'http://localhost:3000';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const b=await chromium.launch({channel:'chrome',headless:true});
// Complementa la comprobación nativa de Chrome a 200 % documentada en PRUEBAS.md.
// 1440 píxeles físicos a zoom 200 % equivalen a 720 CSS px con escala 2.
const c=await b.newContext({viewport:{width:720,height:500},deviceScaleFactor:2});const p=await c.newPage();const results=[];
for(const section of ['preparacion','avisos','mapas','mochila','salud']){await p.goto(BASE+"/prevencion/"+section);await p.getByRole('button',{name:'Explorar el piloto de Trujillo'}).click();await p.waitForTimeout(500);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),section);if(section==='salud'){await p.getByRole('button',{name:'Prevención y mapa de dengue'}).click();await p.getByRole('cell',{name:'25.0 %'}).waitFor();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));}await p.screenshot({path:`../docs/evidencia/angular-spring/reflujo-200-${section}.png`,fullPage:true});results.push({section,pass:true,cssWidth:720,deviceScaleFactor:2});}
await fs.writeFile('../docs/evidencia/angular-spring/reflujo-200.json',JSON.stringify(results,null,2));await b.close();console.log('Reflujo equivalente 200 %: cinco secciones sin desbordamiento. Zoom nativo verificado por separado.');
