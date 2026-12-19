import test from 'node:test'
import assert from 'node:assert/strict'
import {readRankings} from './public/panel.mjs'
test('compact entries keep their own names with missing places',()=>{
 const rows=readRankings(`| **예선 순위** | **선수명 (국가)** | **총점 (DB / DA / A / E)** | |
 |---|---|---|
 | **1위** | **가** | **28.500** (8.3 / 4.1 / 8.100 / 8.000) | |
 |  |   |  |
 | **3위** | **나** | **27.500** (7.3 / 4.1 / 8.100 / 8.000) | |`)
 assert.deepEqual(rows.map(r=>[r.name,r.body,r.total]),[['1위 가',8300,28500],['3위 나',7300,27500]])
 assert.equal(readRankings('|1위|가|29.2 (8.3/4.1/8.100/8.000)|').length,0)
})
test('horizontal scores require labeled columns and a consistent penalty',()=>{
 const header='|순위|선수명 (국가)|DB|DA|D|A|E|Pen|총점|\n'
 const row='|1|가|8.1|4.2|12.300|8.150|8.200|−0.050|28.600| |'
 assert.equal(readRankings(header+row)[0].p,50)
 assert.equal(readRankings(header+row.replace('−','-'))[0].a,8150)
 for(const s of [row,header+row.replace('12.300','12.2'),header+row.replace('−0.050','0'),header.replace('|A|E|','|E|A|')+row])assert.deepEqual(readRankings(s),[])
})
