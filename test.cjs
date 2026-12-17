const assert=require('node:assert/strict')
const fs=require('node:fs')
const simulateQPE=new Function(fs.readFileSync('engine.js','utf8')+';return simulate')()
const phase=['1','0','0','i']
for(let bits=2;bits<=16;bits++){
  const {counts,N,prob}=simulateQPE([...phase,'0','1'],bits,1024)
  assert.equal(counts[N/4],1024)
  assert.equal(prob[N/4],1)
}
const {prob}=simulateQPE(['0','1','1','0','0','-i'],4,100)
assert.equal(prob[0],.5)
assert.equal(prob[8],.5)
assert.throws(()=>simulateQPE([...phase,'1','1'],3,10))
assert.throws(()=>simulateQPE(['1','1','0','1','1','0'],3,10))
