let power=0
function circuit(j){
  const {bits,N}=data
  const rows=bits===3?[14,38,62]:[38]
  let svg=''
  const wire=(x,y,X,Y)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="#8498ae"/>'
  const box=(x,y,w,h,name,step)=>'<rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" rx="5" fill="'+(step===j?'#d7e8fc':'#f3f6fa')+'" stroke="'+(step===j?'#4773aa':'#d8e1eb')+'"/>'+label(x,y+4,name,12)
  svg+=wire(36,87,328,87)+label(18,91,'|ψ⟩')
  rows.forEach((y,i)=>{
    const x=bits===3?101+42*i:143
    svg+=label(19,y+4,bits===3?'|0⟩':bits+' 本')+wire(37,y,328,y)+
      box(55,y,26,21,'H',0)+wire(x,y,x,77)+'<circle cx="'+x+'" cy="'+y+'" r="3.4" fill="#385578"/>'+
      box(x,87,bits===3?35:87,21,bits===3?['U⁴','U²','U'][i]:'Uᵏ',1)+box(302,y,42,21,'測定',3)
  })
  $('circuit').innerHTML=svg+box(238,38,62,bits===3?70:30,'逆QFT',2)
  $('motion').hidden=j!==1
  $('equation').innerHTML=[
    'U |ψ⟩ = e<sup>2πiθ</sup> |ψ⟩　φ = 2πθ rad',
    'U<sup>k</sup> |ψ⟩ = e<sup>2πikθ</sup> |ψ⟩<br>e<sup>2πikθ</sup> = cos(2πkθ) + i sin(2πkθ)',
    'A(m) = (1/N) ∑<sub>k=0</sub><sup>N−1</sup> e<sup>2πik(θ − m/N)</sup><br>P(m | θ) = |A(m)|²　 N = '+N,
    'θ̂ = m / '+N+'　 φ̂ = 360° × θ̂'
  ][j]
}
function projection(t){
  power=t
  const theta=current().theta,max=+$('power').max
  const angle=tau*t*theta, x=83+57*Math.cos(angle),y=98-57*Math.sin(angle)
  const X=k=>171+151*k/max
  const Y=(k,s)=>s?184-33*Math.cos(tau*k*theta):66-33*Math.sin(tau*k*theta)
  const line=(x,y,a,b,c='#cbd6e4',d='')=>`<path d="M${x} ${y}L${a} ${b}" stroke="${c}" stroke-dasharray="${d||'none'}"/>`
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
  const blue='#365f9a',teal='#287a77'
  let svg=label(83,16,'単位円')+label(245,16,'虚部 sin · 上下の影')+label(245,135,'実部 cos · 左右の影')+
    '<circle cx="83" cy="98" r="57" stroke="#d3dfeb" fill="#f7fafc"/>'+
    line(15,98,151,98)+line(83,30,83,166)+label(151,92,'Re',10)+label(68,35,'Im',10)+
    line(x,y,83,y,teal,'3 2')+line(x,y,x,98,blue,'3 2')+
    line(83,98,x,y,'#243c5d')+dot(x,98,4,blue)+dot(83,y,4,teal)+dot(x,y,4,'#223046')+
    label(80,194,'Re  '+Math.cos(angle).toFixed(3).replace('-0.000','0.000'),13)+
    label(80,215,'Im  '+Math.sin(angle).toFixed(3).replace('-0.000','0.000'),13)
  for(const s of [0,1]){
    const c=s?blue:teal,mid=s?184:66
    svg+=line(171,mid,328,mid)+line(171,mid-33,171,mid+33)+line(X(t),mid-33,X(t),mid+33,c,'3 3')
    let path='M'+X(0)+' '+Y(0,s)
    for(let i=1;i<=Math.ceil(t*32);i++){
      const k=Math.min(t,i/32)
      path+='L'+X(k)+' '+Y(k,s)
    }
    svg+='<path d="'+path+'" fill="none" stroke="'+c+'" stroke-width="1.6"/>'
    for(let k=0;k<=t;k++)svg+=dot(X(k),Y(k,s),2.7,c)
    svg+=dot(X(t),Y(t,s),3.4,c)
  }
  const k=Math.floor(t)
  $('power').value=k
  $('scene').innerHTML=svg+label(170,252,t!==k?'補間中　'+k+' 回 → '+(k+1)+' 回':'k = '+k+' 回　累積角 '+fmt(360*k*theta)+'°'+(activeGate>=0?'　係数 '+symbols[k*activeGate%4]:''),14)
}
function halt(){
  cancelAnimationFrame(frame)
  frame=0
  $('pause').textContent='▶ 再生'
}
function sweep(end){
  halt()
  const start=power
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return projection(end)
  const time=performance.now()
  $('pause').textContent='一時停止'
  function tick(now){
    const t=Math.min(end,start+Math.max(0,now-time)/1080)
    projection(t)
    if(t>=end)halt()
    else frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
}
function startMotion(){
  $('scene').setAttribute('aria-label','単位円上の複素数と実部・虚部の波形')
  $('power').max=Math.min(15,data.N-1)
  $('sampleInfo').textContent='横軸は操作回数 k（0〜'+$('power').max+'）。丸印が整数回の値です。曲線と途中の回転は説明用の補間です。'
  $('note').textContent='H で全ての |k⟩ を同じ振幅で重ねます。制御 U の後、補助側の各 |k⟩ の係数はこの複素数の 1/√N 倍です。これが位相キックバックです。影は確率ではありません。'
  projection(0)
  sweep(+$('power').max)
}
$('power').oninput=()=>{halt();projection(+$('power').value)}
$('pause').onclick=()=>{
  if(frame){halt();projection(Math.round(power));return}
  if(power>=+$('power').max)projection(0)
  sweep(+$('power').max)
}
$('once').onclick=()=>{
  halt()
  if(power>=+$('power').max)projection(0)
  sweep(Math.floor(power)+1)
}
$('rewind').onclick=()=>{projection(0);sweep(+$('power').max)}
reset()

