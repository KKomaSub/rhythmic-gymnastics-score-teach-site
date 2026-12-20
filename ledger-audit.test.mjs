import test from 'node:test'
import assert from 'node:assert/strict'
import {auditEvents} from './tools/ledger-audit.mjs'

test('a zero-value review prompt is not a priced DA or a missed slot',()=>{
 const a=auditEvents([
  {t:1,code:'daRoll',airReview:true},
  {t:2,code:'daRoll'},
  {t:2,code:'daRoll'},
  {t:3,code:'circleReview'},
  {t:9,code:'daRoll'}
 ],{from:0,to:4})
 assert.equal(a.panels.app.detected,3)
 assert.equal(a.panels.app.counted,1)
 assert.equal(a.panels.app.held,1)
 assert.equal(a.panels.app.rejected,1)
 assert.equal(a.panels.app.outside,1)
 assert.equal(a.decisions.length,4)
 assert.equal(a.decisions.filter(q=>q.reason).length,3)
})

test('deductions and difficulty stay in separate buckets, including an invalid parent',()=>{
 const a=auditEvents([
  {t:.5,code:'rhythm'}, {t:1,code:'torsoMedium'},
  {t:3,code:'daCatchPass',start:2.8,end:3.25,dbAt:2.95}
 ])
 assert.equal(a.panels.app.rejected,1)
 assert.equal(a.panels.app.counted,0)
 assert.equal(a.panels.a.counted,1)
 assert.equal(a.panels.e.counted,1)
 assert.equal(a.panels.body.detected,0)
})
