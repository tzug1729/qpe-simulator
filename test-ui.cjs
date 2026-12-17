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
let now=0,id=0,pending=new Map()
ctx.performance={now:()=>now}
ctx.requestAnimationFrame=fn=>{pending.set(++id,fn);return id}
ctx.cancelAnimationFrame=i=>pending.delete(i)
function advance(ms){
  now+=ms
  const list=[...pending.values()]
  pending.clear()
  list.forEach(fn=>fn(now))
}
for(const reduced of [true,false]){
  ctx.matchMedia=()=>({matches:reduced})
  vm.runInContext('reset();go(1)',ctx)
  const readPower=()=>vm.runInContext('power',ctx)
  assert.equal(readPower(),0)
  els.pause.onclick();advance(540);assert.equal(readPower(),.5)
  els.pause.onclick();advance(540);assert.equal(readPower(),.5)
  els.pause.onclick();advance(540);assert.equal(readPower(),1)
  advance(7000);assert.equal(readPower(),7)
  els.pause.onclick();advance(540);assert.equal(readPower(),.5)
  els.rewind.onclick();advance(500);assert.equal(readPower(),0)
  els.once.onclick();advance(1080);assert.equal(readPower(),1)
}
els.panel.showModal=()=>{els.panel.open=true}
els.panel.close=()=>{els.panel.open=false}
els.gear.onclick()
assert(els.panel.open)
els.bits.value=5
els.closePanel.onclick()
assert.equal(els.bits.value,3)
els.gear.onclick()
els.bits.value=4
els.settings.onsubmit({preventDefault(){}})
assert(!els.panel.open)
assert.equal(vm.runInContext('data.bits',ctx),4)
els.gear.onclick()
els.reset.onclick()
assert(!els.panel.open)
assert.equal(vm.runInContext('data.bits',ctx),3)
