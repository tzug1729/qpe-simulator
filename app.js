const $=id=>document.getElementById(id)
const defaults=['0.4242640687119285+0.565685424949238i','0.565685424949238+0.4242640687119285i','-0.565685424949238+0.4242640687119285i','0.4242640687119285-0.565685424949238i','0','1']
for(let a=1;a<=16;a++) $('bits').add(new Option(a+' ビット',a))
const inputs=['U₀₀','U₀₁','U₁₀','U₁₁','α  ·  |0⟩','β  ·  |1⟩'].map(name=>{
  const label=document.createElement('label')
  label.textContent=name
  const input=document.createElement('input')
  input.spellcheck=false
  label.append(input)
  $('fields').append(label)
  return input
})
let data,runs=0
function measure(){
  try{
    data=simulate(inputs.map(i=>i.value),+$('bits').value,+$('shots').value)
    $('error').textContent=''
    $('status').textContent='測定 '+(++runs)+' 回目'
    begin(inputs.map(i=>i.value))
  }catch(e){$('error').textContent=e.message}
}
function preset(values){
  inputs.forEach((i,j)=>i.value=values[j])
  measure()
}
function reset(){
  $('bits').value=3;$('shots').value=1024
  $('advanced').open=false;runs=0;preset(['1','0','0','i','0','1'])
}
$('reset').onclick=reset
$('example').onclick=()=>{if($('settings').reportValidity())preset(defaults)}
$('settings').oninput=()=>$('status').textContent='変更前の結果'
$('settings').onsubmit=e=>{
  e.preventDefault()
  measure()
  if(!$('error').textContent) $('steps').closest('article').scrollIntoView({block:'start'})
}
document.onkeydown=e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();$('advanced').open=true;inputs[0].select()
  }else if(e.key==='Enter'&&!e.isComposing&&!e.target.closest('button,summary,input,select')){
    e.preventDefault();$('play').click()
  }
}
const tau=2*Math.PI
// Remove the global phase to reduce U to an SU(2) rotation.
function spectrum(values){
  const [a,b,c,d,x,y]=values.map(parse)
  const mul=([r,i],[s,j])=>[r*s-i*j,r*j+i*s]
  const sum=([r,i],[s,j])=>[r+s,i+j]
  const conj=([r,i])=>[r,-i]
  const [r,i]=mul(a,d),[s,j]=mul(b,c)
  const g=Math.atan2(i-j,r-s)/2
  const rot=[Math.cos(g),-Math.sin(g)]
  const [cos,z]=mul(rot,a)
  const sin=Math.hypot(z,...b)
  const angle=Math.atan2(sin,cos)
  const expectation=sum(mul(conj(x),sum(mul(a,x),mul(b,y))),mul(conj(y),sum(mul(c,x),mul(d,y))))
  const projection=sin<1e-12?1:Math.max(-1,Math.min(1,mul(rot,expectation)[1]/sin))
  return [1,-1].map(sign=>({theta:((g+sign*angle)/tau+1)%1,weight:(1+sign*projection)/2}))
    .filter(v=>v.weight>1e-12).sort((a,b)=>b.weight-a.weight)
}
const tabs=[...$('steps').children]
let parts,frame=0,measured,position=0
const current=()=>parts[+$('part').value]
const nearest=()=>Math.round(data.N*current().theta)%data.N
function sample(){
  let t=Math.floor(Math.random()*data.shots)
  measured=data.counts.findIndex(n=>(t-=n)<0)
}
function label(x,y,text,size=12){
  return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" fill="currentColor">'+text+'</text>'
}
function dial(x,y,r,turn,length=1){
  const end=r*.83*length
  return `<g transform="translate(${x},${y})">
  <circle r="${r}" fill="#f5f8fc" stroke="#d7e2ee"/>
  <path d="M-${r} 0H${r} M0 -${r}V${r}" stroke="#dce5ef" stroke-dasharray="2 3"/>
  <g transform="rotate(${-360*turn})" fill="#426da2">
  <path d="M0 0H${end}" stroke="#426da2" stroke-width="2.6"/>
  ${end>6?'<path d="M'+end+' 0l-7 -4v8z"/>':''}
  <circle r="2.6"/></g></g>`
}
// Normalized sum of N evenly spaced unit phasors.
function resultant(N,t){
  t-=Math.round(t)
  const a=Math.abs(t)<1e-13?1:Math.sin(Math.PI*N*t)/(N*Math.sin(Math.PI*t))
  return [(N-1)*t/2+(a<0?.5:0),Math.abs(a)]
}

let stage=0
const fmt=x=>Number(x.toFixed(5))
function begin(values){
  activeGate=values.join(',')==='1,0,0,'+values[3]+',0,1'?phases.indexOf(values[3]):-1
  parts=spectrum(values)
  $('part').replaceChildren(...parts.map(({weight},i)=>new Option('成分 '+(i+1)+' · '+fmt(weight*100)+'%',i)))
  $('part').hidden=parts.length===1
  $('part').value='0'
  $('pick').max=data.N-1
  $('repeat').value=1
  sample()
  go(0)
}
function animate(draw,ms=1350){
  cancelAnimationFrame(frame)
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return draw(1)
  const start=performance.now()
  function tick(now){
    const p=Math.max(0,Math.min(1,(now-start)/ms))
    draw(p*p*(3-2*p))
    if(p<1)frame=requestAnimationFrame(tick)
  }
  tick(start)
}
let activeGate=-1
const phases=['1','i','-1','-i']
const symbols=['1','i','−1','−i']
const direction=['右','上','左','下']
const buttons=[...$('choices').children]
buttons.forEach((b,i)=>b.onclick=()=>{
  if($('settings').reportValidity())preset(['1','0','0',phases[i],'0','1'])
})
function matrix(values,highlight=0){
  return '<span class="mat">'+values.map((v,i)=>'<span class="'+(i>=highlight?'hi':'')+'">'+v+'</span>').join('')+'</span>'
}
function explain(j){
  const {N,bits}=data
  const a=activeGate
  $('choices').hidden=j!==0||a<0
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',a===i))
  const reason=$('reason')
  if(j===3){
    const prob=data.prob[measured]
    reason.textContent=(a>=0?'U で毎回 '+symbols[a]+' 倍（'+a*90+'°）になるので、':'')+
      (prob>1-1e-10?'この番号だけで全ての針がそろい、他の番号では打ち消し合います。':'この番号が出る理論確率は '+fmt(prob*100)+'% です。'+(parts.length>1?'測定には全成分が含まれます。':'目盛りの間の角度では、近くの番号にも確率が分かれます。'))
    return
  }
  const theta=current().theta
  if(j===0&&a>=0){
    const s=symbols[a]
    $('heading').textContent='U をかけると何が変わる？'
    reason.innerHTML='<div class="math">'+matrix(['1','0','0',s],2)+' × '+matrix(['0','1'],1)+' = '+matrix(['0',s],1)+'</div>'

    reason.insertAdjacentHTML('beforeend','左が操作 U、右にかける縦の数字が初期状態 |1⟩ です。上が 0、下が 1 なので、U の左列を 0 倍、右列を 1 倍して足すと、<strong>青い右列だけ</strong>が残ります。')
  }else if(j===0){
    reason.textContent='初期状態を、U をかけても向きが位相の分だけ変わる成分（固有状態）に分けます。選んだ成分は 1 回で '+fmt(theta*360)+'° 進みます。'
  }else if(j===1){
    reason.textContent=(a>=0?'U をかけるたびに '+symbols[a]+' 倍です。':'この成分は毎回 '+fmt(theta*360)+'° 進みます。')+
      (bits===3?'3 個の補助ビットが、それぞれ U を 4 回、2 回、1 回かけるスイッチです。たとえば 011 なら 2 + 1 = 3 回です。':bits+' 個の補助ビットで、操作回数を '+N+' 通りに分けます。')
  }else{
    reason.textContent='制御 U の後、測定の直前に補助ビットへ逆QFTをかけます。候補 m に対し、k 番目の針を k × m/N 周戻し、平均したものが振幅 A(m) です。'+N+' 通りの角度を同時に試し、ここでは 1 候補ずつ表示します。'
  }
}
function showGate(){
  const a=activeGate,s=symbols[a]
  $('note').textContent='結果は元の |1⟩ を '+s+' 倍したものです。'+
    (a===1?'複素数の世界では 1 は右、i は上。i をかけると右から上へ、つまり 90° 回ります。':'右向きの 1 に '+s+' をかけると、'+direction[a]+'向きです。')+
    ' この回転は単独では測れません。そこで U をかけない場合と比べます。'
  animate(p=>{
    $('scene').innerHTML=label(170,19,'1 回の操作で起こる変化')+
      dial(170,127,70,p*a/4)+label(256,132,'1',17)+label(170,47,'i',18)+
      label(84,132,'−1',17)+label(170,219,'−i',18)+
      label(170,254,'1 × '+s+' = '+s+'　（'+a*90+'°）',17)
  })
}
function go(j){
  cancelAnimationFrame(frame)
  stage=j
  $('decoder').hidden=j!==3
  $('scene').setAttribute('aria-label','位相を示す針')
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===j))
  $('tune').hidden=j!==2
  $('outcome').hidden=j!==3
  $('part').hidden=parts.length===1||j===3
  $('heading').textContent=['見えない角度を当てよう','回数を変えて比べる','逆量子フーリエ変換','読み取れた角度'][j]
  $('play').textContent=['回数を変えて試す　→','角度を探す　→','測定結果を見る　→','もう一度試す　↺'][j]
  const {N}=data
  circuit(j)
  explain(j)
  if(j===0&&activeGate>=0)return showGate()
  if(j===0){
    $('scene').innerHTML=label(65,61,'はじめ')+dial(65,132,46,0)+
    '<path d="M116 132H220l-6 -5m6 5l-6 5" fill="none" stroke="#8b9fb6" stroke-width="2"/><rect x="143" y="105" width="54" height="54" rx="13" fill="#e6eef8"/>'+
    label(170,140,'U',22)+label(170,184,'1 回')+label(275,61,'操作のあと')+
    '<circle cx="275" cy="132" r="46" fill="#f7f9fc" stroke="#829ab9" stroke-dasharray="4 4"/>'+
    label(275,144,'?',34)+label(170,232,'何度進んだか分かれば、次の向きも分かる',13)
    $('note').textContent='右向きからスタート。U をかけると針が反時計回りに進みます。直接は読めない角度を、回した回数の違いから探ります。'
  }else if(j===1){

    startMotion()
  }else if(j===2){
    $('pick').value=nearest()
    align(0)
  }else{
    $('repeat').value=1
    $('future').open=false
    decode(measured)
  }
}
function clocks(turn,combine){
  const n=Math.min(data.N,8),cols=Math.min(n,4)
  let svg=label(170,14,data.N>8?'先頭の 8 通りを表示':'U をかけた回数')
  for(let j=0;j<n;j++){
    const x=170+(j%cols-(cols-1)/2)*82,y=(n<=4?92:51)+Math.floor(j/4)*78
    svg+=dial(x,y,25,j*turn)+label(x,y+39,j+' 回'+(!combine&&activeGate>=0?' · '+symbols[j*activeGate%4]:''))
  }
  if(combine){
    const [angle,len]=resultant(data.N,turn)
    svg+=dial(76,218,39,angle,len)+label(219,210,'全ての針を足して平均',13)+label(219,236,len>.99999?'ぴったり一致':len<.001?'打ち消し合う':'長さ '+fmt(len),17)
  }else svg+=label(170,226,'隣り合う針の差が、1 回分の角度',15)
  $('scene').innerHTML=svg
}
function align(from){
  const k=+$('pick').value,theta=current().theta,target=k/data.N
  describeCandidate(k)
  animate(p=>clocks(theta-from-(target-from)*p,true),900)
}
function tune(k){
  const old=+$('pick').value/data.N
  $('pick').value=(k+data.N)%data.N
  align(old)
}
function describeCandidate(k){
  const {N,bits}=data
  const theta=current().theta,target=k/N
  const word=k.toString(2).padStart(bits,'0')
  $('candidate').textContent=word+' ↔ '+fmt(360*target)+'°'
  const len=resultant(N,theta-target)[1]
  $('note').textContent='1 回分の差は '+fmt(360*theta)+'° − '+fmt(360*target)+'° = '+fmt(360*(theta-target))+'°。'+
    (len>1-1e-12?'何回分でも差はゼロ。全部が右向きになり、足すと最も強くなります。':
     len<1e-10?'差が積み重なって針が円周に広がり、足すとゼロになります。':'差が積み重なり、針の一部が打ち消し合います。')+
    '測定確率は平均の長さの二乗'+(parts.length>1?'を各成分の割合で重み付けした値':'')+'で、'+word+' は '+fmt(100*data.prob[k])+'% です。'
}
$('pick').oninput=()=>{
  cancelAnimationFrame(frame)
  describeCandidate(+$('pick').value)
  clocks(current().theta-$('pick').value/data.N,true)
}
$('prev').onclick=()=>tune(+$('pick').value-1)
$('next').onclick=()=>tune(+$('pick').value+1)
$('nearest').onclick=()=>tune(nearest())
function decode(value){
  const {N,bits}=data,actual=value===measured
  const binary=k=>k.toString(2).padStart(bits,'0')
  const word=binary(value)
  const angle=fmt(360*value/N)
  $('heading').textContent='測定結果 '+binary(measured)+' は '+fmt(360*measured/N)+'°'
  $('explain').textContent=bits+' 個のビットは、それぞれ 0 か 1。'+(bits===3?'2 × 2 × 2 で ':'')+N+' 通りの並びがあるので、円を '+N+' 等分します。右を 0 番として、反時計回りに数えます。'
  $('restore').hidden=actual
  $('outcome').hidden=!actual
  $('hint').textContent=actual?'各桁を押して、1 の場所を変えてみよう':'実験中 · 測定結果は変わりません'
  const digits=$('digits')
  digits.style.gridTemplateColumns='repeat('+Math.min(4,bits)+',1fr)'
  digits.replaceChildren()
  const terms=[]
  for(let i=0;i<bits;i++){
    const weight=N>>(i+1)
    const b=document.createElement('button')
    b.setAttribute('aria-pressed',word[i]==='1')
    b.setAttribute('aria-label',(i+1)+' 桁目、'+weight+' 目盛り分')
    b.innerHTML='<strong>'+word[i]+'</strong><small>'+weight+' 目盛り</small>'
    b.onclick=()=>{decode(value^weight);digits.children[i].focus({preventScroll:true})}
    digits.append(b)
    terms.push(Number(word[i])*weight)
  }
  const turn=value/N
  let marks=''
  const step=Math.max(1,N/32)
  for(let k=0;k<N;k+=step){
    const a=tau*k/N
    const x=Math.cos(a),y=-Math.sin(a)
    const major=k%(N/Math.min(N,8))===0
    marks+='<path d="M'+(170+59*x)+' '+(101+59*y)+' L'+(170+69*x)+' '+(101+69*y)+'" stroke="#90a5be"/>'
    if(major)marks+=label(170+84*x,106+84*y,String(k),13)
  }
  $('scene').setAttribute('aria-label',word+' は '+N+' 等分した円の '+value+' 番、'+angle+' 度')
  animate(p=>{
    const t=turn*p,a=t*tau
    $('scene').innerHTML=dial(170,101,69,t)+
      '<path d="M170 101H239 A69 69 0 '+(t>.5?1:0)+' 0 '+(170+69*Math.cos(a))+' '+(101-69*Math.sin(a))+' Z" fill="#547fba" opacity=".16"/>'+
      marks+'<circle cx="'+(170+69*Math.cos(a))+'" cy="'+(101-69*Math.sin(a))+'" r="5" fill="#315f9b"/>'+
      label(170,215,word+' → 目盛り番号 '+value,15)+label(170,248,value+' / '+N+' 周 = '+angle+'°',21)
  },550)
  const explanation=bits===3&&value===2?'真ん中の 1 だけが有効なので、2 目盛り進みます。1 目盛りは 360° ÷ 8 = 45°。つまり 2 × 45° = 90°、ちょうど ¼ 周です。':
    '1 の桁の目盛りだけを足すと '+(bits<=6?terms.join(' + ')+' = ':'')+value+'。1 目盛りは '+fmt(360/N)+'° です。'
  $('note').textContent=explanation+(actual?' これが U を 1 回かけたときの位相の推定値です。':'')+(N>8?' 図の番号は一部だけ表示しています。':'')
  if(actual&&$('future').open)predict(previous)
}
$('restore').onclick=()=>decode(measured)
$('future').ontoggle=()=>{if($('future').open&&stage===3)predict(0)}
let previous=1
function predict(from){
  const {N,bits}=data,est=measured/N,n=+$('repeat').value
  previous=n
  const distance=p=>Math.abs(p.theta-est-Math.round(p.theta-est))
  const truth=parts.reduce((a,b)=>distance(a)<distance(b)?a:b).theta
  const error=Math.abs((est-truth)*n-Math.round((est-truth)*n))
  $('read').textContent=n+' 回後の予測　'+fmt((est*n%1)*360)+'°'

  animate(p=>{
    const r=from+(n-from)*p
    $('prediction').innerHTML=label(170,23,measured+' / '+N+' 周 × 360°',14)+label(170,62,'1 回で '+fmt(360*est)+'°',27)+
      dial(89,150,53,est*r)+dial(251,150,53,truth*r)+label(89,224,'推定値から予測',13)+label(251,224,'元の行列で確認',13)+
      label(170,256,p===1?(error<1e-9?'✓　向きが一致':'向きのずれ　'+fmt(error*360)+'°'):'',15)
  },550)
}
$('repeat').oninput=()=>predict(previous)
tabs.forEach((b,j)=>b.onclick=()=>go(j))
$('play').onclick=()=>{if(stage===3)sample();go((stage+1)%4)}
$('part').onchange=()=>go(stage)

