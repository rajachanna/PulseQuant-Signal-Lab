// Research simulator only. No broker adapter, account credentials or order endpoints.
export const DEFAULT=Object.freeze({minutes:2,stake:10,payout:.8,lossLimit:60,profitLimit:100,threshold:.36,initial:1000});
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length,ema=(x,n)=>x.reduce((a,v,i)=>i?a+(v-a)*2/(n+1):v,x[0]),clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
export function validate(rows){if(!Array.isArray(rows)||rows.length<200)throw Error("Need 200+ minute candles");rows.forEach((r,i)=>{if(r.length!==6||!r.every(Number.isFinite)||r[3]<=0||r[2]<Math.max(r[1],r[4])||r[3]>Math.min(r[1],r[4])||r[5]<0||(i&&r[0]-rows[i-1][0]!==60))throw Error("Invalid/gapped minute data at "+i)});return rows}
export function aggregate(rows,end,n){const buckets=[];for(let i=0;i<=end;i++){const r=rows[i],t=Math.floor(r[0]/(60*n))*60*n,last=buckets.at(-1);if(last&&last[0]===t){last[2]=Math.max(last[2],r[2]);last[3]=Math.min(last[3],r[3]);last[4]=r[4];last[5]+=r[5];last[6]++}else buckets.push([...r.slice(0,1).map(()=>t),...r.slice(1),1])}return buckets.filter(r=>r[6]===n&&r[0]+60*n<=rows[end][0]+60).map(r=>r.slice(0,6))}
export function signal(bars){if(bars.length<24)return null;const c=bars.slice(-24).map(r=>r[4]),p=c.at(-1),returns=c.slice(1).map((v,i)=>Math.log(v/c[i])),sd=Math.max(.0001,Math.sqrt(mean(returns.map(x=>(x-mean(returns))**2)))),trend=Math.tanh(Math.log(ema(c,5)/ema(c,16))/(sd*1.7)),momentum=Math.tanh(Math.log(p/c.at(-4))/(sd*Math.sqrt(3))),m=mean(c.slice(-12)),reversion=-Math.tanh(Math.log(p/m)/(sd*2.5)),score=.55*trend+.35*momentum+.1*reversion;return {trend,momentum,reversion,score,volatility:sd,regime:Math.abs(trend)>.55?"TREND":"MIXED",direction:score>=0?"CALL":"PUT"}}
export class Lab{
 constructor(rows,options={}){this.rows=validate(rows);this.cfg={...DEFAULT,...options};const c=this.cfg;if(![2,5].includes(c.minutes)||!Number.isFinite(c.stake)||c.stake<=0||c.stake>c.initial||!Number.isFinite(c.payout)||c.payout<=0||c.payout>1||!Number.isFinite(c.lossLimit)||c.lossLimit<=0||!Number.isFinite(c.profitLimit)||c.profitLimit<=0||!Number.isFinite(c.threshold)||c.threshold<0||c.threshold>1||!Number.isFinite(c.initial)||c.initial<=0)throw Error("Invalid simulation settings");this.i=149;this.cash=c.initial;this.dayStart=this.cash;this.day=this.utcDay(rows[this.i][0]+60);this.pending=null;this.open=null;this.trades=[];this.events=[];this.history=[{t:rows[this.i][0]+60,equity:this.cash}];this.peak=this.cash;this.maxDD=0;this.auto=true;this.sig=null;this.status="WARMED UP";this.decide()}
 utcDay(t){return new Date(t*1000).toISOString().slice(0,10)}
 get equity(){return this.cash+(this.open?.stake||0)}
 get done(){return this.i>=this.rows.length-1}
 get pnl(){return this.cash+(this.open?.stake||0)-this.cfg.initial}
 get dayPnl(){return this.equity-this.dayStart}
 log(kind,text){this.events.push({t:this.rows[this.i][0]+60,kind,text})}
 decide(){const c=this.cfg,r=this.rows[this.i];if((r[0]+60)%(60*c.minutes)!==0)return;this.sig=signal(aggregate(this.rows,this.i,c.minutes));if(!this.sig)return;
 if(!this.auto){this.status="SIGNALS ONLY";this.log("SIGNAL",this.sig.direction+" score "+this.sig.score.toFixed(2));return}
 if(this.open||this.pending){this.status="EXPIRY PENDING";return}
 if(this.dayPnl<=-c.lossLimit||this.dayPnl>=c.profitLimit||this.dayPnl-c.stake< -c.lossLimit||this.cash<c.stake){this.status="RISK LOCK";this.log("BLOCK","Daily limit or insufficient paper capital");return}
 if(Math.abs(this.sig.score)<c.threshold){this.status="NO TRADE · FILTER";return}
 if(this.i+c.minutes>this.rows.length-1){this.status="END OF SAMPLE";return}
 this.pending={signalIndex:this.i,direction:this.sig.direction,score:this.sig.score};this.status="QUEUED";this.log("SIGNAL",this.sig.direction+" · next minute open · "+c.minutes+"m expiry");
 }
 step(){if(this.done)return false;this.i++;const r=this.rows[this.i],c=this.cfg,day=this.utcDay(r[0]);if(day!==this.day){this.day=day;this.dayStart=this.equity}
 if(this.pending){const p=this.pending;this.pending=null;if(this.auto&&this.cash>=c.stake&&this.dayPnl-c.stake>=-c.lossLimit&&this.dayPnl<c.profitLimit){this.cash-=c.stake;this.open={...p,entryIndex:this.i,expiryIndex:this.i+c.minutes-1,entry:r[1],stake:c.stake,payout:c.payout,entryTime:r[0],expiryTime:r[0]+60*c.minutes};this.log("OPEN",p.direction+" paper contract entered");this.status="POSITION OPEN"}}
 if(this.open&&this.i===this.open.expiryIndex){const p=this.open;const diff=r[4]-p.entry,outcome=diff===0?"PUSH":(p.direction==="CALL"?diff>0:diff<0)?"WIN":"LOSS",pnl=outcome==="WIN"?p.stake*p.payout:outcome==="LOSS"?-p.stake:0;this.cash+=p.stake+pnl;this.trades.push({...p,exit:r[4],outcome,pnl});this.open=null;this.log(outcome,"Expiry settled "+pnl.toFixed(2));this.status="SETTLED"}
 this.peak=Math.max(this.peak,this.equity);this.maxDD=Math.max(this.maxDD,1-this.equity/this.peak);this.history.push({t:r[0]+60,equity:this.equity});this.decide();return true}
}
export function summary(a){const win=a.trades.filter(t=>t.outcome==="WIN").length,loss=a.trades.filter(t=>t.outcome==="LOSS").length,push=a.trades.length-win-loss;return {win,loss,push,winRate:win+loss?win/(win+loss):null,breakeven:1/(1+a.cfg.payout),pnl:a.pnl,drawdown:a.maxDD,settled:a.trades.length}}
