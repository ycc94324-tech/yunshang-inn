// 云上客栈 联机服务器：零依赖，node server.js 即可运行（Node 18 以上）
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),zlib=require('zlib');
const {Table}=require('./engine.js');
const PORT=process.env.PORT||3000,page=Buffer.from(fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace('<script>window.ART=','<script>window.YN_WS=1;window.ART=')),gz=zlib.gzipSync(page);
const art=new Map(fs.readdirSync(__dirname).filter(f=>/\.(webp|mp3)$/.test(f)).map(f=>['/'+f,fs.readFileSync(path.join(__dirname,f))]));
const rooms=new Map(),MAXROOM=2000;
const srv=http.createServer((q,s)=>{const u=q.url.split('?')[0];if(u==='/health'){s.end('ok');return}const im=art.get(u);if(im){s.writeHead(200,{'content-type':u.endsWith('mp3')?'audio/mpeg':'image/webp','content-length':im.length,'cache-control':'public, max-age=31536000, immutable'});s.end(im);return}if(u!=='/'&&u!=='/index.html'){s.writeHead(404);s.end('not found');return}
  const z=/gzip/.test(q.headers['accept-encoding']||'');s.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-cache','x-content-type-options':'nosniff',vary:'accept-encoding',...(z?{'content-encoding':'gzip'}:{})});s.end(z?gz:page)});
// ---- 精简 WebSocket ----
function frame(op,b){const n=b.length;let h;if(n<126)h=Buffer.from([128|op,n]);else if(n<65536){h=Buffer.alloc(4);h[0]=128|op;h[1]=126;h.writeUInt16BE(n,2)}else{h=Buffer.alloc(10);h[0]=128|op;h[1]=127;h.writeBigUInt64BE(BigInt(n),2)}return Buffer.concat([h,b])}
srv.on('upgrade',(q,k)=>{k.on('error',()=>k.destroy());const key=q.headers['sec-websocket-key'];if(q.url.split('?')[0]!=='/ws'||!key){k.destroy();return}
  k.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');k.setNoDelay(true);
  const c={alive:1,miss:0,room:null,id:null,rate:0,send:o=>{if(!k.destroyed&&k.writableLength<1e6)k.write(frame(1,Buffer.from(JSON.stringify(o))))},close(){try{k.end(frame(8,Buffer.alloc(0)))}catch{}}};clients.add(c);c.sock=k;
  let buf=Buffer.alloc(0),parts=[];
  k.on('data',d=>{buf=Buffer.concat([buf,d]);if(buf.length>65536)return k.destroy();for(;;){if(buf.length<2)return;const op=buf[0]&15,fin=buf[0]&128;let n=buf[1]&127,o=2;if(!(buf[1]&128))return k.destroy();if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);o=4}else if(n===127)return k.destroy();if(n>16384)return k.destroy();if(buf.length<o+4+n)return;const m=buf.subarray(o,o+4),p=Buffer.from(buf.subarray(o+4,o+4+n));for(let i=0;i<n;i++)p[i]^=m[i&3];buf=buf.subarray(o+4+n);
    if(op===8){c.close();return}if(op===9){k.write(frame(10,p));continue}if(op===10){c.alive=1;continue}if(op>2)return k.destroy();parts.push(p);if(parts.length>16)return k.destroy();if(fin){const t=Buffer.concat(parts).toString();parts=[];c.alive=1;if(++c.rate>60)return k.destroy();let j;try{j=JSON.parse(t)}catch{continue}try{on(c,j)}catch(e){console.error(e)}}}});
  k.on('close',()=>{clients.delete(c);gone(c)})});
const clients=new Set(),okId=s=>typeof s==='string'&&/^[a-z0-9]{6,60}$/.test(s);
function gone(c){const r=c.room;if(!r)return;c.room=null;if(r.conn.get(c.id)===c){r.conn.delete(c.id);r.t.drop(c.id)}r.idle=Date.now()}
function push(r){r.idle=Date.now();const pub=r.t.pub();for(const[id,c]of r.conn)if(r.t.idx(id)>=0)c.send({t:'view',pub,hand:r.t.hand(id)})}
function newRoom(m){if(rooms.size>=MAXROOM)return null;let code;do code=String(crypto.randomInt(1000,10000));while(rooms.has(code));const r={conn:new Map(),sec:new Map(),idle:Date.now()};r.t=new Table({code,map:m.map,mode:m.mode,lv:m.lv,limit:120000,pace:1500,onchange:()=>{if(!r.q){r.q=1;setImmediate(()=>{r.q=0;push(r)})}}});rooms.set(code,r);return r}
function on(c,m){if(!m||typeof m!=='object'||m.t==='ping')return;
  if(m.t==='create'||m.t==='join'){if(c.room||!okId(m.id)||!okId(m.sec))return;let r;if(m.t==='create'){r=newRoom(m);if(!r)return c.send({t:'no',e:'客栈满了，请稍后再来'})}else{r=rooms.get(String(m.code));if(!r)return c.send({t:'no',e:'没有这个房号，可能已经散桌了'})}
    const s=r.sec.get(m.id);if(s&&s!==m.sec)return c.send({t:'no',e:'座位凭证不对'});const old=r.conn.get(m.id);if(old){old.room=null;r.conn.delete(m.id);old.send({t:'no',e:'你在另一个页面回到了这张桌子'});old.close()}
    c.id=m.id;const e=r.t.join(m.id,m.name,m.av);if(e)return c.send({t:'no',e});c.room=r;r.sec.set(m.id,m.sec);r.conn.set(m.id,c);c.send({t:'in',code:r.t.code});return push(r)}
  const r=c.room;if(!r)return;if(m.t==='bye'){r.conn.delete(c.id);c.room=null;r.t.leave(c.id);return}
  if(m.t==='act'){const e=r.t.action(c.id,m.a);c.send({t:'ack',n:m.n,e})}}
setInterval(()=>{for(const[code,r]of rooms){if(r.conn.size)r.t.tick();const t=Date.now()-r.idle;
  // 桌主长时间离线时，让仍在线的人接手
  const h=r.t.seats[r.t.idx(r.t.host)];if(!h||(!h.on&&Date.now()-h.gone>30000)){const n=r.t.seats.find(s=>!s.bot&&s.on);if(n&&n.id!==r.t.host){r.t.host=n.id;r.t.bump()}}
  if(!r.conn.size&&t>10*60000)rooms.delete(code)}},300);
setInterval(()=>{for(const c of clients){c.rate=0;c.miss=c.alive?1:c.miss+1;c.alive=0;if(c.miss>10)c.sock.destroy();else if(c.miss%3===0)c.sock.write(frame(9,Buffer.alloc(0)))}},3000);
srv.listen(PORT,()=>console.log('云上客栈已开门：http://localhost:'+PORT));
