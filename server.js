const http = require('http');
const fs = require('fs');
const path = require('path');

loadEnv();
const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.HIGHLIGHTLY_API_KEY || '';
const BASE_URL = (process.env.HIGHLIGHTLY_BASE_URL || 'https://soccer.highlightly.net').replace(/\/+$/, '');
const RAPIDAPI_HOST = process.env.HIGHLIGHTLY_RAPIDAPI_HOST || '';
const ROOT = __dirname;
const MIME = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const cache = new Map();

function loadEnv(){
  const file=path.join(__dirname,'.env');
  if(!fs.existsSync(file))return;
  for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){
    const m=line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^["']|["']$/g,'');
  }
}
function send(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));}
async function providerGet(route){
  if(!API_KEY)throw Object.assign(new Error('HIGHLIGHTLY_API_KEY is missing in .env'),{status:503});
  const key=route;
  const cached=cache.get(key);
  if(cached&&Date.now()-cached.time<30000)return cached.data;
  const headers={'x-rapidapi-key':API_KEY};
  if(RAPIDAPI_HOST)headers['x-rapidapi-host']=RAPIDAPI_HOST;
  const response=await fetch(BASE_URL+route,{headers,signal:AbortSignal.timeout(15000)});
  const body=await response.json().catch(()=>({error:'Provider returned non-JSON response'}));
  if(!response.ok)throw Object.assign(new Error(body.message||body.error||`Highlightly API error ${response.status}`),{status:response.status});
  cache.set(key,{time:Date.now(),data:body});
  return body;
}
function serveStatic(req,res){
  let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  if(pathname==='/')pathname='/index.html';
  const file=path.normalize(path.join(ROOT,pathname));
  if(!file.startsWith(ROOT)){res.writeHead(403);return res.end('Forbidden');}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Not found');}
    res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream'});
    res.end(data);
  });
}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  try{
    if(url.pathname==='/api/health')return send(res,200,{ok:true,configured:!!API_KEY,provider:'Highlightly',quotaNote:'Free plan: 100 requests/day'});
    if(url.pathname==='/api/matches'){
      const date=url.searchParams.get('date')||new Date().toISOString().slice(0,10);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return send(res,400,{error:'date must be YYYY-MM-DD'});
      const data=await providerGet('/matches?'+new URLSearchParams({date,limit:'100'}));
      return send(res,200,data);
    }
    const match=url.pathname.match(/^\/api\/(events|matches)\/(\d+)$/);
    if(match){
      const [,kind,id]=match;
      const data=await providerGet(kind==='events'?`/events/${id}`:`/matches/${id}`);
      return send(res,200,data);
    }
    if(url.pathname.startsWith('/api/'))return send(res,404,{error:'Unknown API route'});
    return serveStatic(req,res);
  }catch(e){return send(res,e.status||502,{error:e.message||'Unexpected server error'});}
});
server.listen(PORT,()=>console.log(`PLAYR running at http://localhost:${PORT}`));
