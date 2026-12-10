import {writeFile} from 'node:fs/promises';

const endpoints=[
  {market:'TWSE',source:'TWSE OpenAPI',url:'https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL'},
  {market:'TPEx',source:'TPEx OpenAPI',url:'https://www.tpex.org.tw/openapi/v1/tpex_mainboard_quotes'}
];
function field(row,patterns){return Object.entries(row).find(([k])=>patterns.some(p=>p.test(k)))?.[1]}
function dateValue(v){const s=String(v??'').trim();if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);const compact=s.match(/^(\d{3})(\d{2})(\d{2})$/);if(compact)return `${Number(compact[1])+1911}-${compact[2]}-${compact[3]}`;const m=s.match(/^(\d{2,3})[/-](\d{1,2})[/-](\d{1,2})$/);return m?`${Number(m[1])+1911}-${String(m[2]).padStart(2,'0')}-${String(m[3]).padStart(2,'0')}`:null}
function amount(v){const x=Number(String(v??'').replaceAll(',','').replace(/[—-]/g,''));return Number.isFinite(x)?x:null}
const prices=[];
for(const src of endpoints){
  const res=await fetch(src.url,{headers:{'user-agent':'personal-finance-education-project/1.0'},signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw new Error(`${src.source} returned HTTP ${res.status}`);
  const rows=await res.json();if(!Array.isArray(rows))throw new Error(`${src.source} returned unexpected JSON`);
  let accepted=0;
  for(const row of rows){
    const symbol=String(field(row,[/^(Code|SecuritiesCompanyCode|SecurityCode|股票代號)$/i])??'').trim();
    const close=amount(field(row,[/^(ClosingPrice|Close|收盤價)$/i]));
    const date=dateValue(field(row,[/^(Date|資料日期|日期)$/i]));
    if(!symbol||close===null||close<=0||!date)continue;
    prices.push({symbol,close,date,source:src.source,market:src.market,currency:'TWD'});accepted++;
  }
  console.log(`${src.source}: ${accepted} dated closing prices`);
  if(!accepted)throw new Error(`${src.source} returned no dated quotes; keeping the previous file`);
}
if(!prices.length)throw new Error('No quotes were collected');
prices.sort((a,b)=>(a.market+a.symbol).localeCompare(b.market+b.symbol));
const latest=prices.map(x=>x.date).sort().at(-1);
await writeFile('data/market-prices.json',JSON.stringify({date:latest,prices},null,2));
