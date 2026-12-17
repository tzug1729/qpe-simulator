function parse(s){
  s=s.replace(/\s/g,'').replace(/−/g,'-')
  const n='(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)(?:[eE][+-]?[0-9]+)?'
  const m=s.match(new RegExp('^([+-]?'+n+')?([+-]?(?:'+n+')?i)?$'))
  if(!s||!m||(m[1]&&m[2]&&!/^[+-]/.test(m[2]))) throw Error('複素数は 0.6+0.8i の形式で入力してください。')
  const imag=m[2]?.slice(0,-1) ?? '0'
  return [Number(m[1]||0),Number(/^[+-]?$/.test(imag)?imag+'1':imag)]
}
function simulate(values,bits,shots){
  const [a,b,c,d,x,y]=values.map(parse)
  const norm=([r,i])=>r*r+i*i
  const dot=([r,i],[s,j])=>[r*s+i*j,r*j-i*s]
  const p=dot(a,b),q=dot(c,d)
  if(!(Math.hypot(norm(a)+norm(c)-1,norm(b)+norm(d)-1,p[0]+q[0],p[1]+q[1])<1e-10))
    throw Error('U の各列の長さを 1 にし、列同士が直交するようにしてください。')
  if(!(Math.abs(norm(x)+norm(y)-1)<1e-10)) throw Error('初期状態は |α|² + |β|² = 1 にしてください。')
  const N=2**bits
  const re=new Float64Array(N), im=new Float64Array(N), prob=new Float64Array(N)
  const mul=([r,i],[s,j])=>[r*s-i*j,r*j+i*s]
  const add=([r,i],[s,j])=>[r+s,i+j]
  // Each control doubles the number of branches: branch k carries U^k |ψ>.
  let u=x,v=y
  const R=new Float64Array(N),I=new Float64Array(N)
  for(let k=0;k<N;k++){
    re[k]=u[0]; im[k]=u[1]; R[k]=v[0]; I[k]=v[1]
    const next=add(mul(a,u),mul(b,v))
    v=add(mul(c,u),mul(d,v)); u=next
  }
  // Negative exponent for Qiskit's inverse QFT. Trace out the target.
  for(const [r,i] of [[re,im],[R,I]]){
    for(let k=1,j=0;k<N;k++){
      let t=N>>1
      while(j&t){j^=t;t>>=1}
      j^=t
      if(k<j){[r[k],r[j]]=[r[j],r[k]];[i[k],i[j]]=[i[j],i[k]]}
    }
    for(let h=1;h<N;h*=2) for(let j=0;j<h;j++){
      const f=Math.cos(Math.PI*j/h),g=Math.sin(Math.PI*j/h)
      for(let k=j;k<N;k+=2*h){
        const z=k+h,l=f*r[z]+g*i[z],m=f*i[z]-g*r[z]
        r[z]=r[k]-l;i[z]=i[k]-m;r[k]+=l;i[k]+=m
      }
    }
    for(let k=0;k<N;k++) prob[k]+=(r[k]**2+i[k]**2)/N**2
  }
  const cumulative=new Float64Array(N), counts=new Uint32Array(N)
  let total=0
  for(let k=0;k<N;k++) cumulative[k]=total+=prob[k]
  for(let j=0;j<shots;j++){
    const t=Math.random()*total
    let l=0,h=N-1
    while(l<h){const m=(l+h)>>1;if(t<cumulative[m])h=m;else l=m+1}
    counts[l]++
  }
  return {prob,counts,N,bits,shots}
}
const tau=2*Math.PI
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
