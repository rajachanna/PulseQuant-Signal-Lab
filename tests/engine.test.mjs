import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import {Lab,aggregate,summary} from "../web/engine.mjs";
const m=JSON.parse(fs.readFileSync(new URL("../web/market.json",import.meta.url))).markets;const r=m.BTC;
for(const minutes of [2,5]){
test(minutes+"m exact expiry and causal entry",()=>{const a=new Lab(r,{minutes});while(a.step());assert.ok(a.trades.length);for(const t of a.trades){assert.equal(t.entryIndex,t.signalIndex+1);assert.equal(t.expiryIndex-t.entryIndex+1,minutes);assert.equal(t.entry,r[t.entryIndex][1]);assert.equal(t.exit,r[t.expiryIndex][4]);assert.equal(t.expiryTime-t.entryTime,minutes*60)}});
test(minutes+"m cash reconciliation",()=>{const a=new Lab(r,{minutes});while(a.step()){assert.ok(a.cash>=-1e-8);assert.ok(Math.abs(a.equity-1000-a.trades.reduce((s,t)=>s+t.pnl,0))<1e-7)}assert.equal(a.open,null);assert.equal(summary(a).settled,a.trades.length)});
test(minutes+"m prefix invariance before end boundary",()=>{const a=new Lab(r,{minutes}),b=new Lab(r.slice(0,350),{minutes});while(b.i<330){a.step();b.step()}assert.deepEqual(a.history,b.history);assert.deepEqual(a.trades,b.trades);assert.deepEqual(a.sig,b.sig)});
test(minutes+"m aggregation aligned and completed",()=>{const bars=aggregate(r,220,minutes);assert.ok(bars.length);assert.ok(bars.every(b=>b[0]%(60*minutes)===0&&b[0]+60*minutes<=r[220][0]+60))});
}
test("risk budget blocks entry",()=>{const a=new Lab(r,{stake:10,lossLimit:5});while(a.step());assert.equal(a.trades.length,0)});
test("signal-only mode cannot enter new trades",()=>{const a=new Lab(r);a.auto=false;while(a.step());assert.equal(a.trades.length,0)});
test("invalid configuration rejected",()=>{assert.throws(()=>new Lab(r,{minutes:3}));assert.throws(()=>new Lab(r,{stake:-1}));assert.throws(()=>new Lab(r,{payout:1.2}))});
test("payout and ties arithmetic",()=>{const a=new Lab(r,{threshold:0});while(a.step());for(const t of a.trades)assert.equal(t.pnl,t.outcome==="WIN"?8:t.outcome==="LOSS"?-10:0)});
