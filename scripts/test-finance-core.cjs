const test=require('node:test');
const assert=require('node:assert/strict');
const Core=require('../finance-core.js');
const quote=[{symbol:'2330',market:'TWSE',close:110,date:'2026-12-10',source:'TWSE OpenAPI'}];
const at=new Date('2026-12-10T12:00:00Z');
const run=trades=>Core.calculatePortfolio(trades,[],quote,at)[0];

test('1. buy records quantity and fee-inclusive average cost',()=>{const p=run([{type:'買進',symbol:'2330',quantity:10,price:100,fee:5,date:'2026-01-01'}]);assert.equal(p.quantity,10);assert.equal(p.cost,1005);assert.equal(p.avg,100.5)});
test('2. multiple buys use weighted average cost',()=>{const p=run([{type:'買進',symbol:'2330',quantity:10,price:100,date:'2026-01-01'},{type:'買進',symbol:'2330',quantity:10,price:120,date:'2026-01-02'}]);assert.equal(p.quantity,20);assert.equal(p.avg,110)});
test('3. partial sale realizes gain at average cost',()=>{const p=run([{type:'買進',symbol:'2330',quantity:10,price:100,fee:5,date:'2026-01-01'},{type:'賣出',symbol:'2330',quantity:4,price:120,fee:5,tax:1,date:'2026-02-01'}]);assert.equal(p.quantity,6);assert.equal(p.realized,72)});
test('4. cash dividend subtracts fee',()=>{const p=run([{type:'現金股利',symbol:'2330',amount:100,fee:2,date:'2026-03-01'}]);assert.equal(p.dividends,98)});
test('5. stock dividend adds shares without changing total cost',()=>{const p=run([{type:'買進',symbol:'2330',quantity:10,price:100,date:'2026-01-01'},{type:'股票股利',symbol:'2330',quantity:2,date:'2026-03-01'}]);assert.equal(p.quantity,12);assert.equal(p.cost,1000);assert.equal(p.avg,1000/12)});
test('6. split changes shares and average cost, not total cost',()=>{const p=run([{type:'買進',symbol:'2330',quantity:10,price:100,date:'2026-01-01'},{type:'分割/合併',symbol:'2330',ratio:2,date:'2026-03-01'}]);assert.equal(p.quantity,20);assert.equal(p.cost,1000);assert.equal(p.avg,50)});
test('7. legacy holding remains visible and is marked for XIRR exclusion',()=>{const p=Core.calculatePortfolio([],[{symbol:'2330',quantity:5,cost:80}],quote,at)[0];assert.equal(p.quantity,5);assert.equal(p.mv,550);assert.equal(p.legacy,true);assert.equal(Core.calculateXirr([p],'2026-12-10'),null)});
test('8. missing quote does not pretend cost is market value',()=>{const p=Core.calculatePortfolio([{type:'買進',symbol:'0050',quantity:2,price:50,date:'2026-01-01'}],[],[],at)[0];assert.equal(p.mv,0);assert.equal(p.stale,true)});
test('9. quote older than four days is flagged stale',()=>{const p=Core.calculatePortfolio([{type:'買進',symbol:'2330',quantity:1,price:50,date:'2026-01-01'}],[],[{symbol:'2330',close:60,date:'2026-12-05'}],at)[0];assert.equal(p.stale,true)});
test('10. XIRR is within 0.01 percentage point for a 10% one-year return',()=>{const p={currency:'TWD',legacy:false,mv:1100,flows:[{date:'2024-01-01',amount:-1000}]};const r=Core.calculateXirr([p],'2024-12-31');assert.ok(Math.abs(r-.1)<.0001,`expected about 10%, got ${r*100}%`)});
test('11. zero-interest installment divides principal and adjusts the final payment',()=>{const r=Core.calculateInstallment({principal:1000,months:3,annualRate:0,fee:100});assert.equal(r.ok,true);assert.equal(r.monthlyPayment,333);assert.equal(r.lastPayment,334);assert.equal(r.totalInterest,0);assert.equal(r.totalCost,100);assert.equal(r.totalRepayment,1100);assert.equal(r.schedule.reduce((sum,s)=>sum+s.principal,0),1000)});
test('12. installment rejects invalid principal and period values',()=>{assert.equal(Core.calculateInstallment({principal:0,months:12,annualRate:0,fee:0}).ok,false);assert.equal(Core.calculateInstallment({principal:1000,months:0,annualRate:0,fee:0}).ok,false);assert.equal(Core.calculateInstallment({principal:1000,months:12,annualRate:-1,fee:0}).ok,false)});
