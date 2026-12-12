import json,urllib.request,pathlib,datetime
pairs={"BTC":"XBTUSD","ETH":"ETHUSD","SOL":"SOLUSD"}
markets={}
for k,p in pairs.items():
 with urllib.request.urlopen("https://api.kraken.com/0/public/OHLC?pair="+p+"&interval=1",timeout=20) as r:d=json.load(r)
 if d["error"]:raise RuntimeError(d["error"])
 rows=next(v for key,v in d["result"].items() if key!="last")[:-1]
 values=[[int(x[0]),*[float(x[j]) for j in (1,2,3,4,6)]] for x in rows]
 # reject gaps; retain last contiguous run, never invent candles
 start=0
 for i in range(1,len(values)):
  if values[i][0]-values[i-1][0]!=60:start=i
 values=values[start:]
 if len(values)<200:raise RuntimeError("Insufficient contiguous data "+k)
 markets[k]=values
out=pathlib.Path(__file__).resolve().parents[1]/"web"/"market.json"
out.write_text(json.dumps({"source":"Kraken public minute OHLC","retrieved_at":datetime.datetime.now(datetime.timezone.utc).isoformat(),"markets":markets},separators=(",",":")))
print({k:len(v) for k,v in markets.items()})
