const fs=require('fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const els={}
function el(){return {style:{},children:[],insertAdjacentHTML(){},append(x){this.children.push(x)},add(){},replaceChildren(){this.children=[]},setAttribute(){},focus(){}}}
const html=fs.readFileSync('index.html','utf8')
for(const m of html.matchAll(/id="(\w+)"/g))els[m[1]]=el()
els.steps.children=Array.from({length:4},el)
const ctx=vm.createContext({document:{getElementById:id=>els[id],createElement:el},Option:function(){},matchMedia:()=>({matches:true}),cancelAnimationFrame(){},assert})
for(const [,src] of html.matchAll(/<script src="([^"]+)"/g))vm.runInContext(fs.readFileSync(src,'utf8'),ctx)
vm.runInContext(`
assert(!$('error').textContent,$('error').textContent)
go(1)
for(let k=0;k<=4;k++){
 projection(k)
 assert($('scene').innerHTML.includes('Re  '+[1,0,-1,0,1][k].toFixed(3)))
 assert($('scene').innerHTML.includes('Im  '+[0,1,0,-1,0][k].toFixed(3)))
}
for(const s of [defaults,...phases.map(v=>['1','0','0',v,'0','1'])]){
 preset(s)
 for(let j=0;j<4;j++)go(j)
 for(let k=0;k<data.N;k++){
 const prob=parts.reduce((sum,p)=>sum+p.weight*resultant(data.N,p.theta-k/data.N)[1]**2,0)
 assert(Math.abs(prob-data.prob[k])<1e-10)
 }
}
`,ctx)
