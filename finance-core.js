(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FinanceCore=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const n=v=>Number(v)||0;
  function calculatePortfolio(trades=[],legacy=[],quotes=[],now=new Date()){
    const by={};
    const ordered=[...trades].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
    for(const t of ordered){
      const symbol=String(t.symbol||'').trim();if(!symbol)continue;
      const market=t.market||'',key=market+'_'+symbol;
      const s=by[key]||(by[key]={symbol,market,horizon:t.horizon||'長期',name:t.name||symbol,quantity:0,cost:0,invested:0,realized:0,dividends:0,flows:[],currency:t.currency||'TWD'});
      const q=n(t.quantity),price=n(t.price),fee=n(t.fee)+n(t.tax),date=t.date;
      if(t.type==='買進'){s.cost+=q*price+fee;s.invested+=q*price+fee;s.quantity+=q;if(date)s.flows.push({date,amount:-(q*price+fee)})}
      else if(t.type==='賣出'){const avg=s.quantity?s.cost/s.quantity:0;s.realized+=q*price-fee-q*avg;s.cost-=q*avg;s.quantity-=q;if(date)s.flows.push({date,amount:q*price-fee})}
      else if(t.type==='現金股利'){s.dividends+=n(t.amount)-n(t.fee);if(date)s.flows.push({date,amount:n(t.amount)-n(t.fee)})}
      else if(t.type==='股票股利')s.quantity+=q;
      else if(t.type==='分割/合併')s.quantity*=n(t.ratio)||1;
    }
    for(const old of legacy){
      const symbol=String(old.symbol||old.title||'').trim(),market=old.market||'',key=market+'_'+symbol;
      if(!symbol||by[key])continue;
      const quantity=n(old.quantity),cost=quantity*n(old.cost||old.price);
      by[key]={symbol,market,horizon:old.horizon||'長期',name:old.name||old.title||symbol,quantity,cost,invested:cost,realized:0,dividends:0,flows:[],currency:old.currency||'TWD',legacy:true};
    }
    return Object.values(by).map(s=>{
      const quote=quotes.find(q=>q.symbol===s.symbol&&(!s.market||(s.market==='上市'?q.market==='TWSE':s.market==='上櫃'?q.market==='TPEx':true)))||{};
      const price=n(quote.close??quote.price),mv=s.quantity*price,date=quote.date||quote.priceDate||'';
      return {...s,avg:s.quantity?s.cost/s.quantity:0,price,mv,unrealized:mv-s.cost,quoteDate:date,source:quote.source||'',stale:!date||now.getTime()-new Date(date).getTime()>4*86400000};
    });
  }
  function calculateXirr(positions,endDate){
    const eligible=positions.filter(p=>p.currency==='TWD'&&!p.legacy),flows=eligible.flatMap(p=>p.flows||[]),mv=eligible.reduce((sum,p)=>sum+n(p.mv),0);
    if(!flows.some(f=>f.amount<0)||!mv)return null;
    flows.push({date:endDate,amount:mv});
    const base=Math.min(...flows.map(f=>new Date(f.date).getTime()));
    const npv=r=>flows.reduce((sum,f)=>sum+n(f.amount)/Math.pow(1+r,(new Date(f.date).getTime()-base)/86400000/365),0);
    let lo=-.9999,hi=10;if(npv(lo)*npv(hi)>0)return null;
    for(let i=0;i<180;i++){const mid=(lo+hi)/2;if(npv(lo)*npv(mid)<=0)hi=mid;else lo=mid}
    return (lo+hi)/2;
  }
  return {calculatePortfolio,calculateXirr};
});
