(function(root){'use strict';
// ===== 牌表（106 张：金钱 20、地产 28、万能 11、收租 13、行动 34）=====
const RENT={js:[1,2],dl:[1,2,3],km:[1,2,4],tc:[1,3,5],hh:[2,3,6],bn:[2,4,6],pe:[2,4,7],dq:[3,8],tr:[1,2,3,4],ut:[1,2]};
const PV={js:1,dl:1,km:2,tc:2,hh:3,bn:3,pe:4,dq:4,tr:2,ut:2};
const COLORS=Object.keys(RENT),D=[];
const add=(n,o)=>{for(let i=0;i<n;i++)D.push(Object.assign({id:D.length},o))};
[[6,1],[5,2],[3,3],[3,4],[2,5],[1,10]].forEach(([n,v])=>add(n,{k:'m',v}));
COLORS.forEach(c=>RENT[c].forEach((_,i)=>add(1,{k:'p',c,i,v:PV[c],cs:[c]})));
[[1,'dq','pe',4],[1,'pe','tr',4],[1,'ut','tr',2],[1,'dl','tr',4],[1,'dl','js',1],[2,'km','tc',2],[2,'hh','bn',3]].forEach(([n,a,b,v])=>add(n,{k:'w',cs:[a,b],v}));
add(2,{k:'w',cs:COLORS,all:1,v:0});
[['dq','pe'],['hh','bn'],['km','tc'],['dl','js'],['tr','ut']].forEach(cs=>add(2,{k:'r',cs,v:1}));
add(3,{k:'r',cs:COLORS,any:1,v:3});
[[2,'breaker',5],[3,'no',4],[3,'sly',3],[3,'forced',3],[3,'debt',3],[3,'bday',2],[2,'double',1],[3,'house',3],[2,'hotel',4],[10,'go',1]].forEach(([n,a,v])=>add(n,{k:'a',a,v}));
const isProp=c=>D[c].k==='p'||D[c].k==='w';
const need=c=>RENT[c].length;
const full=s=>s.k.length>=need(s.c)&&s.k.some(x=>!D[x].all);
const rentOf=s=>!s.k.some(x=>!D[x].all)?0:RENT[s.c][Math.min(s.k.length,need(s.c))-1]+(full(s)?(s.h!=null?3:0)+(s.H!=null?4:0):0);
const fullColors=p=>new Set(p.sets.filter(full).map(s=>s.c)).size;
const tableCards=p=>{const o=p.bank.slice();p.sets.forEach(s=>{o.push(...s.k);if(s.h!=null)o.push(s.h);if(s.H!=null)o.push(s.H)});return o};
const worth=p=>tableCards(p).reduce((a,c)=>a+D[c].v,0);
const payable=p=>tableCards(p).filter(c=>D[c].v>0);
function regroup(p,c){
  const same=p.sets.filter(s=>s.c===c),keep=same.filter(full),rest=same.filter(s=>!full(s));let pool=[];
  rest.forEach(s=>{pool.push(...s.k);if(s.h!=null)p.bank.push(s.h);if(s.H!=null)p.bank.push(s.H)});
  // 超出成套张数的牌另起一组
  keep.forEach(s=>{while(s.k.length>need(c)){let i=s.k.findIndex(x=>D[x].all);if(i<0)i=s.k.length-1;pool.push(s.k.splice(i,1)[0])}});
  pool.sort((a,b)=>(D[a].all||0)-(D[b].all||0)||(D[a].i??9)-(D[b].i??9));
  const out=[];while(pool.length)out.push({c,k:pool.splice(0,need(c)),h:null,H:null});
  const at=p.sets.findIndex(s=>s.c===c),others=p.sets.filter(s=>s.c!==c);
  others.splice(at<0?others.length:p.sets.slice(0,at).filter(s=>s.c!==c).length,0,...keep,...out);p.sets=others;
}
function place(p,card,c){let s=p.sets.find(s=>s.c===c&&s.k.length<need(c));if(s)s.k.push(card);else p.sets.push({c,k:[card],h:null,H:null});regroup(p,c)}
function take(p,card){let i=p.bank.indexOf(card);if(i>=0){p.bank.splice(i,1);return'bank'}
  for(const s of p.sets){i=s.k.indexOf(card);if(i>=0){s.k.splice(i,1);const c=s.c;if(!s.k.length&&s.h==null)p.sets.splice(p.sets.indexOf(s),1);else if(!s.k.length){p.bank.push(s.h);if(s.H!=null)p.bank.push(s.H);p.sets.splice(p.sets.indexOf(s),1)}regroup(p,c);return c}
    if(s.h===card){s.h=null;if(s.H!=null){p.bank.push(s.H);s.H=null}return'b'}if(s.H===card){s.H=null;return'b'}}return null}
function bestColor(p,card){let b=null,bs=-1e9;for(const c of D[card].cs){const s=p.sets.find(s=>s.c===c&&s.k.length<need(c)),n=s?s.k.length:0,have=p.sets.some(s=>s.c===c&&full(s));
  let sc=(n+1)/need(c)*10+(n+1>=need(c)?12:0)+RENT[c][Math.min(n,need(c)-1)]*.3-(have?8:0)-(D[card].all&&!n?6:0);if(sc>bs){bs=sc;b=c}}return b}
const spot=(p,card)=>p.sets.find(s=>s.k.includes(card));
// 节庆局：每一轮翻开一张节庆牌
const FEST=['fire','water','fair','rain','feast','mush'],MAPS=['yn','km','hh','dq','dl'],MODES=['c','f','q','b','p'];

// ===== 小游戏：赶街叫价 =====
const GK=[0,0,0,1,1,1,2,2,2,3,3,3],GV=[3,2,1,3,4,2,2,1,1,3,2,1];
const bidScore=p=>{const n=[0,0,0,0];let v=0;p.got.forEach(g=>{n[GK[g]]++;v+=GV[g]});const k=n.filter(x=>x).length;return{v,k,b:k===4?6:k===3?2:0,t:v+(k===4?6:k===3?2:0)}};
class Bid{
  constructor(n,rnd){this.k='b';this.r=rnd||Math.random;const d=[0,1,2].map(i=>i),pick=(a,m)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(this.r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,m)};
    this.lots=pick([0,3,6,9].flatMap(b=>pick([b,b+1,b+2],2)),8);this.p=Array.from({length:n},()=>({m:15,got:[],bid:null}));this.rd=0;this.ph='bid';this.win=null;this.res=null;this.at=Date.now();this.en=0;this.cur=0;this.first=Math.floor(this.r()*n)}
  waiting(){return this.win!=null||this.ph!=='bid'?[]:this.p.map((p,i)=>p.bid==null?i:-1).filter(i=>i>=0)}
  act(i,a){const p=this.p[i];if(this.win!=null)return'这局已经结束';if(!a||a.t!=='bid')return'无效操作';if(this.ph!=='bid')return'等下一样特产';if(p.bid!=null)return'你已经出过价了';const v=a.v;if(!Number.isInteger(v)||v<0||v>p.m)return'钱不够';p.bid=v;this.en++;if(!this.waiting().length)this.open();return null}
  open(){const mx=Math.max(...this.p.map(p=>p.bid)),n=this.p.length;let w=null;if(mx>0)for(let k=0;k<n;k++){const i=(this.first+k)%n;if(this.p[i].bid===mx){w=i;break}}const tie=this.p.filter(p=>p.bid===mx).length>1;
    this.res={w,b:this.p.map(p=>p.bid),g:this.lots[this.rd],tie:tie&&mx>0?1:0};if(w!=null){this.p[w].m-=mx;this.p[w].got.push(this.lots[this.rd]);this.first=(w+1)%n}this.ph='show';this.at=Date.now();this.en++}
  tick(now){if(this.win!=null||this.ph!=='show'||now-this.at<3600)return false;this.p.forEach(p=>p.bid=null);this.res=null;if(++this.rd>=this.lots.length){this.rd=this.lots.length-1;const s=this.p.map((p,i)=>[bidScore(p).t,p.m,-i,i]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]||b[2]-a[2]);this.win=s[0][3];this.ph='end'}else{this.ph='bid';this.at=now;this.p.forEach(p=>{if(p.m===0)p.bid=0});if(!this.waiting().length)this.open()}this.en++;return true}
  bot(i,lv=1){const p=this.p[i],g=this.lots[this.rd],left=this.lots.length-this.rd,has=new Set(p.got.map(x=>GK[x])),nw=!has.has(GK[g]);let v=GV[g]*.9+(nw?1.5+has.size*.6:0)-(left>5?.6:0)+(this.r()*2.4-1);if(left<=2)v+=p.m*.35;if(lv===0)v=v*.6+this.r()*4-1.5;if(lv===2){const val=bidScore({got:p.got.concat(g)}).t-bidScore(p).t+(nw&&has.size<2?1.2:0),mx=Math.max(...this.p.map((q,j)=>j===i?0:q.m));v=Math.min(val*p.m/Math.max(4,left*1.7)*.9+this.r()*1.2,left===1?p.m:p.m*.6+1,mx+1);if(left===1)v=Math.min(p.m,mx+1)}return Math.max(0,Math.min(p.m,Math.round(v)))}
  pub(){return{k:'b',ph:this.ph,rd:this.rd,n:this.lots.length,g:this.lots[this.rd],win:this.win,res:this.res,en:this.en,p:this.p.map(p=>[p.m,p.got,p.bid!=null?1:0]),sc:this.win!=null?this.p.map(p=>{const s=bidScore(p);return[s.v,s.b,s.t]}):null}}
}
// ===== 小游戏：修画师（4 列 3 行，每块有位置和转向）=====
class Fix{
  constructor(n,rnd,pic){this.k='p';this.r=rnd||Math.random;const N=12,a=[...Array(N).keys()];for(let i=N-1;i>0;i--){const j=Math.floor(this.r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}this.s0=a.map((x,i)=>[x,x===i||this.r()<.6?1+Math.floor(this.r()*3):0]);this.pic=pic;this.p=Array.from({length:n},()=>({b:this.s0.map(x=>x.slice()),mv:0,hint:2,end:0}));this.win=null;this.t0=Date.now()+3000;this.en=0;this.nx={};this.lv=this.p.map(()=>.8+this.r()*.5)}
  waiting(){return[]}
  done(i){return this.p[i].b.filter((x,k)=>x[0]===k&&x[1]===0).length}
  act(i,a){const p=this.p[i];if(this.win!=null)return'这局已经结束';if(!a)return'无效操作';if(Date.now()<this.t0-400)return'马上开始';const ok=x=>Number.isInteger(x)&&x>=0&&x<12;
    if(a.t==='rot'){if(!ok(a.i))return'无效操作';p.b[a.i][1]=(p.b[a.i][1]+1)%4}else if(a.t==='swap'){if(!ok(a.i)||!ok(a.j)||a.i===a.j)return'无效操作';[p.b[a.i],p.b[a.j]]=[p.b[a.j],p.b[a.i]]}
    else if(a.t==='hint'){if(p.hint<1)return'提示用完了';const k=p.b.findIndex((x,k)=>x[0]!==k||x[1]);if(k<0)return null;const j=p.b.findIndex(x=>x[0]===k);[p.b[k],p.b[j]]=[p.b[j],p.b[k]];p.b[k][1]=0;p.hint--}else return'无效操作';
    p.mv++;this.en++;if(this.done(i)===12){p.end=Date.now()-this.t0;this.win=i}return null}
  bot(i){const p=this.p[i],k=p.b.findIndex((x,k)=>x[0]!==k||x[1]);if(k<0)return null;if(p.b[k][0]===k)return{t:'rot',i:k};return{t:'swap',i:k,j:p.b.findIndex(x=>x[0]===k)}}
  pub(){return{k:'p',pic:this.pic,win:this.win,en:this.en,t:Date.now()-this.t0,p:this.p.map((p,i)=>[this.done(i),p.mv,p.hint,p.end,p.b])}}
}

class Game{
  constructor(n,rnd,first,mode){this.r=rnd||Math.random;this.mode=mode||'c';this.goal=this.mode==='q'?2:3;this.fest=null;this.mx=3;this.deck=this.shuffle(D.map(c=>c.id));this.disc=[];this.p=[];for(let i=0;i<n;i++)this.p.push({hand:[],bank:[],sets:[]});
    this.st=this.p.map(()=>({got:0,paid:0,rent:0,max:0,play:0,act:0,bank:0,steal:0,lost:0,no:0,draw:5,set:0,build:0,brk:0,disc:0}));this.t0=Date.now();this.cur=first??Math.floor(this.r()*n);this.left=0;this.pend=null;this.win=null;this.mustDisc=0;this.turn=0;this.ev=[];this.en=0;
    for(let k=0;k<5;k++)this.p.forEach(p=>p.hand.push(this.deck.pop()));this.begin()}
  shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(this.r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  log(e){const S=this.st,a=S&&S[e.p],b=S&&e.q!=null&&S[e.q];if(a)switch(e.e){case'turn':a.draw+=e.v;break;case'bank':a.play++;a.bank+=D[e.c].v;break;case'prop':a.play++;a.set+=e.v;break;case'act':a.play++;a.act++;if(D[e.c].a==='go')a.draw+=2;break;case'rent':a.play+=1+(e.d||0);a.act++;a.rent++;a.max=Math.max(a.max,e.v);break;case'no':a.no++;break;case'pay':a.paid+=e.v;b.got+=e.v;break;case'sly':case'forced':a.steal++;b.lost++;break;case'breaker':a.brk++;a.steal++;b.lost+=3;break;case'build':a.play++;a.build++;break;case'disc':a.disc+=e.v}e.n=++this.en;this.ev.push(e);if(this.ev.length>7)this.ev.shift()}
  draw(p,n){let k=0;for(;k<n;k++){if(!this.deck.length){if(!this.disc.length)break;this.deck=this.shuffle(this.disc);this.disc=[]}this.p[p].hand.push(this.deck.pop())}return k}
  begin(){this.turn++;if(this.mode==='f'&&(this.turn-1)%this.p.length===0){const l=FEST.filter(x=>x!==this.fest);this.fest=l[Math.floor(this.r()*l.length)];this.log({e:'fest',p:this.cur,f:this.fest})}const F=this.fest;this.left=this.mx=F==='rain'?2:F==='feast'?4:3;this.mustDisc=0;const n=this.draw(this.cur,F==='mush'?1+Math.floor(this.r()*4):(this.p[this.cur].hand.length?2:5)+(F==='fair'?1:0));this.log({e:'turn',p:this.cur,v:n})}
  next(){this.cur=(this.cur+1)%this.p.length;this.begin()}
  checkWin(){if(this.win!=null)return true;for(let i=0;i<this.p.length;i++){const q=(this.cur+i)%this.p.length;if(fullColors(this.p[q])>=this.goal){this.win=q;this.pend=null;this.log({e:'win',p:q});return true}}return false}
  waiting(){if(this.win!=null)return[];if(this.pend)return this.pend.items.filter(i=>i.s!=='done').map(i=>i.s==='resp'?i.w:i.p);return[this.cur]}
  demand(kind,card,items,x){const me=this.cur;this.pend={kind,from:me,card,x:x||null,items:items.map(i=>({p:i.p,a:i.a||0,s:'resp',w:i.p,b:0}))};this.pend.items.forEach(i=>this.auto(i));this.settle()}
  hasNo(p){return this.p[p].hand.some(c=>D[c].a==='no')}
  auto(it){if(it.s==='resp'&&!this.hasNo(it.w))this.accept(it)}
  accept(it){if(it.b){it.s='done';return}
    if(it.a){const p=this.p[it.p],w=payable(p).reduce((a,c)=>a+D[c].v,0);if(!w){it.s='done';this.log({e:'broke',p:it.p,q:this.pend.from});return}it.s='pay';if(w<=it.a)this.transfer(it,payable(p));return}
    it.s='done';this.steal(it)}
  steal(it){const{kind,from,x}=this.pend,A=this.p[from],B=this.p[it.p];
    if(kind==='sly'){const o=take(B,x.c);place(A,x.c,D[x.c].cs.includes(o)&&D[x.c].k==='p'?o:bestColor(A,x.c));this.log({e:'sly',p:from,q:it.p,c:x.c})}
    else if(kind==='forced'){take(B,x.c);take(A,x.m);place(A,x.c,bestColor(A,x.c));place(B,x.m,bestColor(B,x.m));this.log({e:'forced',p:from,q:it.p,c:x.c,m:x.m})}
    else if(kind==='breaker'){const i=B.sets.findIndex(s=>s.c===x.s&&full(s));if(i>=0){const s=B.sets.splice(i,1)[0];A.sets.push(s);regroup(B,s.c);regroup(A,s.c);this.log({e:'breaker',p:from,q:it.p,s:s.c})}}}
  transfer(it,cards){const A=this.p[this.pend.from],B=this.p[it.p];let v=0;const got=cards.slice();
    got.forEach(c=>v+=D[c].v);
    got.forEach(c=>{take(B,c)});got.forEach(c=>{const i=B.bank.indexOf(c);if(i>=0)B.bank.splice(i,1);if(isProp(c))place(A,c,bestColor(A,c));else A.bank.push(c)});
    it.s='done';this.log({e:'pay',p:it.p,q:this.pend.from,v,l:got.length})}
  settle(){if(this.checkWin())return;if(this.pend&&this.pend.items.every(i=>i.s==='done'))this.pend=null}
  act(pi,a){ // 返回 null 表示成功，否则返回原因
    if(this.win!=null)return'这局已经结束';const P=this.p[pi];if(!P||!a)return'无效操作';
    if(a.t==='resp'){const it=this.pend&&this.pend.items.find(i=>i.s==='resp'&&i.w===pi&&(a.q==null||i.p===a.q));if(!it)return'现在不需要回应';
      if(a.no){const c=P.hand.find(c=>D[c].a==='no');if(c==null)return'你没有「不得行！」';P.hand.splice(P.hand.indexOf(c),1);this.disc.push(c);it.b^=1;this.log({e:'no',p:pi,c});it.w=pi===it.p?this.pend.from:it.p;this.auto(it)}else this.accept(it);
      this.settle();return null}
    if(a.t==='pay'){const it=this.pend&&this.pend.items.find(i=>i.s==='pay'&&i.p===pi);if(!it)return'现在不需要付款';const cs=[...new Set(a.cards||[])],ok=payable(P);
      if(!cs.every(c=>ok.includes(c)))return'只能用银行和地产付款';const v=cs.reduce((s,c)=>s+D[c].v,0);if(v<it.a)return`还差 ${it.a-v}M`;
      if(cs.some(c=>v-D[c].v>=it.a))return'选多了，去掉多余的牌';this.transfer(it,cs);this.settle();return null}
    if(pi!==this.cur)return'还没轮到你';if(this.pend)return'先等对方回应';
    if(a.t==='discard'){if(!this.mustDisc)return'现在不用弃牌';const cs=[...new Set(a.cards||[])];if(cs.length!==this.mustDisc||!cs.every(c=>P.hand.includes(c)))return`请选 ${this.mustDisc} 张弃掉`;
      cs.forEach(c=>{P.hand.splice(P.hand.indexOf(c),1);this.disc.push(c)});this.log({e:'disc',p:pi,v:cs.length});this.next();return null}
    if(this.mustDisc)return`先弃 ${this.mustDisc} 张牌`;
    if(a.t==='end'){if(P.hand.length>7){this.mustDisc=P.hand.length-7;return null}this.next();return null}
    if(a.t==='move'){const s=spot(P,a.c),d=D[a.c];if(!s||d.k!=='w'||!d.cs.includes(a.color)||s.c===a.color)return'不能这样换颜色';take(P,a.c);place(P,a.c,a.color);this.log({e:'move',p:pi,c:a.c,s:a.color});this.checkWin();return null}
    // 以下都占用出牌次数
    if(a.t==='many'){ // 一次打出多张：先整体校验，再逐张结算
      const l=Array.isArray(a.cs)?a.cs.slice(0,4):[],ids=l.map(x=>x&&x[0]);if(l.length<2||new Set(ids).size!==l.length||!ids.every(x=>P.hand.includes(x)))return'请重新选牌';
      if(l.length>this.left)return`这回合只能再出 ${this.left} 张`;if(!l.every(([x,k])=>isProp(x)?D[x].cs.includes(k):true))return'请选择地产颜色';
      for(const[x,k]of l){if(this.win!=null)break;this.act(pi,isProp(x)?{t:'prop',c:x,color:k}:{t:'bank',c:x})}return null}
    const c=a.c,d=D[c];if(!P.hand.includes(c))return'这张牌不在你手里';if(this.left<1)return'这回合已经出满 3 张';
    const use=(...cs)=>{cs.forEach(x=>P.hand.splice(P.hand.indexOf(x),1));this.left-=cs.length};
    const foe=q=>Number.isInteger(q)&&q!==pi&&this.p[q];const others=()=>this.p.map((_,i)=>i).filter(i=>i!==pi);
    if(a.t==='bank'){if(isProp(c))return'地产不能存银行';use(c);P.bank.push(c);this.log({e:'bank',p:pi,c});return null}
    if(a.t==='prop'){if(!isProp(c)||!d.cs.includes(a.color))return'请选择一个颜色';const b=P.sets.filter(full).length;use(c);place(P,c,a.color);this.log({e:'prop',p:pi,c,s:a.color,v:P.sets.filter(full).length>b?1:0});this.checkWin();return null}
    if(a.t!=='act')return'无效操作';
    if(d.k==='r'){if(this.fest==='water')return'泼水节这一轮不能收租';const st=P.sets.filter(s=>s.c===a.color).sort((x,y)=>rentOf(y)-rentOf(x))[0];if(!d.cs.includes(a.color)||!st)return'你没有这个颜色的地产';let amt=rentOf(st);if(!amt)return'只有万能牌，收不了租';
      if(d.any&&!foe(a.to))return'请选择收租对象';const db=[...new Set(a.dbl||[])];if(!db.every(x=>D[x]&&D[x].a==='double'&&P.hand.includes(x)))return'没有「旅游旺季」';if(1+db.length>this.left)return'出牌次数不够';
      amt*=2**db.length*(this.fest==='fire'?2:1);use(c,...db);this.disc.push(c,...db);this.log({e:'rent',p:pi,c,s:a.color,v:amt,d:db.length});this.demand('rent',c,(d.any?[a.to]:others()).map(p=>({p,a:amt})));return null}
    if(d.k!=='a')return'这张牌不能这样用';const T=this.p[a.to];const loose=(p,x)=>{const s=spot(p,x);return s&&!full(s)};
    const go=(kind,items,x)=>{use(c);this.disc.push(c);this.log(Object.assign({e:'act',p:pi,c},a.to!=null?{q:a.to}:{}));this.demand(kind,c,items,x);return null};
    switch(d.a){
      case'go':use(c);this.disc.push(c);this.log({e:'act',p:pi,c});this.draw(pi,2);return null;
      case'sly':if(!foe(a.to)||!loose(T,a.x))return'只能拿未成套的地产';return go('sly',[{p:a.to}],{c:a.x});
      case'forced':if(!foe(a.to)||!loose(T,a.x)||!loose(P,a.m))return'只能互换未成套的地产';return go('forced',[{p:a.to}],{c:a.x,m:a.m});
      case'breaker':if(!foe(a.to)||!T.sets.some(s=>s.c===a.s&&full(s)))return'对方没有这套成套地产';return go('breaker',[{p:a.to}],{s:a.s});
      case'debt':if(!foe(a.to))return'请选择讨债对象';return go('debt',[{p:a.to,a:5}]);
      case'bday':return go('bday',others().map(p=>({p,a:2})));
      case'house':case'hotel':{if(a.color==='tr'||a.color==='ut')return'交通和水电不能加盖';const s=P.sets.find(s=>s.c===a.color&&full(s)&&(d.a==='house'?s.h==null:s.h!=null&&s.H==null));if(!s)return d.a==='house'?'需要一套还没加盖的成套地产':'需要先盖好云南民宿';use(c);if(d.a==='house')s.h=c;else s.H=c;this.log({e:'build',p:pi,c,s:a.color});return null}
      case'no':return'别人对你出行动牌时才能用，也可以存进银行';case'double':return'和收租牌一起打出，也可以存进银行'}
    return'无效操作'}
}
// ===== 付款推荐：先用银行，尽量不找零、不拆套 =====
function suggest(p,amt){const cs=payable(p),cost=c=>{if(p.bank.includes(c))return D[c].v*1.05+(D[c].k==='a'&&D[c].a==='no'?1:0);const s=p.sets.find(s=>s.k.includes(c)||s.h===c||s.H===c);const n=s.k.length/need(s.c);return D[c].v+4+n*5+(full(s)?18:0)+(D[c].k==='w'?2:0)};
  const best=[{c:0,k:[]}];cs.forEach(c=>{for(let t=best.length-1;t>=0;t--){const b=best[t];if(!b||t>=amt)continue;const n=t+D[c].v,x=b.c+cost(c);if(!best[n]||best[n].c>x)best[n]={c:x,k:b.k.concat(c)}}});
  let r=null;best.forEach((b,t)=>{if(b&&t>=amt&&(!r||b.c<r.c))r=b});let k=r?r.k:cs;let v=k.reduce((a,c)=>a+D[c].v,0);k.slice().sort((a,b)=>cost(b)-cost(a)).forEach(c=>{if(v-D[c].v>=amt){v-=D[c].v;k=k.filter(x=>x!==c)}});return k}
// ===== 电脑玩家（只看自己的手牌和公开信息）=====
const keep=(P,c)=>{const d=D[c];if(d.k==='p')return 5+PV[d.c]*.3+P.sets.filter(s=>s.c===d.c).length*3;if(d.k==='w')return d.all?14:9;if(d.k==='m')return d.v*.9;if(d.k==='r')return d.any?6:P.sets.some(s=>d.cs.includes(s.c))?5:2;return{breaker:15,no:13,sly:9,forced:6,debt:7,bday:5,double:3,house:4,hotel:3,go:8}[d.a]};
function bot(g,pi){const P=g.p[pi],H=P.hand,foes=g.p.map((p,i)=>({p,i})).filter(o=>o.i!==pi);
  if(g.pend){const it=g.pend.items.find(i=>(i.s==='resp'&&i.w===pi)||(i.s==='pay'&&i.p===pi));if(!it)return null;if(it.s==='pay')return{t:'pay',cards:suggest(P,it.a)};
    let no=false;if(pi===g.pend.from)no=['breaker','sly'].includes(g.pend.kind)||it.a>=5;else{const k=g.pend.kind;if(k==='breaker')no=true;else if(k==='sly'||k==='forced'){const s=spot(P,g.pend.x.c);no=!!s&&(s.k.length+1>=need(s.c)||fullColors(g.p[g.pend.from])===g.goal-1)}else{const bank=P.bank.reduce((a,c)=>a+D[c].v,0);no=it.a>=5||(bank<it.a&&P.sets.some(full))}}
    return{t:'resp',no,q:it.p}}
  if(g.cur!==pi)return null;
  if(g.mustDisc)return{t:'discard',cards:H.slice().sort((a,b)=>keep(P,a)-keep(P,b)).slice(0,g.mustDisc)};
  // 免费调整万能牌：能多成一套就换
  for(const s of P.sets)if(!full(s)||s.k.length>need(s.c))for(const c of s.k)if(D[c].k==='w')for(const t of D[c].cs)if(t!==s.c){const o=P.sets.find(z=>z.c===t&&!full(z));if(o&&o.k.length===need(t)-1&&o.k.some(x=>!D[x].all)&&!P.sets.some(z=>z.c===t&&full(z)))return{t:'move',c,color:t}}
  if(g.left<1)return{t:'end'};
  const has=a=>H.find(c=>D[c].a===a),opts=[],push=(s,a)=>opts.push([s,a]);const mine=fullColors(P);
  const val=(o,c)=>{const s=o.sets.find(s=>s.c===c&&!full(s));return s?s.k.length:0};
  const gain=card=>{const c=bestColor(P,card),n=val(P,c);return(n+1>=need(c)&&!P.sets.some(s=>s.c===c&&full(s))?30:0)+(n+1)/need(c)*8};
  H.forEach(c=>{const d=D[c];if(isProp(c)){const cl=bestColor(P,c);push(20+gain(c)+(mine===g.goal-1&&gain(c)>=30?100:0),{t:'prop',c,color:cl})}else if(d.k==='m')push(6+d.v*.6+(worth(P)<6?6:0),{t:'bank',c})});
  const x=foes.map(o=>({...o,full:o.p.sets.filter(full),w:payable(o.p).reduce((a,c)=>a+D[c].v,0)}));
  let c=has('breaker');if(c!=null){let b=null;x.forEach(o=>o.full.forEach(s=>{const v=60+rentOf(s)+o.full.length*8+(mine===g.goal-1&&!P.sets.some(z=>z.c===s.c&&full(z))?100:0);if(!b||v>b[0])b=[v,{t:'act',c,to:o.i,s:s.c}]}));if(b)push(...b)}
  c=has('go');if(c!=null)push(H.length<=8||g.left<3?34:18,{t:'act',c});
  c=has('sly');if(c!=null){let b=null;x.forEach(o=>o.p.sets.filter(s=>!full(s)).forEach(s=>s.k.forEach(k=>{const v=12+gain(k)+s.k.length*2+(mine===g.goal-1&&gain(k)>=30?100:0);if(!b||v>b[0])b=[v,{t:'act',c,to:o.i,x:k}]})));if(b&&b[0]>20)push(...b)}
  c=has('forced');if(c!=null){let b=null;const low=P.sets.filter(s=>!full(s)).flatMap(s=>s.k.filter(k=>!D[k].all).map(k=>({k,s})));x.forEach(o=>o.p.sets.filter(s=>!full(s)).forEach(s=>s.k.forEach(k=>low.forEach(l=>{if(l.s.c===bestColor(P,k))return;const v=8+gain(k)-l.s.k.length*4-(val(o.p,bestColor(o.p,l.k))+1>=need(bestColor(o.p,l.k))?25:0)+(mine===g.goal-1&&gain(k)>=30?100:0);if(!b||v>b[0])b=[v,{t:'act',c,to:o.i,x:k,m:l.k}]}))));if(b&&b[0]>22)push(...b)}
  const rich=x.slice().sort((a,b)=>b.w-a.w)[0];
  c=has('debt');if(c!=null&&rich.w>=2)push(14+Math.min(5,rich.w)*3,{t:'act',c,to:rich.i});
  c=has('bday');if(c!=null){const v=x.reduce((a,o)=>a+Math.min(2,o.w),0);if(v>=1)push(12+v*3,{t:'act',c})}
  if(g.fest!=='water')H.filter(c=>D[c].k==='r').forEach(c=>{const d=D[c];const s=P.sets.filter(s=>d.cs.includes(s.c)).sort((a,b)=>rentOf(b)-rentOf(a))[0];if(!s||!rentOf(s))return;const r=rentOf(s),db=H.filter(z=>D[z].a==='double').slice(0,Math.max(0,g.left-1)),use=r>=3?db:[],amt=r*2**use.length*(g.fest==='fire'?2:1);const v=d.any?Math.min(amt,rich.w):x.reduce((a,o)=>a+Math.min(amt,o.w),0);if(v>=2)push(10+v*3,{t:'act',c,color:s.c,to:d.any?rich.i:undefined,dbl:use})});
  ['house','hotel'].forEach(k=>{c=has(k);if(c!=null){const s=P.sets.find(s=>full(s)&&s.c!=='tr'&&s.c!=='ut'&&(k==='house'?s.h==null:s.h!=null&&s.H==null));if(s)push(16,{t:'act',c,color:s.c})}});
  // 手牌过多时把用不上的行动牌存银行
  H.filter(c=>D[c].k==='a'||D[c].k==='r').forEach(c=>{const kp=keep(P,c);if(H.length>7||(worth(P)<5&&kp<7))push(9-kp*.4+(H.length>8?4:0),{t:'bank',c})});
  opts.sort((a,b)=>b[0]-a[0]);if(opts.length&&(opts[0][0]>5))return opts[0][1];return{t:'end'}}
// ----- 难度低：会失误、不连招、常常忘了拒绝 -----
function botLow(g,pi){const P=g.p[pi];
  if(g.pend){const a=bot(g,pi);if(a&&a.t==='resp'&&a.no&&g.r()<.65)a.no=false;return a}
  if(g.cur!==pi||g.mustDisc||g.left<1)return bot(g,pi);
  if(g.left<g.mx&&P.hand.length<=7&&g.r()<.30)return{t:'end'};
  if(g.r()<.55){const l=[];P.hand.forEach(c=>{const d=D[c];if(isProp(c))l.push({t:'prop',c,color:d.cs[Math.floor(g.r()*d.cs.length)]});else if(d.a!=='no')l.push({t:'bank',c})});if(l.length)return l[Math.floor(g.r()*l.length)]}
  const a=bot(g,pi);if(a&&a.dbl)a.dbl=[];return a}
// ----- 难度高：在脑子里把这一回合推演几步，挑局面最好的走法。只用自己的手牌和桌面上的信息 -----
const side=(g,i)=>{const p=g.p[i],F=fullColors(p);if(F>=g.goal)return 1e5;const pr=[];COLORS.forEach(c=>{if(p.sets.some(s=>s.c===c&&full(s)))return;const n=Math.max(0,...p.sets.filter(s=>s.c===c&&s.k.some(x=>!D[x].all)).map(s=>s.k.length));if(n)pr.push(19*Math.pow(n/need(c),1.5))});pr.sort((a,b)=>b-a);
  const b=p.bank.reduce((a,c)=>a+D[c].v,0),rt=Math.max(0,...p.sets.map(rentOf));return F*48+F*F*8+pr.reduce((a,v,k)=>a+v*(k<=g.goal-F?1:.45),0)+rt*.8+Math.min(b,12)*1.2+Math.max(0,b-12)*.3};
const inHand=(g,P,c)=>{const d=D[c],F=fullColors(P);if(d.k==='m')return d.v*.5;if(isProp(c))return d.all?7:4;if(d.k==='r')return d.any?4:3;return{no:15,breaker:13,sly:7,forced:4,debt:4.5,bday:3.5,double:2.5,house:F?5:2,hotel:F?3.5:2,go:6}[d.a]};
const judge=(g,i)=>{const me=side(g,i),o=g.p.map((_,k)=>k).filter(k=>k!==i).map(k=>side(g,k)),mx=Math.max(...o),P=g.p[i],h=P.hand.map(c=>inHand(g,P,c)).sort((a,b)=>b-a);return me-(mx*.65+o.reduce((a,b)=>a+b,0)/o.length*.3)+h.slice(0,7).reduce((a,b)=>a+b,0)*1.35+(g.free||0)};
const think=(g,i)=>{const n=Object.assign(Object.create(Game.prototype),g);n.p=g.p.map((p,k)=>({hand:k===i?p.hand.slice():[],bank:p.bank.slice(),sets:p.sets.map(s=>({c:s.c,k:s.k.slice(),h:s.h,H:s.H}))}));n.deck=[];n.disc=[];n.ev=[];n.st=null;n.pend=null;n.r=()=>.5;return n};
function tryAct(g,i,a){const n=think(g,i);if(a.t==='act'&&D[a.c].a==='go'){const h=n.p[i].hand;h.splice(h.indexOf(a.c),1);n.left--;n.free=(n.free||0)+13+n.left*3;return n}
  if(n.act(i,a))return null;let k=0;while(n.pend&&n.win==null&&k++<9){const it=n.pend.items.find(z=>z.s==='pay');if(!it)break;if(n.act(it.p,{t:'pay',cards:suggest(n.p[it.p],it.a)}))break}return n}
function choices(g,pi){const P=g.p[pi],H=P.hand,o=[],foes=g.p.map((p,i)=>i).filter(i=>i!==pi),loose=i=>g.p[i].sets.filter(s=>!full(s)).flatMap(s=>s.k);
  P.sets.forEach(s=>s.k.forEach(c=>{if(D[c].k==='w')D[c].cs.forEach(t=>{if(t!==s.c&&P.sets.some(z=>z.c===t&&!full(z)))o.push({t:'move',c,color:t})})}));
  if(g.left<1)return o;const seen=new Set();
  H.forEach(c=>{const d=D[c],key=isProp(c)?'p'+(d.k==='p'?d.c:d.cs.join()):d.k==='m'?'m'+d.v:d.k==='r'?'r'+d.cs.join():d.a;if(seen.has(key))return;seen.add(key);
    if(isProp(c)){let cs=d.cs;if(d.all)cs=cs.filter(t=>P.sets.some(s=>s.c===t&&!full(s)));if(!cs.length)cs=[bestColor(P,c)];cs.forEach(color=>o.push({t:'prop',c,color}));return}
    o.push({t:'bank',c});if(d.k==='m')return;
    if(d.k==='r'){if(g.fest==='water')return;const db=H.filter(z=>D[z].a==='double').slice(0,g.left-1);const cl=d.cs.map(t=>P.sets.filter(s=>s.c===t).sort((a,b)=>rentOf(b)-rentOf(a))[0]).filter(s=>s&&rentOf(s)).sort((a,b)=>rentOf(b)-rentOf(a))[0];if(cl)for(let k=0;k<=db.length;k++)(d.any?foes:[undefined]).forEach(to=>o.push({t:'act',c,color:cl.c,to,dbl:db.slice(0,k)}));return}
    if(d.a==='go'||d.a==='bday')o.push({t:'act',c});else if(d.a==='debt')foes.forEach(to=>o.push({t:'act',c,to}));
    else if(d.a==='breaker')foes.forEach(to=>g.p[to].sets.filter(full).forEach(s=>o.push({t:'act',c,to,s:s.c})));
    else if(d.a==='sly')foes.forEach(to=>loose(to).forEach(x=>o.push({t:'act',c,to,x})));
    else if(d.a==='forced'){const m=loose(pi).filter(k=>!D[k].all).slice(0,5);foes.forEach(to=>loose(to).slice(0,8).forEach(x=>m.forEach(k=>o.push({t:'act',c,to,x,m:k}))))}
    else if(d.a==='house'||d.a==='hotel')P.sets.filter(s=>full(s)&&s.c!=='tr'&&s.c!=='ut'&&(d.a==='house'?s.h==null:s.h!=null&&s.H==null)).forEach(s=>o.push({t:'act',c,color:s.c}))});return o}
const HIT=new Set(['breaker','sly','forced','debt']);
function botHigh(g,pi){const P=g.p[pi];
  if(g.pend){const it=g.pend.items.find(i=>(i.s==='resp'&&i.w===pi)||(i.s==='pay'&&i.p===pi));if(!it)return null;if(it.s==='pay')return{t:'pay',cards:suggest(P,it.a)};
    // 比较“接受”和“现在就挡住”两种结果
    const run=b=>{const n=think(g,pi);n.pend=Object.assign({},g.pend,{items:[Object.assign({},it,{b})]});const z=n.pend.items[0];n.accept(z);if(z.s==='pay')n.transfer(z,suggest(n.p[z.p],z.a));n.settle();return n};const yes=run(it.b),no=run(it.b^1);const foe=pi===g.pend.from?it.p:g.pend.from;
    const d=(judge(no,pi)-judge(yes,pi))+(side(yes,foe)>=1e5||side(no,pi)>=1e5?1e4:0);return{t:'resp',no:d>15,q:it.p}}
  if(g.cur!==pi)return null;
  if(g.mustDisc)return{t:'discard',cards:P.hand.slice().sort((a,b)=>inHand(g,P,a)-inHand(g,P,b)).slice(0,g.mustDisc)};
  const base=judge(g,pi);let beam=[{g:think(g,pi),f:null,s:base}],best={s:base+(P.hand.length>7?-2:0),f:{t:'end'}};
  for(let k=0;k<4&&beam.length;k++){const nx=[];for(const b of beam){for(const a of choices(b.g,pi)){if(a.t==='move'&&g.mt===g.turn&&g.mv>2)continue;const n=tryAct(b.g,pi,a);if(!n)continue;
      const v0=judge(n,pi);if(a.t==='act'&&(HIT.has(D[a.c].a)||D[a.c].k==='r')){const o=n.p.length>2&&a.to==null?.06:.13;n.free=(n.free||0)-Math.min(60,Math.max(0,v0-b.s))*o}
      const s=judge(n,pi)-k*.01-(a.t==='move'?.5:0),z={g:n,f:b.f||a,s};if(s>best.s+.05)best=z;if(n.win==null)nx.push(z)}}
    nx.sort((a,b)=>b.s-a.s);const seen=new Set();beam=nx.filter(z=>{const q=z.s.toFixed(3);if(seen.has(q))return false;seen.add(q);return true}).slice(0,5)}
  if(best.f.t==='move'){if(g.mt!==g.turn){g.mt=g.turn;g.mv=0}g.mv++}return best.f}
const play=(g,i,lv)=>{if(lv===0)return botLow(g,i);if(lv===2){try{const a=botHigh(g,i);if(a)return a}catch(e){}}return bot(g,i)};
// ===== 牌桌：座位、电脑、断线托管、超时 =====
class Table{
  constructor(o){this.code=o.code;this.host=null;this.seats=[];this.g=null;this.max=o.max||5;this.limit=o.limit||0;this.pace=o.pace||1300;this.onchange=o.onchange||(()=>{});this.ver=0;this.mark=0;this.key='';this.wins={};this.map=MAPS.includes(o.map)?o.map:'yn';this.mode=MODES.includes(o.mode)?o.mode:'c';this.lv=[0,1,2].includes(o.lv)?o.lv:1}
  bump(){this.ver++;this.onchange()}
  idx(id){return this.seats.findIndex(s=>s.id===id)}
  clean(n){return String(n??'').replace(/[\u0000-\u001f<>&"'`\u200b-\u200f\u202a-\u202e]/g,'').trim().slice(0,8)||'旅人'}
  join(id,name,av){let i=this.idx(id);if(i>=0){const s=this.seats[i];if(!s.on){s.on=1;s.gone=0;this.bump()}return null}
    if(this.g&&this.g.win==null)return'这桌已经开局了';if(this.seats.length>=this.max)return'这桌坐满了';
    if(this.g){this.g=null}
    av=(av|0)&7;while(this.seats.some(s=>s.av===av))av=(av+1)%8;name=this.clean(name);if(this.seats.some(s=>s.name===name)){let k=2;while(this.seats.some(s=>s.name===name.slice(0,7)+k))k++;name=name.slice(0,7)+k}this.seats.push({id,name,av,bot:0,on:1});if(!this.host)this.host=id;this.bump();return null}
  drop(id){const s=this.seats[this.idx(id)];if(!s||!s.on)return;s.on=0;s.gone=Date.now();if(!this.g&&id!==this.host){this.seats.splice(this.idx(id),1)}this.bump()}
  leave(id){const i=this.idx(id);if(i<0)return;if(this.g&&this.g.win==null){this.seats[i].on=0;this.seats[i].gone=1}else{this.seats.splice(i,1);this.g=null}if(this.host===id){const n=this.seats.find(s=>!s.bot&&s.on);if(n)this.host=n.id}this.bump()}
  addBot(){const names=['阿茶','小满','阿远','金花','阿鹏'],n=names.find(x=>!this.seats.some(s=>s.name===x));const used=new Set(this.seats.map(s=>s.av));let av=0;while(used.has(av))av++;this.seats.push({id:'bot'+Math.random().toString(36).slice(2,7),name:n,av,bot:1,on:1})}
  start(){const n=this.seats.length;this.g=this.mode==='b'?new Bid(n):this.mode==='p'?new Fix(n,null,this.map):new Game(n,null,undefined,this.mode);this.mark=Date.now();this.key=''}
  action(id,a){const i=this.idx(id);if(i<0)return'你不在这桌';const own=id===this.host;let e=null;
    if(a.t==='bot'){if(!own||(this.g&&this.g.win==null)||this.seats.length>=this.max)return'现在不能加电脑';this.g=null;this.addBot()}
    else if(a.t==='conf'){if(!own||(this.g&&this.g.win==null))return'开局后不能更换';this.g=null;if(MAPS.includes(a.map))this.map=a.map;if(MODES.includes(a.mode))this.mode=a.mode;if([0,1,2].includes(a.lv))this.lv=a.lv}
    else if(a.t==='kick'){if(!own||(this.g&&this.g.win==null))return'现在不能调整座位';const s=this.seats[a.i];if(!s||s.id===id)return'不能移除';this.seats.splice(a.i,1);this.g=null}
    else if(a.t==='start'){if(!own)return'等桌主开局';if(this.g&&this.g.win==null)return'已经开局';this.seats=this.seats.filter(s=>s.bot||s.on);if(this.seats.length<2)return'至少 2 人才能开局';this.start()}
    else if(a.t==='lobby'){if(!own||!this.g||this.g.win==null)return'这局还没结束';this.g=null}
    else{if(!this.g)return'还没开局';const w=this.g.win;e=this.g.act(i,a);if(!e)this.mark=Date.now();if(!e&&this.g.k)this.over();else if(!e&&w==null&&this.g.win!=null){const s=this.seats[this.g.win];this.wins[s.id]=(this.wins[s.id]||0)+1}}
    if(!e)this.bump();return e}
  tick(now){now=now||Date.now();const g=this.g;if(!g||g.win!=null)return;if(g.k)return this.mini(g,now);
    const w=g.waiting(),key=g.en+'|'+g.left+'|'+w.join()+'|'+g.mustDisc;if(key!==this.key){this.key=key;this.mark=now}
    // 3 张出满后自动结束回合（手牌超过 7 张时会先进入弃牌）
    if(!g.pend&&!g.mustDisc&&g.left<1){if(now-this.mark<1400)return;g.act(g.cur,{t:'end'});this.mark=now;this.key='';this.bump();return}
    for(const i of w){const s=this.seats[i],away=!s.on&&now-(s.gone||0)>12000,late=this.limit&&now-this.mark>this.limit;
      if((s.bot||away)&&now-this.mark<this.pace)continue;if(!s.bot&&!away&&!late)continue;
      const a=play(g,i,s.bot?this.lv:1);if(!a)continue;let e=g.act(i,a);if(e){e=g.act(i,g.pend?{t:'resp',no:false}:{t:'end'})}
      this.mark=now;this.key='';if(g.win!=null){this.wins[s.id]=(this.wins[s.id]||0)+1}this.bump();return}}
  over(){const g=this.g;if(g&&g.win!=null&&!g.cnt){g.cnt=1;const s=this.seats[g.win];this.wins[s.id]=(this.wins[s.id]||0)+1}}
  mini(g,now){let ch=false;if(g.k==='b'){if(g.tick(now)){this.over();return this.bump()}for(const i of g.waiting()){const s=this.seats[i],away=!s.on&&now-(s.gone||0)>8000,late=now-g.at>45000,w=s.bot?1200+i*700:0;if(!s.bot&&!away&&!late)continue;if(now-g.at<w)continue;g.act(i,{t:'bid',v:late&&!s.bot&&!away?0:g.bot(i,s.bot?this.lv:1)});ch=true;break}}
    else{this.seats.forEach((s,i)=>{if(g.win!=null||!s.bot||now<g.t0)return;const t=g.nx[i]||(g.nx[i]=g.t0+2600);if(now<t)return;const a=g.bot(i);if(a){g.act(i,a);g.nx[i]=now+(a.t==='rot'?1500:3400)*[1.7,1,.62][this.lv]*g.lv[i]*(.7+Math.random()*.7);ch=true}})}
    if(ch){this.over();this.bump()}}
  pub(){const g=this.g;const o=this.pub0(g&&g.k?null:g);if(g&&g.k)o.g=g.pub();return o}
  pub0(g){return{v:this.ver,code:this.code,host:this.host,max:this.max,map:this.map,mode:this.mode,lv:this.lv,seats:this.seats.map(s=>[s.id,s.name,s.av,s.bot,s.on,this.wins[s.id]||0]),
    tl:this.limit&&g?Math.max(0,Math.round((this.limit-(Date.now()-this.mark))/1000)):0,
    g:g?{cur:g.cur,left:g.left,md:g.mustDisc,win:g.win,deck:g.deck.length,goal:g.goal,mx:g.mx,fest:g.fest,top:g.disc.length?g.disc[g.disc.length-1]:null,turn:g.turn,ev:g.ev,pend:g.pend,st:g.win!=null?g.st:null,ms:g.win!=null?(g.t1||(g.t1=Date.now()))-(g.t0||0):0,p:g.p.map(p=>[p.hand.length,p.bank,p.sets.map(s=>[s.c,s.k,s.h,s.H])])}:null}}
  hand(id){const i=this.idx(id);return this.g&&!this.g.k&&i>=0?this.g.p[i].hand:[]}
  save(){return JSON.stringify({c:this.code,h:this.host,s:this.seats,w:this.wins,m:this.map,o:this.mode,l:this.lv,g:this.g&&Object.assign({},this.g,{r:0})})}
  static load(str,o){const j=JSON.parse(str),t=new Table(o);t.code=j.c;t.host=j.h;t.seats=j.s;t.wins=j.w||{};t.map=j.m||'yn';t.mode=j.o||'c';t.lv=j.l??1;t.seats.forEach(s=>{if(!s.bot&&s.id!==j.h){s.on=0;s.gone=Date.now()}});if(j.g){t.g=Object.assign(Object.create((j.g.k==='b'?Bid:j.g.k==='p'?Fix:Game).prototype),j.g);t.g.r=Math.random}t.ver=1;t.mark=Date.now();return t}
}
const X={RENT,PV,COLORS,D,isProp,need,full,rentOf,fullColors,worth,payable,suggest,bestColor,spot,Game,Table,bot,play,tableCards,FEST,MAPS,MODES,Bid,Fix,bidScore,GK,GV};
if(typeof module!=='undefined'&&module.exports)module.exports=X;else root.YN=X;
})(typeof self!=='undefined'?self:this);
