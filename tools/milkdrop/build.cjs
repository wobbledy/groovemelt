// Turns the chosen Milkdrop presets' equations into ordinary functions, so the page never needs eval, and bundles them with Butterchurn.
const fs=require('fs');const p=require('butterchurn-presets');const all=(p.default||p).getPresets();const names=Object.keys(all);
const pick={1:'Butterfly',11:'Potion',23:'Nautilus',28:'Neon web',34:'Lava lamp',39:'Spiral swing',40:'Oil slick',55:'Prism',70:'Molten gold',78:'Mirage'};
const fn=(s)=>`function(a){${s||''}\nreturn a;}`;
const part=(o,keys)=>{const c={...o};for(const k of keys)delete c[k+'_str'];let t=JSON.stringify(c).slice(0,-1);for(const k of keys){const s=o[k+'_str'];t+=`,${JSON.stringify(k)}:${k==='point_eqs'||k==='pixel_eqs'?(s?fn(s):"''"):fn(s)}`}return t+'}'};
let out='import B from "butterchurn";\nexport const butterchurn = B.default || B;\nexport const presets = [\n';
for(const [i,label] of Object.entries(pick)){const P=all[names[i]];const {shapes,waves,...rest}=P;
 let t=part(rest,['init_eqs','frame_eqs','pixel_eqs']);
 t=t.slice(0,-1)+`,"shapes":[${shapes.map(s=>part(s,['init_eqs','frame_eqs'])).join(',')}],"waves":[${waves.map(s=>part(s,['init_eqs','frame_eqs','point_eqs'])).join(',')}]}`;
 out+=`{ label: ${JSON.stringify(label)}, name: ${JSON.stringify(names[i])}, preset: ${t} },\n`}
fs.writeFileSync('milk-src.js',out+'];\n');
