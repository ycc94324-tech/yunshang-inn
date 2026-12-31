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
class Game{
  constructor(n,rnd,first){this.r=rnd||Math.random;this.deck=this.shuffle(D.map(c=>c.id));this.disc=[];this.p=[];for(let i=0;i<n;i++)this.p.push({hand:[],bank:[],sets:[]});
    this.cur=first??Math.floor(this.r()*n);this.left=0;this.pend=null;this.win=null;this.mustDisc=0;this.turn=0;this.ev=[];this.en=0;
    for(let k=0;k<5;k++)this.p.forEach(p=>p.hand.push(this.deck.pop()));this.begin()}
  shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(this.r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  log(e){e.n=++this.en;this.ev.push(e);if(this.ev.length>7)this.ev.shift()}
  draw(p,n){let k=0;for(;k<n;k++){if(!this.deck.length){if(!this.disc.length)break;this.deck=this.shuffle(this.disc);this.disc=[]}this.p[p].hand.push(this.deck.pop())}return k}
  begin(){this.turn++;this.left=3;this.mustDisc=0;const n=this.draw(this.cur,this.p[this.cur].hand.length?2:5);this.log({e:'turn',p:this.cur,v:n})}
  next(){this.cur=(this.cur+1)%this.p.length;this.begin()}
  checkWin(){if(this.win!=null)return true;for(let i=0;i<this.p.length;i++){const q=(this.cur+i)%this.p.length;if(fullColors(this.p[q])>=3){this.win=q;this.pend=null;this.log({e:'win',p:q});return true}}return false}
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
      if(l.length>this.left)return`这回合只能再出 ${this.left} 张`;const pr=a.as==='prop';if(!l.every(([x,k])=>pr?isProp(x)&&D[x].cs.includes(k):!isProp(x)))return pr?'只有地产能一起打出':'地产不能存银行';
      for(const[x,k]of l){if(this.win!=null)break;this.act(pi,pr?{t:'prop',c:x,color:k}:{t:'bank',c:x})}return null}
    const c=a.c,d=D[c];if(!P.hand.includes(c))return'这张牌不在你手里';if(this.left<1)return'这回合已经出满 3 张';
    const use=(...cs)=>{cs.forEach(x=>P.hand.splice(P.hand.indexOf(x),1));this.left-=cs.length};
    const foe=q=>Number.isInteger(q)&&q!==pi&&this.p[q];const others=()=>this.p.map((_,i)=>i).filter(i=>i!==pi);
    if(a.t==='bank'){if(isProp(c))return'地产不能存银行';use(c);P.bank.push(c);this.log({e:'bank',p:pi,c});return null}
    if(a.t==='prop'){if(!isProp(c)||!d.cs.includes(a.color))return'请选择一个颜色';const b=P.sets.filter(full).length;use(c);place(P,c,a.color);this.log({e:'prop',p:pi,c,s:a.color,v:P.sets.filter(full).length>b?1:0});this.checkWin();return null}
    if(a.t!=='act')return'无效操作';
    if(d.k==='r'){const st=P.sets.filter(s=>s.c===a.color).sort((x,y)=>rentOf(y)-rentOf(x))[0];if(!d.cs.includes(a.color)||!st)return'你没有这个颜色的地产';let amt=rentOf(st);if(!amt)return'只有万能牌，收不了租';
      if(d.any&&!foe(a.to))return'请选择收租对象';const db=[...new Set(a.dbl||[])];if(!db.every(x=>D[x]&&D[x].a==='double'&&P.hand.includes(x)))return'没有「旅游旺季」';if(1+db.length>this.left)return'出牌次数不够';
      amt*=2**db.length;use(c,...db);this.disc.push(c,...db);this.log({e:'rent',p:pi,c,s:a.color,v:amt,d:db.length});this.demand('rent',c,(d.any?[a.to]:others()).map(p=>({p,a:amt})));return null}
    if(d.k!=='a')return'这张牌不能这样用';const T=this.p[a.to];const loose=(p,x)=>{const s=spot(p,x);return s&&!full(s)};
    const go=(kind,items,x)=>{use(c);this.disc.push(c);this.log(Object.assign({e:'act',p:pi,c},a.to!=null?{q:a.to}:{}));this.demand(kind,c,items,x);return null};
    switch(d.a){
      case'go':use(c);this.disc.push(c);this.log({e:'act',p:pi,c});this.draw(pi,2);return null;
      case'sly':if(!foe(a.to)||!loose(T,a.x))return'只能拿未成套的地产';return go('sly',[{p:a.to}],{c:a.x});
      case'forced':if(!foe(a.to)||!loose(T,a.x)||!loose(P,a.m))return'只能互换未成套的地产';return go('forced',[{p:a.to}],{c:a.x,m:a.m});
      case'breaker':if(!foe(a.to)||!T.sets.some(s=>s.c===a.s&&full(s)))return'对方没有这套成套地产';return go('breaker',[{p:a.to}],{s:a.s});
      case'debt':if(!foe(a.to))return'请选择讨债对象';return go('debt',[{p:a.to,a:5}]);
      case'bday':return go('bday',others().map(p=>({p,a:2})));
      case'house':case'hotel':{if(a.color==='tr'||a.color==='ut')return'火车站和水电风电不能加盖';const s=P.sets.find(s=>s.c===a.color&&full(s)&&(d.a==='house'?s.h==null:s.h!=null&&s.H==null));if(!s)return d.a==='house'?'需要一套还没加盖的成套地产':'需要先盖好云南民宿';use(c);if(d.a==='house')s.h=c;else s.H=c;this.log({e:'build',p:pi,c,s:a.color});return null}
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
    let no=false;if(pi===g.pend.from)no=['breaker','sly'].includes(g.pend.kind)||it.a>=5;else{const k=g.pend.kind;if(k==='breaker')no=true;else if(k==='sly'||k==='forced'){const s=spot(P,g.pend.x.c);no=!!s&&(s.k.length+1>=need(s.c)||fullColors(g.p[g.pend.from])===2)}else{const bank=P.bank.reduce((a,c)=>a+D[c].v,0);no=it.a>=5||(bank<it.a&&P.sets.some(full))}}
    return{t:'resp',no,q:it.p}}
  if(g.cur!==pi)return null;
  if(g.mustDisc)return{t:'discard',cards:H.slice().sort((a,b)=>keep(P,a)-keep(P,b)).slice(0,g.mustDisc)};
  // 免费调整万能牌：能多成一套就换
  for(const s of P.sets)if(!full(s)||s.k.length>need(s.c))for(const c of s.k)if(D[c].k==='w')for(const t of D[c].cs)if(t!==s.c){const o=P.sets.find(z=>z.c===t&&!full(z));if(o&&o.k.length===need(t)-1&&o.k.some(x=>!D[x].all)&&!P.sets.some(z=>z.c===t&&full(z)))return{t:'move',c,color:t}}
  if(g.left<1)return{t:'end'};
  const has=a=>H.find(c=>D[c].a===a),opts=[],push=(s,a)=>opts.push([s,a]);const mine=fullColors(P);
  const val=(o,c)=>{const s=o.sets.find(s=>s.c===c&&!full(s));return s?s.k.length:0};
  const gain=card=>{const c=bestColor(P,card),n=val(P,c);return(n+1>=need(c)&&!P.sets.some(s=>s.c===c&&full(s))?30:0)+(n+1)/need(c)*8};
  H.forEach(c=>{const d=D[c];if(isProp(c)){const cl=bestColor(P,c);push(20+gain(c)+(mine===2&&gain(c)>=30?100:0),{t:'prop',c,color:cl})}else if(d.k==='m')push(6+d.v*.6+(worth(P)<6?6:0),{t:'bank',c})});
  const x=foes.map(o=>({...o,full:o.p.sets.filter(full),w:payable(o.p).reduce((a,c)=>a+D[c].v,0)}));
  let c=has('breaker');if(c!=null){let b=null;x.forEach(o=>o.full.forEach(s=>{const v=60+rentOf(s)+o.full.length*8+(mine===2&&!P.sets.some(z=>z.c===s.c&&full(z))?100:0);if(!b||v>b[0])b=[v,{t:'act',c,to:o.i,s:s.c}]}));if(b)push(...b)}
  c=has('go');if(c!=null)push(H.length<=8||g.left<3?34:18,{t:'act',c});
  c=has('sly');if(c!=null){let b=null;x.forEach(o=>o.p.sets.filter(s=>!full(s)).forEach(s=>s.k.forEach(k=>{const v=12+gain(k)+s.k.length*2+(mine===2&&gain(k)>=30?100:0);if(!b||v>b[0])b=[v,{t:'act',c,to:o.i,x:k}]})));if(b&&b[0]>20)push(...b)}
  c=has('forced');if(c!=null){let b=null;const low=P.sets.filter(s=>!full(s)).flatMap(s=>s.k.filter(k=>!D[k].all).map(k=>({k,s})));x.forEach(o=>o.p.sets.filter(s=>!full(s)).forEach(s=>s.k.forEach(k=>low.forEach(l=>{if(l.s.c===bestColor(P,k))return;const v=8+gain(k)-l.s.k.length*4-(val(o.p,bestColor(o.p,l.k))+1>=need(bestColor(o.p,l.k))?25:0)+(mine===2&&gain(k)>=30?100:0);if(!b||v>b[0])b=[v,{t:'act',c,to:o.i,x:k,m:l.k}]}))));if(b&&b[0]>22)push(...b)}
  const rich=x.slice().sort((a,b)=>b.w-a.w)[0];
  c=has('debt');if(c!=null&&rich.w>=2)push(14+Math.min(5,rich.w)*3,{t:'act',c,to:rich.i});
  c=has('bday');if(c!=null){const v=x.reduce((a,o)=>a+Math.min(2,o.w),0);if(v>=1)push(12+v*3,{t:'act',c})}
  H.filter(c=>D[c].k==='r').forEach(c=>{const d=D[c];const s=P.sets.filter(s=>d.cs.includes(s.c)).sort((a,b)=>rentOf(b)-rentOf(a))[0];if(!s||!rentOf(s))return;const r=rentOf(s),db=H.filter(z=>D[z].a==='double').slice(0,Math.max(0,g.left-1)),use=r>=3?db:[],amt=r*2**use.length;const v=d.any?Math.min(amt,rich.w):x.reduce((a,o)=>a+Math.min(amt,o.w),0);if(v>=2)push(10+v*3,{t:'act',c,color:s.c,to:d.any?rich.i:undefined,dbl:use})});
  ['house','hotel'].forEach(k=>{c=has(k);if(c!=null){const s=P.sets.find(s=>full(s)&&s.c!=='tr'&&s.c!=='ut'&&(k==='house'?s.h==null:s.h!=null&&s.H==null));if(s)push(16,{t:'act',c,color:s.c})}});
  // 手牌过多时把用不上的行动牌存银行
  H.filter(c=>D[c].k==='a'||D[c].k==='r').forEach(c=>{const kp=keep(P,c);if(H.length>7||(worth(P)<5&&kp<7))push(9-kp*.4+(H.length>8?4:0),{t:'bank',c})});
  opts.sort((a,b)=>b[0]-a[0]);if(opts.length&&(opts[0][0]>5))return opts[0][1];return{t:'end'}}
// ===== 牌桌：座位、电脑、断线托管、超时 =====
class Table{
  constructor(o){this.code=o.code;this.host=null;this.seats=[];this.g=null;this.max=o.max||5;this.limit=o.limit||0;this.pace=o.pace||1300;this.onchange=o.onchange||(()=>{});this.ver=0;this.mark=0;this.key='';this.wins={}}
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
  start(){this.g=new Game(this.seats.length);this.mark=Date.now();this.key=''}
  action(id,a){const i=this.idx(id);if(i<0)return'你不在这桌';const own=id===this.host;let e=null;
    if(a.t==='bot'){if(!own||(this.g&&this.g.win==null)||this.seats.length>=this.max)return'现在不能加电脑';this.g=null;this.addBot()}
    else if(a.t==='kick'){if(!own||(this.g&&this.g.win==null))return'现在不能调整座位';const s=this.seats[a.i];if(!s||s.id===id)return'不能移除';this.seats.splice(a.i,1);this.g=null}
    else if(a.t==='start'){if(!own)return'等桌主开局';if(this.g&&this.g.win==null)return'已经开局';this.seats=this.seats.filter(s=>s.bot||s.on);if(this.seats.length<2)return'至少 2 人才能开局';this.start()}
    else if(a.t==='lobby'){if(!own||!this.g||this.g.win==null)return'这局还没结束';this.g=null}
    else{if(!this.g)return'还没开局';const w=this.g.win;e=this.g.act(i,a);if(!e)this.mark=Date.now();if(!e&&w==null&&this.g.win!=null){const s=this.seats[this.g.win];this.wins[s.id]=(this.wins[s.id]||0)+1}}
    if(!e)this.bump();return e}
  tick(now){now=now||Date.now();const g=this.g;if(!g||g.win!=null)return;
    const w=g.waiting(),key=g.en+'|'+g.left+'|'+w.join()+'|'+g.mustDisc;if(key!==this.key){this.key=key;this.mark=now}
    // 3 张出满后自动结束回合（手牌超过 7 张时会先进入弃牌）
    if(!g.pend&&!g.mustDisc&&g.left<1){if(now-this.mark<1400)return;g.act(g.cur,{t:'end'});this.mark=now;this.key='';this.bump();return}
    for(const i of w){const s=this.seats[i],away=!s.on&&now-(s.gone||0)>12000,late=this.limit&&now-this.mark>this.limit;
      if((s.bot||away)&&now-this.mark<this.pace)continue;if(!s.bot&&!away&&!late)continue;
      const a=bot(g,i);if(!a)continue;let e=g.act(i,a);if(e){e=g.act(i,g.pend?{t:'resp',no:false}:{t:'end'})}
      this.mark=now;this.key='';if(g.win!=null){this.wins[s.id]=(this.wins[s.id]||0)+1}this.bump();return}}
  pub(){const g=this.g;return{v:this.ver,code:this.code,host:this.host,max:this.max,seats:this.seats.map(s=>[s.id,s.name,s.av,s.bot,s.on,this.wins[s.id]||0]),
    tl:this.limit&&g?Math.max(0,Math.round((this.limit-(Date.now()-this.mark))/1000)):0,
    g:g?{cur:g.cur,left:g.left,md:g.mustDisc,win:g.win,deck:g.deck.length,top:g.disc.length?g.disc[g.disc.length-1]:null,turn:g.turn,ev:g.ev,pend:g.pend,p:g.p.map(p=>[p.hand.length,p.bank,p.sets.map(s=>[s.c,s.k,s.h,s.H])])}:null}}
  hand(id){const i=this.idx(id);return this.g&&i>=0?this.g.p[i].hand:[]}
  save(){return JSON.stringify({c:this.code,h:this.host,s:this.seats,w:this.wins,g:this.g&&Object.assign({},this.g,{r:0})})}
  static load(str,o){const j=JSON.parse(str),t=new Table(o);t.code=j.c;t.host=j.h;t.seats=j.s;t.wins=j.w||{};t.seats.forEach(s=>{if(!s.bot&&s.id!==j.h){s.on=0;s.gone=Date.now()}});if(j.g){t.g=Object.assign(Object.create(Game.prototype),j.g);t.g.r=Math.random}t.ver=1;t.mark=Date.now();return t}
}
const X={RENT,PV,COLORS,D,isProp,need,full,rentOf,fullColors,worth,payable,suggest,bestColor,spot,Game,Table,bot,tableCards};
if(typeof module!=='undefined'&&module.exports)module.exports=X;else root.YN=X;
})(typeof self!=='undefined'?self:this);
