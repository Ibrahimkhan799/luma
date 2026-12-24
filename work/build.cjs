const fs=require('fs')
process.chdir(__dirname)
const js=require('esbuild').buildSync({entryPoints:['app.js'],bundle:true,minify:true,write:false,loader:{'.glb':'binary'},legalComments:'inline'}).outputFiles[0].text
let str=fs.readFileSync('index.html','utf8')
for(let [name,file] of [['OSWALD','@fontsource/oswald/files/oswald-latin-700-normal.woff2'],['MANROPE','@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2']])str=str.replace(name,fs.readFileSync('node_modules/'+file).toString('base64'))
str=str.replace('THEME_STYLE',fs.readFileSync('theme.css','utf8')+'\n'+fs.readFileSync('flow.css','utf8')+'\n'+fs.readFileSync('overture.css','utf8'))
str=str.replace('BUNDLE',()=>js.replace(/<\/script/gi,'<\\/script'))
for(let p of ['three/LICENSE','@fontsource-variable/manrope/LICENSE','@fontsource/oswald/LICENSE'])str+='<!-- '+fs.readFileSync('node_modules/'+p,'utf8').replaceAll('--','- -')+' -->'
fs.writeFileSync('../outputs/Seatwave.html',str)
