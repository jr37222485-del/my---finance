(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FinanceCore=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const n=v=>Number(v)||0;
  function calculatePortfolio(trades=[],legacy=[],quotes=[],now=new Date()){
    const by={};
    const ordered=[...trades].sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
    for(const t of ordered){
      const symbol=String(t.symbol||'').trim();if(!symbol)continue;
      const market=t.market||'',key=market+'_'+symbol;
      const s=by[key]||(by[key]={symbol,market,horizon:t.horizon||'長期',name:t.name||symbol,quantity:0,cost:0,invested:0,realized:0,dividends:0,flows:[],currency:t.currency||'TWD',twdCost:0,missingCostRate:false});
      const q=n(t.quantity),price=n(t.price),fee=n(t.fee)+n(t.tax),date=t.date,costRate=n(t.costRate);
      if(t.type==='買進'){
        const addCost=q*price+fee;
        s.cost+=addCost;s.invested+=addCost;s.quantity+=q;
        if(s.currency!=='TWD'){if(costRate>0)s.twdCost+=addCost*costRate;else s.missingCostRate=true}
        if(date)s.flows.push({date,amount:-addCost});
      }
      else if(t.type==='賣出'){
        const avg=s.quantity?s.cost/s.quantity:0;
        if(s.currency!=='TWD'&&s.cost>0&&!s.missingCostRate){s.twdCost-=(q*avg)*(s.twdCost/s.cost)}
        s.realized+=q*price-fee-q*avg;s.cost-=q*avg;s.quantity-=q;
        if(s.quantity<=0){s.quantity=0;s.cost=0;s.twdCost=0;s.missingCostRate=false}
        if(date)s.flows.push({date,amount:q*price-fee});
      }
      else if(t.type==='現金股利'){s.dividends+=n(t.amount)-n(t.fee);if(date)s.flows.push({date,amount:n(t.amount)-n(t.fee)})}
      else if(t.type==='股票股利')s.quantity+=q;
      else if(t.type==='分割/合併')s.quantity*=n(t.ratio)||1;
    }
    for(const old of legacy){
      const symbol=String(old.symbol||old.title||'').trim(),market=old.market||'',key=market+'_'+symbol;
      if(!symbol||by[key])continue;
      const quantity=n(old.quantity),cost=quantity*n(old.cost||old.price),costRate=n(old.costRate);
      by[key]={symbol,market,horizon:old.horizon||'長期',name:old.name||old.title||symbol,quantity,cost,invested:cost,realized:0,dividends:0,flows:[],currency:old.currency||'TWD',legacy:true,twdCost:costRate>0?cost*costRate:0,missingCostRate:costRate<=0};
    }
    return Object.values(by).map(s=>{
      const matches=quotes.filter(q=>q.symbol===s.symbol&&(!s.market||!q.market||(s.market==='上市'?q.market==='TWSE'||q.market==='上市':s.market==='上櫃'?q.market==='TPEx'||q.market==='上櫃':q.market===s.market))&&n(q.close??q.price)>0);
      const quote=matches.find(q=>!q.manual)||matches[0]||{};
      const price=n(quote.close??quote.price),mv=s.quantity*price,date=quote.date||quote.priceDate||'';
      const avgCostRate=s.currency!=='TWD'&&!s.missingCostRate&&s.cost>0&&s.twdCost>0?s.twdCost/s.cost:null;
      return {...s,avg:s.quantity?s.cost/s.quantity:0,price,mv,unrealized:mv-s.cost,quoteDate:date,source:quote.source||'',manualQuote:!!quote.manual,avgCostRate,stale:!date||now.getTime()-new Date(date).getTime()>4*86400000};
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
  function calculateInstallment(input={}){
    const rawP=input.principal,rawM=input.months,rawR=input.annualRate===undefined?0:input.annualRate,rawF=input.fee===undefined?0:input.fee;
    const principal=Number(rawP),months=Number(rawM),annualRate=Number(rawR),fee=Number(rawF);
    if(rawP===''||rawP===null||rawP===undefined||!Number.isFinite(principal)||principal<=0||!Number.isInteger(principal)){
      return {ok:false,error:'分期本金請輸入大於 0 的整數（元）'};
    }
    if(rawM===''||rawM===null||rawM===undefined||!Number.isFinite(months)||!Number.isInteger(months)||months<1||months>600){
      return {ok:false,error:'分期期數請輸入 1 至 600 之間的整數'};
    }
    if(rawR===''||rawR===null||rawR===undefined||!Number.isFinite(annualRate)||annualRate<0||annualRate>100){
      return {ok:false,error:'年利率請輸入 0% 至 100% 之間的數值'};
    }
    if(rawF===''||rawF===null||rawF===undefined||!Number.isFinite(fee)||fee<0||!Number.isInteger(fee)){
      return {ok:false,error:'一次性手續費請輸入 0 以上的整數（元）'};
    }
    const r=annualRate/100/12;
    let rawMonthly=0;
    if(r===0){
      rawMonthly=principal/months;
    }else{
      const factor=Math.pow(1+r,months);
      rawMonthly=(principal*r*factor)/(factor-1);
    }
    let monthlyPayment=Math.round(rawMonthly);
    if(r===0&&months>1&&monthlyPayment*(months-1)>principal){
      monthlyPayment=Math.floor(rawMonthly);
    }
    const schedule=[];
    let remaining=principal,totalInterest=0;
    for(let period=1;period<=months;period++){
      const interest=r===0?0:Math.round(remaining*r);
      let principalPart,payment;
      if(period===months){
        principalPart=remaining;
        payment=principalPart+interest;
        remaining=0;
      }else if(r===0){
        principalPart=Math.min(remaining,monthlyPayment);
        payment=principalPart;
        remaining-=principalPart;
      }else{
        principalPart=Math.min(remaining,Math.max(0,monthlyPayment-interest));
        payment=principalPart+interest;
        remaining-=principalPart;
      }
      totalInterest+=interest;
      schedule.push({period,payment,principal:principalPart,interest,remaining});
    }
    const lastPayment=schedule[schedule.length-1].payment;
    const totalCost=totalInterest+fee;
    const totalRepayment=principal+totalCost;
    return {ok:true,principal,months,annualRate,fee,monthlyPayment,lastPayment,totalInterest,totalCost,totalRepayment,schedule};
  }
  return {calculatePortfolio,calculateXirr,calculateInstallment};
});
