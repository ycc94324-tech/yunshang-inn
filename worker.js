// ===== 云上客栈 Cloudflare 版：网页和图片由静态资源直接发出，联机由一个常驻对象管理所有桌子 =====
import X from './engine.js';const{Table}=X;
const KEEP=60*60000,okId=s=>typeof s==='string'&&/^[a-z0-9]{6,60}$/.test(s);
export class Inn{
  constructor(ctx){this.ctx=ctx;this.rooms=new Map();this.clients=new Set();this.timer=null;this.beat=0;
    // 重启后先把存下来的牌局读回来，再接待客人
    ctx.blockConcurrencyWhile(async()=>{for(const[,v]of await ctx.storage.list({prefix:'r:'})){try{if(Date.now()-v.idle<KEEP)this.open(v.t,v)}catch(e){console.error('读取牌局失败',e)}}})}
  open(str,v){const r={conn:new Map(),sec:new Map(v.sec),idle:v.idle,q:0,dirty:false,at:0};r.t=Table.load(str,this.opt(r));r.t.seats.forEach(s=>{if(!s.bot&&s.on){s.on=0;s.gone=Date.now()}});this.rooms.set(r.t.code,r)}
  opt(r,m){return{...m,limit:120000,pace:1500,onchange:()=>{r.dirty=true;if(!r.q){r.q=1;setTimeout(()=>{r.q=0;this.push(r)},0)}}}}
  async fetch(q){if(q.headers.get('Upgrade')!=='websocket')return new Response('need websocket',{status:426});
    const pair=new WebSocketPair(),ws=pair[1];ws.accept();const c={ws,room:null,id:null,rate:0,seen:Date.now(),send:o=>{try{ws.send(JSON.stringify(o))}catch{}},close(){try{ws.close(1000,'bye')}catch{}}};this.clients.add(c);this.run();
    ws.addEventListener('message',e=>{c.seen=Date.now();if(typeof e.data!=='string'||e.data.length>16384||++c.rate>60){this.gone(c);return c.close()}let j;try{j=JSON.parse(e.data)}catch{return}try{this.on(c,j)}catch(x){console.error(x)}});
    const end=()=>{this.gone(c);c.close()};ws.addEventListener('close',end);ws.addEventListener('error',end);
    return new Response(null,{status:101,webSocket:pair[0]})}
  // 有人在线才计时；没人时停下来，不占额度
  run(){if(!this.timer)this.timer=setInterval(()=>this.tick(),300)}
  tick(){const now=Date.now();for(const[code,r]of this.rooms){try{if(r.conn.size)r.t.tick();
      // 桌主长时间离线时，让仍在线的人接手
      const h=r.t.seats[r.t.idx(r.t.host)];if(r.conn.size&&(!h||(!h.on&&now-h.gone>30000))){const n=r.t.seats.find(s=>!s.bot&&s.on);if(n&&n.id!==r.t.host){r.t.host=n.id;r.t.bump()}}}catch(e){console.error(e)}
      if(r.dirty&&now-r.at>3000)this.save(r);if(!r.conn.size&&now-r.idle>KEEP)this.drop(code)}
    if(++this.beat%10===0)for(const c of this.clients){c.rate=0;if(now-c.seen>95000){this.gone(c);c.close()}}
    if(!this.clients.size){clearInterval(this.timer);this.timer=null}}
  save(r){if(!this.rooms.has(r.t.code))return;r.dirty=false;r.at=Date.now();return this.ctx.storage.put('r:'+r.t.code,{t:r.t.save(),sec:[...r.sec],idle:r.idle}).catch(e=>console.error('保存失败',e))}
  drop(code){this.rooms.delete(code);this.ctx.storage.delete('r:'+code).catch(()=>{})}
  async alarm(){for(const[k,v]of await this.ctx.storage.list({prefix:'r:'})){const r=this.rooms.get(k.slice(2));if(!(r&&r.conn.size)&&Date.now()-(r?r.idle:v.idle)>KEEP)this.drop(k.slice(2))}if(this.rooms.size)await this.ctx.storage.setAlarm(Date.now()+KEEP)}
  gone(c){if(!this.clients.delete(c))return;const r=c.room;if(!r)return;c.room=null;if(r.conn.get(c.id)===c){r.conn.delete(c.id);r.t.drop(c.id)}r.idle=Date.now();if(!r.conn.size){this.save(r);this.ctx.storage.setAlarm(Date.now()+KEEP+60000).catch(()=>{})}}
  push(r){r.idle=Date.now();const pub=r.t.pub();for(const[id,c]of r.conn)if(r.t.idx(id)>=0)c.send({t:'view',pub,hand:r.t.hand(id)})}
  create(m){if(this.rooms.size>=2000)return null;let code;do code=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);while(this.rooms.has(code));const r={conn:new Map(),sec:new Map(),idle:Date.now(),q:0,dirty:true,at:0};r.t=new Table(this.opt(r,{code,map:m.map,mode:m.mode,lv:m.lv}));this.rooms.set(code,r);return r}
  on(c,m){if(!m||typeof m!=='object'||m.t==='ping')return;
    if(m.t==='create'||m.t==='join'){if(c.room||!okId(m.id)||!okId(m.sec))return;let r;if(m.t==='create'){r=this.create(m);if(!r)return c.send({t:'no',e:'客栈满了，请稍后再来'})}else{r=this.rooms.get(String(m.code));if(!r)return c.send({t:'no',e:'没有这个房号，可能已经散桌了'})}
      const s=r.sec.get(m.id);if(s&&s!==m.sec)return c.send({t:'no',e:'座位凭证不对'});const old=r.conn.get(m.id);if(old){old.room=null;r.conn.delete(m.id);old.send({t:'no',e:'你在另一个页面回到了这张桌子'});old.close()}
      c.id=m.id;const e=r.t.join(m.id,m.name,m.av);if(e)return c.send({t:'no',e});c.room=r;r.sec.set(m.id,m.sec);r.conn.set(m.id,c);r.dirty=true;c.send({t:'in',code:r.t.code});return this.push(r)}
    const r=c.room;if(!r)return;if(m.t==='bye'){r.conn.delete(c.id);c.room=null;r.idle=Date.now();r.t.leave(c.id);if(!r.conn.size)this.save(r);return}
    if(m.t==='act'){const e=r.t.action(c.id,m.a);c.send({t:'ack',n:m.n,e})}}
}
export default{async fetch(q,env){const u=new URL(q.url);
  if(u.pathname==='/ws'){const o=q.headers.get('Origin');if(o&&new URL(o).host!==u.host)return new Response('forbidden',{status:403});return env.INN.get(env.INN.idFromName('inn'),{locationHint:'oc'}).fetch(q)}
  if(u.pathname==='/health')return new Response('ok');
  return new Response('not found',{status:404})}};
