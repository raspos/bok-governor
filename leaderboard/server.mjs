import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {replayDay} from './replay.mjs';
import {modelRevision} from '../dist/economy.mjs';

const site='https://governor.databrew.co.kr';
const route='/v1/daily';
const seoulDay=ms=>new Date(ms+9*3600000).toISOString().slice(0,10);
const maxBytes=8192;

// Single process with a private, persistent disk. Only derived anonymous
// daily keys and scores survive a request, never IPs or raw action lists.
export function rankingServer({file,now=Date.now}){
 const db=new DatabaseSync(file);
 db.exec(`PRAGMA secure_delete=ON;
  CREATE TABLE IF NOT EXISTS leaderboard (
   day TEXT NOT NULL, player TEXT PRIMARY KEY,
   score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS scores ON leaderboard(score);`);
 const clear=db.prepare('DELETE FROM leaderboard WHERE day<>?');
 const submit=db.prepare(`INSERT INTO leaderboard(day,player,score) VALUES(?,?,?)
   ON CONFLICT(player) DO UPDATE SET score=max(score,excluded.score) RETURNING score`);
 const groups=db.prepare('SELECT score,count(*) AS count FROM leaderboard GROUP BY score ORDER BY score DESC');
 const find=db.prepare('SELECT 1 FROM leaderboard WHERE player=?');
 const count=db.prepare('SELECT count(*) AS n FROM leaderboard');
 const attempts=new Map();
 let minute,used,day;
 function refresh(){
  const time=now(),today=seoulDay(time),bucket=Math.floor(time/60000);
  if(day!==today){clear.run(today);day=today;}
  if(bucket!==minute){minute=bucket;used=0;attempts.clear();}
 }
 refresh();
 const purge=setInterval(refresh,1000);
 purge.unref();
 function report(score){
  let total=0,rank;
  const top=[];
  for(const row of groups.all()){
   const place=total+1;
   if(row.score===score)rank=place;
   if(top.length<5)top.push({rank:place,score:row.score,count:row.count});
   total+=row.count;
  }
  return {day,total,top,rank,score};
 }
 const server=createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192},async(req,res)=>{
  const send=(status,data={})=>{
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff',Vary:'Origin'});
   res.end(status===204?'':JSON.stringify(data));
  };
  try{
   if(req.url==='/health'&&req.method==='GET')return send(200,{ok:true,model:modelRevision});
   if(req.url!==route)return send(404);
   if(req.headers.origin!==site)return send(403);
   res.setHeader('Access-Control-Allow-Origin',site);
   if(req.method==='OPTIONS'){
    res.setHeader('Access-Control-Allow-Methods','POST, GET');
    res.setHeader('Access-Control-Allow-Headers','Content-Type');
    return send(204);
   }
   refresh();
   if(req.method==='GET')return send(200,report());
   if(req.method!=='POST')return send(405);
   if(req.headers['content-type']?.split(';')[0]!=='application/json')return send(415);
   if(Number(req.headers['content-length'])>maxBytes)return send(413);
   if(++used>120)return send(429);
   const chunks=[];
   let size=0;
   for await(const chunk of req){
    size+=chunk.length;
    if(size>maxBytes)return send(413);
    chunks.push(chunk);
   }
   let data;
   try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return send(400);}
   if(data?.model!==modelRevision)return send(412);
   if(data.consent!==true||Object.keys(data).length!==5||
    typeof data.id!=='string'||!/^[a-f0-9]{32}$/.test(data.id)||!Array.isArray(data.actions))return send(400);
   refresh();
   if(data.day!==day)return send(409);
   const key=createHash('sha256').update(day+'/'+data.id).digest('hex');
   const n=attempts.get(key)??0;
   if(n>=6)return send(429);
   attempts.set(key,n+1);
   if(count.get().n>=50000&&!find.get(key))return send(503);
   let score;
   try{score=replayDay(day,data.actions);}catch{return send(422);}
   refresh();
   if(data.day!==day)return send(409);
   return send(200,report(submit.get(day,key,score).score));
  }catch{
   if(!res.headersSent&&!res.destroyed)send(500);
  }
 });
 server.maxConnections=128;
 server.setTimeout(15000);
 server.on('close',()=>{clearInterval(purge);db.close();});
 return server;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const file=process.env.BOK_RANK_DB;
 if(!file)throw Error('Set BOK_RANK_DB to a private SQLite file on the persistent volume.');
 rankingServer({file}).listen(Number(process.env.PORT||8080),'0.0.0.0');
}
