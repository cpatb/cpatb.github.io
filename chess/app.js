(async()=>{
const $=i=>document.getElementById(i),K='chess-popular-1',F='abcdefgh',DAY=864e5,now=()=>Date.now();
const get=(u,t)=>fetch(u).then(r=>{if(!r.ok)throw 0;return t?r.text():r.json()});
let S={};try{S=JSON.parse(localStorage.getItem(K))||{}}catch(e){}
let D,Z,OP;
try{[D,Z,OP]=await Promise.all(['courses.json','puzzles.json','opuzzles.json'].map(u=>get('data/'+u)))}
catch(e){$('mn').innerHTML='<p>The openings could not load. Check your connection and open the app again.</p>';return}
const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const num=i=>(i>>1)+1+(i%2?'...':'.');
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const parse=f=>{const o={};f.split(' ')[0].split('/').forEach((r,y)=>{let x=0;for(const c of r){if(c>'0'&&c<'9')x+=+c;else o[F[x++]+(8-y)]=c}});return o};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// saved progress. done and mt come from the first version of the app
const done=S.done||{};let mt=S.mt||{};const sr=S.sr||{},best=S.best||{},op=S.op||{r:1000,n:0,s:{}},ar=S.ar||{},days=S.days||{};let lastC=S.o;
const save=()=>{try{localStorage.setItem(K,JSON.stringify({o:lastC,done,mt,sr,best,op,ar,days}))}catch(e){}};
const mark1=()=>{const d=new Date(now());days[d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()]=1};
D.forEach((c,ci)=>{c.i=ci;c.l.forEach((l,i)=>{l.c=c;l.i=i;l.id=c.n+'|'+(l.o||l.i2);l.len=l.p.length})});
// a line learned in the old version gets a first review, spread over two weeks
let mig=0;for(const c of D)for(const l of c.l)if(l.o&&done[l.o]&&!sr[l.id]){sr[l.id]={d:now()+(mig++%14)*DAY,s:3,f:5,t:now(),n:1}}
// spaced repetition: FSRS 5 with its published default weights
const W=[.4072,1.1829,3.1262,15.4722,7.2102,.5316,1.0651,.0234,1.616,.1544,1.0824,1.9813,.0953,.2975,2.2042,.2407,2.9466,.5034,.6567],cl=(x,a,b)=>Math.min(b,Math.max(a,x));
function grade1(id,g){const o=sr[id],t=now();let s,f;const d0=x=>W[4]-Math.exp(W[5]*(x-1))+1;
if(!o){s=W[g-1];f=cl(d0(g),1,10)}else{const e=Math.max(0,(t-o.t)/DAY),r=Math.pow(1+19/81*e/o.s,-.5);f=o.f-W[6]*(g-3)*(10-o.f)/9;f=cl(W[7]*d0(4)+(1-W[7])*f,1,10);
if(e<.5)s=o.s*Math.exp(W[17]*(g-3+W[18]));else if(g===1)s=Math.min(o.s,W[11]*Math.pow(o.f,-W[12])*(Math.pow(o.s+1,W[13])-1)*Math.exp(W[14]*(1-r)));
else s=o.s*(1+Math.exp(W[8])*(11-o.f)*Math.pow(o.s,-W[9])*(Math.exp(W[10]*(1-r))-1)*(g===2?W[15]:1))}
s=cl(s,.1,3650);sr[id]={d:t+(g===1?600000:Math.max(1,Math.round(s))*DAY),s:+s.toFixed(3),f:+f.toFixed(3),t,n:(o?o.n:0)+1}}
const learned=c=>c.l.filter(l=>sr[l.id]),dueL=c=>learned(c).filter(l=>sr[l.id].d<=now()),allDue=()=>D.flatMap(dueL).sort((a,b)=>sr[a.id].d-sr[b.id].d);
// how much of what opponents play is covered by a set of lines, over their first three choices
function cover(c,ls){const seen=new Set();let t=0;for(const l of ls){let k='',p=l.w,n=0;const st=l.rt;for(let i=0;i<l.len;i++){const q=c.q[l.p[i]];k+=q[0]+' ';if(i>=st&&(i%2===0)!==(c.c==='W')){p*=q[2]/100;if(++n===3)break}}if(!seen.has(k)){seen.add(k);t+=p}}return Math.min(99,Math.round(t*100))}
let mode='',sel=null,bad=null,flip=false,tok=0,G=null,T=[],B=null,BK=null,Q=null,score=0,asked=0,cs='esc',M=null,R=null,SES=null,O=null,A=null,C=D.find(c=>c.n===lastC)||D[0];
const later=(f,ms)=>{const t=++tok;setTimeout(()=>{if(t===tok)f()},ms)};
const SETS=[['esc','King escape squares','Where can the king go?'],['checks','Look at every check','What checks do you have?'],['loose','Loose pieces','What is nobody guarding?'],['pin','Pinned pieces','What can\'t move?'],['guard','Remove the guard','Which piece is doing the work?'],['line','Clear the line','Is your own piece in the way?'],['threat','What do they want?','What would they play next?'],['mix','Mixed','All of them, no hints']];
const due=()=>Z.filter(p=>{const m=mt[p.id];return m&&m.ok&&m.lv!=null&&m.lv<4&&m.due<=now()});
const inSet=()=>cs==='rev'?M.list:Z.filter(p=>p.s===cs);const side=w=>w?'White':'Black',sq=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' and '+a[a.length-1];
function mark(s){const p=M.p;if(M.end)return '';if(M.ph==='tap')return M.pick.includes(s)?' pk':'';if(M.ph==='done'){if(!p.g)return '';const g=p.g.find(x=>x[0]===s);return g?(g[1]==='own'?' ow':' gr'):''}
return M.q&&M.step===0&&p.a.includes(s)?' ex':''}
function pop(list){tok++;sel=bad=null;const L=list||(M&&M.list)||null,pool=cs==='rev'?L:Z.filter(p=>p.s===cs),left=cs==='rev'?pool.filter(p=>due().includes(p)):pool.filter(p=>!mt[p.id]||!mt[p.id].ok);
if(!left.length){const p=pool[pool.length-1],g=new Chess(p.fen);p.sol.forEach(u=>g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:'q'}));M={p,g,end:true,ph:'end',last:null,list:L};return}
const p=cs==='rev'?left[0]:left.find(p=>!mt[p.id])||left.find(p=>!M||p.id!==M.p.id)||left[0],q=cs!=='rev'&&p.q;
M={p,g:new Chess(p.fen),step:0,ph:q?'tap':'play',q,pick:[],ok:true,last:null,msg:'',note:'',list:L}}
const ask1=p=>{const o=side(!p.w);return {esc:['Where can the king go?',`Say it's ${o}'s turn. Tap every square the ${o.toLowerCase()} king could move to.`],checks:['What checks do you have?','Tap every square where you can give check.'],loose:['What is nobody guarding?',`Tap every ${o.toLowerCase()} piece that has no protection. Skip the pawns.`],pin:['What can\'t move?',`One ${o.toLowerCase()} piece is stuck because its king is behind it. Tap it.`],guard:['Which piece is doing the work?',`Tap the ${o.toLowerCase()} piece you want out of the way.`],line:['Is your own piece in the way?','One of your pieces is blocking another. Tap it.'],threat:['What do they want?',`Say ${o} moves next. Tap the square their best move lands on.`]}[p.s]};
const play1={esc:'Cover the exits and give check.',checks:'Now pick the right one.',loose:'Attack it and something else together.',pin:'It can\'t move. Use that.',guard:'Make it leave or take it.',line:'Move it so your opponent has to react.',threat:'Stop it, or do something bigger.'};
function mates(){const p=M.p,me=side(p.w),op=side(!p.w);
const PS=inSet(),nmS=cs==='rev'?'Review':SETS.find(s=>s[0]===cs)[1];
$('dt').innerHTML=PS.map(z=>`<i class="${mt[z.id]&&!(cs==='rev'&&due().includes(z))?(mt[z.id].ok?'y':mt[z.id].again?'':'n'):''}${z===p&&!M.end?' c':''}"></i>`).join('');$('mv').textContent='';
if(M.end){$('nm').textContent=nmS+(cs==='rev'?' done':', finished');if(cs==='rev'){$('bl').textContent='Nothing else is due today.';$('tx').textContent='Puzzles you missed come back after a day, then three days, a week and three weeks.';$('nx').textContent='All sets';return}
const f=PS.filter(z=>mt[z.id].first),h=PS.filter(z=>!z.q),u=h.filter(z=>mt[z.id].first).length;$('bl').textContent=`${f.length} of ${PS.length} on the first try, ${u} of ${h.length} without a hint.`;
$('tx').textContent=f.length===PS.length?'You got all of them. Go on to the next set.':'The ones you missed will show up under Review tomorrow.';$('nx').textContent='All sets';return}
$('nm').textContent=nmS;$('bl').textContent=`${PS.indexOf(p)+1} of ${PS.length}. ${me} ${p.k?'mates in '+p.k:'to move'}${M.q||cs==='mix'||cs==='rev'?'':', no hint'}.`;
$('nx').hidden=M.ph==='play';
if(M.ph==='tap'){const a=ask1(p);$('mv').textContent=a[0];$('tx').textContent=a[1];$('nx').textContent='Done';$('nx').disabled=!M.pick.length}
else{$('nx').disabled=false;if(M.ph==='play'){$('mv').textContent=M.step?'And now?':'Find the move';$('tx').textContent=M.msg||(M.q?play1[p.s]:p.s==='esc'?'Work out where the king can go first.':'')}
else if(M.ph==='wrong'){$('mv').textContent=M.head;$('tx').textContent=M.msg;$('nx').textContent='Try again';$('nx').disabled=!M.rdy}
else{$('mv').textContent=(p.k?'Checkmate. ':'')+(M.alt?M.alt+' works too':p.san);$('tx').textContent=M.note||p.t+(p.g?' Tap a colored square to see why.':'');$('nx').textContent='Next puzzle';$('src').hidden=false;$('src').href=p.url}}}
function wrongM(mv,k){const p=M.p,u=mv.from+mv.to+(mv.promotion||''),op=side(!p.w);let r=p.ref?(k===0?p.ref[u]:null):(p.refs[k][0][u]||p.refs[k][0][mv.from+mv.to]||null);M.ok=false;M.last=[mv.from,mv.to];M.ph='wrong';M.rdy=false;M.head=mv.san;
if(!r&&!p.ref){M.msg='There is something better here.';M.rdy=true;draw();return}
if(!r){const a=M.g.moves({verbose:true}),x=a.find(m=>m.piece==='k')||a[0];if(x)r=[M.g.in_check()?1:0,x.from+x.to+(x.promotion||''),x.san,names[x.piece],x.captured?1:0,x.to]}
if(!r){M.msg='That ends the game without checkmate.';M.rdy=true;draw();return}
const more=p.ref?(p.k-k>1?' There is no mate on the next move.':''):r[6]?' That loses.':' Your chance is gone.';
M.msg=!r[0]?(p.k&&p.k-k===1?'That is not check, so it can\'t be mate.':`Not check. ${op} answers ${r[2]}.${more}`):r[3]==='king'?(r[4]?`Check, but the king takes on ${r[5]}.${more}`:`Check, but the king slips out to ${r[5]}.${more}`):r[4]?`Check, but the ${r[3]} takes on ${r[5]}.${more}`:`Check, but ${r[2]} blocks it.${more}`;
draw();const t=++tok;setTimeout(()=>{if(t!==tok)return;M.g.move({from:r[1].slice(0,2),to:r[1].slice(2,4),promotion:r[1][4]||'q'});M.last=[r[1].slice(0,2),r[1].slice(2,4)];M.rdy=true;draw()},900)}
function setTo(k){const p=M.p;M.g=new Chess(p.fen);M.last=null;for(let i=0;i<k*2;i++){const u=p.sol[i];M.g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:'q'});M.last=[u.slice(0,2),u.slice(2,4)]}M.step=k;M.ph='play'}
function mtap(s){const p=M.p;if(M.end)return;
if(M.ph==='tap'){M.pick=M.pick.includes(s)?M.pick.filter(x=>x!==s):M.pick.concat(s);draw();return}
if(M.ph==='done'){const g=p.g&&p.g.find(x=>x[0]===s);if(g){M.note=g[1]==='own'?`${s} is blocked by its own ${g[2]}.`:`${s} is covered by the ${sq(g[2].map(x=>x.replace(" "," on ")))}.`;draw()}return}
if(M.ph!=='play')return;const q=M.g.get(s);
if(sel&&sel!==s){const mv=M.g.move({from:sel,to:s,promotion:'q'});if(mv){sel=null;M.msg='';const k=M.step,u=p.sol[k*2];
const alt=p.refs&&p.refs[k][1].some(x=>x.slice(0,4)===mv.from+mv.to);if(M.g.in_checkmate()||alt||u.slice(0,4)===mv.from+mv.to){M.last=[mv.from,mv.to];if(M.g.in_checkmate()||alt||k*2===p.sol.length-1){M.ph='done';if(alt&&!M.g.in_checkmate())M.alt=mv.san;gradeP(p);save();draw()}
else{M.ph='wait';M.msg='';draw();$('nx').hidden=true;$('mv').textContent=mv.san;$('tx').textContent='Good. Watch the reply.';const t=++tok;setTimeout(()=>{if(t!==tok)return;setTo(k+1);draw()},900)}}
else wrongM(mv,k);return}}
sel=q&&(q.color==='w')===(M.g.turn()==='w')&&sel!==s?s:null;board()}
function gradeP(p){const o=mt[p.id],n={ok:M.ok,first:o?o.first:M.ok};
if(cs==='rev'){n.ok=true;n.lv=M.ok?(o.lv||0)+1:0;n.due=now()+[1,3,7,21,0][n.lv]*DAY}
else if(!M.ok||(o&&o.lv!=null)){n.lv=0;n.due=now()+DAY}
mt[p.id]=n}
function mnext(){const p=M.p;if(M.end){M=null;show('sets');return}
else if(M.ph==='tap'){const no=M.pick.filter(s=>!p.a.includes(s)),un=p.a.filter(s=>!M.pick.includes(s)),one=p.a.length===1&&p.s!=='esc'&&p.s!=='loose';if(no.length||un.length)M.ok=false;
M.msg=(!no.length&&!un.length?'Right. ':one?`It's the one on ${p.a[0]}. `:`${un.length?'You missed '+sq(un)+'. ':''}${no.length?(p.s==='esc'?'The king can\'t go to ':p.s==='loose'?'Something guards ':'No check on ')+sq(no)+'. ':''}`)+(p.tm?`They want ${p.tm}. `:'')+play1[p.s];M.ph='play'}
else if(M.ph==='wrong')setTo(M.step);else if(M.ph==='done')pop();draw()}

const fen=()=>mode==='mate'?M.g.fen():mode==='free'?G.fen():mode==='name'?Q.f:mode==='op'?O.g.fen():mode==='arena'?(A.view!=null?A.f[A.view]:A.g.fen()):R.f[R.ply];
const white=()=>(mode==='mate'?M.p.w:mode==='free'?true:mode==='name'?Q.w:mode==='op'?O.w:mode==='arena'?A.w:R.c.c==='W')!==flip;
const arrow=(w,a,b)=>{const q=s=>{const f=F.indexOf(s[0]),r=+s[1];return w?[f+.5,8.5-r]:[7.5-f,r-.5]},[x1,y1]=q(a),[x2,y2]=q(b),d=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/d,uy=(y2-y1)/d,ex=x2-ux*.45,ey=y2-uy*.45;
return `<g fill="#ffd400" stroke="#ffd400" style="filter:drop-shadow(0 0 .04px #000) drop-shadow(0 0 .04px #000)"><line x1="${x1+ux*.25}" y1="${y1+uy*.25}" x2="${ex}" y2="${ey}" stroke-width=".15"/><path stroke="none" d="M${x2-ux*.1} ${y2-uy*.1}L${ex-uy*.24} ${ey+ux*.24}L${ex+uy*.24} ${ey-ux*.24}Z"/></g>`};
function board(){const o=parse(fen()),w=white();let last=null,next=null,dots=[];
const mv=g=>{if(sel)dots=g.moves({square:sel,verbose:true}).map(m=>m.to)};
if(mode==='mate'){last=M.last;if(M.ph==='play')mv(M.g)}
else if(mode==='free'){const h=G.history({verbose:true}).pop();last=h&&[h.from,h.to];mv(G)}
else if(mode==='op'){last=O.last;if(O.ph==='play')mv(O.g);if(O.ph==='play'&&O.miss>1)next=[O.sol[O.k].slice(0,2),O.sol[O.k].slice(2,4)]}
else if(mode==='arena'){if(A.view!=null){last=A.view?A.h[A.view-1].slice(0,2):null;if(A.slip&&A.view===A.slip.i)next=A.slip.b}else{last=A.h.length?A.h[A.h.length-1].slice(0,2):null;if(!A.over)mv(A.g)}}
else if(mode==='name')last=Q.last;
else{last=R.ply?R.v[R.ply-1]:null;if(sel)dots=new Chess(R.f[R.ply]).moves({square:sel,verbose:true}).map(m=>m.to);if(R.ply<R.v.length&&mine()&&(R.ph==='guide'||R.miss>1||R.dead))next=R.v[R.ply]}
let h='';for(let y=0;y<8;y++)for(let x=0;x<8;x++){const f=w?x:7-x,r=w?8-y:y+1,s=F[f]+r,p=o[s];let c=(f+r)%2?'d':'';
if(last&&(s===last[0]||s===last[1]))c+=' l';if(s===sel)c+=' s';if(s===bad)c+=' x';if(dots.includes(s))c+=' t';if(mode==='mate')c+=mark(s);
const pn=p?(p<'a'?'white-':'black-')+names[p.toLowerCase()]:'';
h+=`<button data-s="${s}" class="${c}" aria-label="${s}${pn?' '+pn.replace('-',' '):''}">${p?`<svg viewBox="0 0 40 40"><use href="#${pn}"/></svg>`:''}</button>`}
$('bd').innerHTML=h;const i=[...'01234567'];$('rk').innerHTML=i.map(y=>`<i>${w?8-y:+y+1}</i>`).join('');$('fi').innerHTML=i.map(x=>`<i>${F[w?x:7-x]}</i>`).join('');
$('ar').innerHTML=next?arrow(w,next[0],next[1]):''}
const say=(a,b)=>{$('mv').textContent=a||'';$('tx').innerHTML=b||''};
const btn=(pv,nx,fl)=>{for(const[i,t]of[['pv',pv],['nx',nx]]){$(i).hidden=!t;if(t)$(i).textContent=t;$(i).disabled=false}$('fl').hidden=!fl};
function draw(){const ln=['learn','practice','drill','time'].includes(mode);
$('an').hidden=mode!=='name';$('ex').hidden=mode!=='free';$('dt').hidden=mode!=='mate';$('bar').hidden=mode!=='time';$('src').hidden=true;$('bl').textContent='';
if(ln)lines();else if(mode==='mate'){btn('','x');mates()}else if(mode==='op')ops();else if(mode==='arena')arena();else if(mode==='name')quiz();else free();board()}

/* ---- opening lines ---- */
const mine=()=>(R.ply%2===0)===(R.c.c==='W');
const ndx=i=>R.c.q[R.l.p[i]];
function load(l,ph){const g=new Chess(),f=[g.fen()],v=[];for(const i of l.p){const m=g.move(l.c.q[i][0]);v.push([m.from,m.to,m.san]);f.push(g.fen())}
tok++;sel=bad=null;R={c:l.c,l,f,v,ply:0,ph,miss:0,ok:true,msg:'',dead:false,fin:false}}
// skip what is already known: jump to just before this line leaves the ones learned so far
function skip(l){let b=0;for(const x of learned(l.c))if(x!==l){let i=0;while(i<l.len&&x.p[i]===l.p[i])i++;b=Math.max(b,i)}return b>=l.len?0:b}
function begin(l,ph,at){load(l,ph);flip=false;const me=l.c.c==='W'?0:1;let k=Math.max(0,at||0);if(k%2!==me&&k)k--;R.ply=Math.min(k,l.len-1);if(R.ply&&!mine())R.ply--;if(R.ply<0)R.ply=0;draw();if(!mine())auto(450)}
const speed=()=>mode==='time'?170:mode==='drill'?260:520;
function auto(ms){later(()=>{R.ply++;R.miss=0;if(R.ply>=R.v.length)finish();else draw()},ms||speed())}
function adv(){sel=bad=null;R.ply++;R.miss=0;R.msg='';if(R.ply>=R.v.length){finish();return}draw();if(!mine())auto()}
function note(i){const q=ndx(i),me=(i%2===0)===(R.c.c==='W');let t=q[1]||'';if(!me&&i>=R.l.rt&&q[2])t+=(t?' ':'')+(q[2]>=95?'Nearly everyone plays this.':q[2]>=1?`${Math.round(q[2])}% of players do this.`:'Rare.');if(!me&&q[5])t+=' It\'s a mistake.';return `<b>${num(i)}${i%2?'':' '}${esc(R.v[i][2])}</b> ${esc(t)}`}
function lines(){const c=R.c,l=R.l;$('nm').textContent=mode==='learn'?l.n:c.n;
const head={learn:`Line ${l.i+1} of ${c.l.length}. ${R.ph==='guide'?'Follow the arrow.':'Now from memory.'}`,practice:SES?`${SES.i+1} of ${SES.list.length} to review.`:'',drill:SES?`Streak ${SES.score}. Best ${best['d|'+SES.key]||0}.`:'',time:SES?`Score ${SES.score}. Best ${best['t|'+SES.key]||0}.`:''}[mode];
$('bl').textContent=head;if(R.fin){fin();return}
if(R.dead){say('That ends it',`The move was ${esc(R.v[R.ply][2])}. ${esc(ndx(R.ply)[1]||'')}<br>${plural(SES.score,'line')} in a row.`);btn('Done','Go again');return}
btn(mode==='learn'&&R.ph==='guide'?'Previous':mode==='learn'||mode==='practice'?'Show me':'',mode==='learn'&&R.ph==='guide'?'Next':'',false);
$('pv').disabled=mode==='learn'&&R.ph==='guide'&&!R.ply;
const show=mode==='learn'||mode==='practice';
if(R.msg)say(R.head||'',R.msg);
else if(!R.ply)say(`You play ${c.c==='W'?'White':'Black'}`,mode==='practice'?'Play the line from memory.':'Your move.');
else if(!show)say('',`<b>${num(R.ply-1)}${R.ply%2?' ':''}${esc(R.v[R.ply-1][2])}</b>`);
else say('',(R.ply>1?`<span>${note(R.ply-2)}</span>`:'')+`<span>${note(R.ply-1)}</span>`)}
function finish(){R.fin=true;R.ply=R.v.length;
if(mode==='learn'){if(R.ph==='recall'){mark1();lastC=R.c.n;if(R.ok||sr[R.l.id])grade1(R.l.id,R.ok?3:1);else grade1(R.l.id,1);save()}}
else if(mode==='practice'){mark1();grade1(R.l.id,R.ok?3:1);if(R.ok)SES.ok++;save()}
else{mark1();SES.score++;if(mode==='time'){SES.end+=3000}const k=(mode==='time'?'t|':'d|')+SES.key;if(SES.score>(best[k]||0))best[k]=SES.score;save();draw();later(nextS,350);return}
draw()}
function when(id){const n=sr[id]?Math.max(0,sr[id].d-now()):0;return n<36e5?'in a few minutes':n<1.5*DAY?'tomorrow':'in '+Math.round(n/DAY)+' days'}
function fin(){const l=R.l,e=l.e,me=e==null?'':e>=250?'You are close to winning.':e>=90?'You are clearly better.':e>=35?'You are a little better.':e>-40?'The game is about even.':'Your opponent has a small edge.',end=`<span>${note(R.v.length-1)}</span>`+(l.tr?'<span>From here it is the same as a line you already have.</span>':'')+`<span>${me}</span>`;
if(mode==='learn'){if(R.ph==='guide'){say('End of the line',end);btn('Again','From memory')}
else if(R.ok){const n=nextNew(R.c);say('Learned',`You will see this line again ${when(l.id)}.`+end);btn('All lines',n?'Next line':'Back')}
else{say('Not clean yet','Go through it once more with no misses.');btn('Show me','Try again')}}
else if(mode==='practice'){const more=SES.i+1<SES.list.length;say(R.ok?'Right':'Missed',(R.ok?`Next time: ${when(l.id)}.`:'It goes back in the pile.')+end);btn('',more||!R.ok?'Next':'Finish')}
else say('','')}
function wrong(m){const q=ndx(R.ply),x=(q[4]||[]).find(a=>a[0]===m.san);sel=null;
if((q[3]||[]).includes(m.san)){R.head=m.san+' is fine too';R.msg=`This line plays something else. Find it.`;draw();return}
if(mode==='drill'){R.ok=false;R.dead=true;tok++;R.ply=R.ply;draw();return}
bad=m.to;R.miss++;if(R.ph!=='guide')R.ok=false;
R.head=m.san;R.msg=(x?`${x[2]?plural(x[2],'player').replace(/^(\d+) players?/,'$1% of players do this. '):''}${x[1]} ${esc(x[3])}`:R.ph==='guide'?'This line follows the arrow.':'Not the move here.')+(R.ph!=='guide'&&R.miss>1?' Follow the arrow.':R.ph!=='guide'?' Try again.':'');
draw()}
function ltap(s){if(R.fin||R.dead||!mine())return;const p=parse(R.f[R.ply])[s],own=p&&(p<'a')===(R.ply%2===0);
if(sel&&sel!==s){const v=R.v[R.ply];if(v[0]===sel&&v[1]===s){adv();return}const m=new Chess(R.f[R.ply]).move({from:sel,to:s,promotion:'q'});if(m){wrong(m);return}}
bad=null;sel=own&&sel!==s?s:null;board()}
const nextNew=c=>c.l.find(l=>!sr[l.id]);
function learn(l){mode='learn';SES=null;C=l.c;lastC=C.n;save();show('play');const k=skip(l);begin(l,'guide',k);if(R.ply){R.head='You know the start';R.msg=`This line goes its own way at ${num(k)}${k%2?'':' '}${esc(ndx(k)[0])}. Follow the arrow.`;draw()}}
function session(kind,list,key,all){if(!list.length)return;mode=kind;SES={kind,list,i:0,ok:0,score:0,key,all,t0:now(),end:now()+60000};show('play');if(kind==='time')tick();runS()}
function runS(){const l=SES.list[SES.i],r=l.rt;begin(l,'recall',mode==='practice'&&!SES.i?0:r)}
function nextS(){if(SES.kind==='practice'){if(!R.ok)SES.list.push(R.l);if(++SES.i>=SES.list.length){const k=SES;SES=null;show(k.all?'home':'course');return}}
else{SES.i++;if(SES.i>=SES.list.length){SES.list=SES.list.concat(shuf(SES.list))}}runS()}
function tick(){if(!SES||SES.kind!=='time'||mode!=='time'||scr!=='play')return;const left=SES.end-now();$('bar').firstElementChild.style.width=cl(left/600,0,100)+'%';
if(left<=0){tok++;R.fin=R.dead=false;SES.over=true;sel=bad=null;$('bar').firstElementChild.style.width='0';say('Time',`You played ${plural(SES.score,'line')}. Your best is ${best['t|'+SES.key]||0}.`);btn('Done','Go again');return}setTimeout(tick,100)}

/* ---- opening puzzles from real games ---- */
const opl=c=>OP[c.n]||[];let OX=false;const ALL=[...new Map(D.flatMap(c=>opl(c).map(p=>[p[0],[...p,c]]))).values()];
const oxl=()=>{const a=ALL.filter(p=>learned(p[4]).length);return a.length?a:ALL};
function nextO(){const L=OX?oxl():opl(C),un=L.filter(p=>op.s[p[0]]==null),pool=un.length?un:L,near=pool.slice().sort((a,b)=>Math.abs(a[3]-op.r)-Math.abs(b[3]-op.r)),p=near[Math.random()*Math.min(3,near.length)|0];
const g=new Chess(p[1]),u=p[2].split(' ');tok++;sel=bad=null;flip=false;O={p,g,w:g.turn()==='b',sol:u,k:0,ph:'wait',miss:0,ok:true,last:null,msg:''};mode='op';draw();later(()=>{opm(u[0]);O.k=1;O.ph='play';draw()},600)}
const opm=u=>{const m=O.g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'});O.last=[m.from,m.to];O.san=m.san;return m};
function ops(){const L=OX?oxl():opl(C);$('nm').textContent=OX?O.p[4].n:C.n;$('bl').textContent=`Your puzzle rating: ${Math.round(op.r)}. ${L.filter(p=>op.s[p[0]]!=null).length} of ${L.length} done.`;
if(O.ph==='done'){say(O.ok?'Right':'Solved',`${O.ok?'Found on the first try.':'It took more than one try.'} ${O.d>0?'+':''}${O.d} rating. This one is rated ${O.p[3]}.`);btn(OX?'All sets':'All modes','Next puzzle');$('src').hidden=false;$('src').href='https://lichess.org/training/'+O.p[0];return}
btn(O.ph==='play'?'Show me':'','');say(O.ph==='wait'?'Watch':O.msg?O.head:O.k>1?'And now?':`${O.w?'White':'Black'} to move`,O.ph==='wait'?'Your opponent is about to slip.':O.msg||(O.k>1?'':`They just played ${esc(O.san)}. Punish it.`))}
function otap(s){if(O.ph!=='play')return;const q=O.g.get(s);if(sel&&sel!==s){const m=O.g.move({from:sel,to:s,promotion:(O.sol[O.k]||'')[4]||'q'});if(m){const u=O.sol[O.k],ok=u.slice(0,4)===m.from+m.to||O.g.in_checkmate();sel=null;
if(!ok){O.g.undo();bad=m.to;O.miss++;O.ok=false;O.head=m.san;O.msg=O.miss>1?'Follow the arrow.':'There is something better. Try again.';draw();return}
bad=null;O.last=[m.from,m.to];O.miss=0;O.msg='';O.k++;if(O.k>=O.sol.length||O.g.in_checkmate()){O.ph='done';if(op.s[O.p[0]]==null||!O.ok){const e=1/(1+Math.pow(10,(O.p[3]-op.r)/400));O.d=Math.round((op.n<20?48:28)*((O.ok?1:0)-e))}else O.d=0;op.r=cl(op.r+O.d,400,2600);op.n++;op.s[O.p[0]]=O.ok?1:0;mark1();save();draw();return}
O.ph='wait2';board();later(()=>{opm(O.sol[O.k]);O.k++;O.ph='play';draw()},500);return}}
bad=null;sel=q&&(q.color==='w')===(O.g.turn()==='w')&&sel!==s?s:null;board()}

/* ---- play it out against real moves, then the engine ---- */
let E=null,EQ=[],EC=null;
function engine(){if(E)return E;E=new Promise((ok,no)=>{let w;try{w=new Worker('engine/stockfish-19-lite-single.js')}catch(e){no(e);return}
w.onerror=e=>no(e);w.onmessage=e=>{const s=String(e.data);if(s==='uciok'){w.postMessage('isready')}else if(s==='readyok'){ok(w)}else if(EC)EC.on(s)};w.postMessage('uci')});E.catch(()=>{E=null});return E}
function ask1E(f,depth,pv){return new Promise((ok,no)=>{EQ.push({f,depth,pv,ok,no});pump()})}
function pump(){if(EC||!EQ.length)return;const q=EC=EQ.shift(),r=[];q.on=s=>{let m;if((m=s.match(/^info .*?multipv (\d+) .*?score (cp|mate) (-?\d+).*? pv (\S+)/))){r[m[1]-1]={cp:m[2]==='cp'?+m[3]:(m[3]>0?10000-m[3]*10:-10000-m[3]*10),u:m[4]}}
else if(s.startsWith('bestmove')){EC=null;q.ok(r.filter(Boolean));pump()}};
engine().then(w=>{w.postMessage('setoption name MultiPV value '+(q.pv||1));w.postMessage('position fen '+q.f);w.postMessage('go depth '+q.depth)},e=>{EC=null;q.no(e);pump()})}
const book=()=>BK?Promise.resolve(BK):get('data/book.json').then(b=>BK=b);
const key=g=>{const f=g.fen().split(' ');return f[0]+(f[1]==='w'?'w':'b')};
const AR=c=>ar[c.n]||{r:950,n:0,w:0};
function play(){const r=shuf(C.rt)[0];mode='arena';flip=false;sel=bad=null;tok++;A={g:new Chess(),w:C.c==='W',h:[],f:[],ev:[],over:null,view:null,id:tok,st:'',lv:AR(C).r,c:C,slip:null};A.f=[A.g.fen()];
for(const s of r.split(' '))am(A.g.move(s));A.b0=A.h.length;draw();book().catch(()=>{}).then(()=>turn());engine().catch(()=>{})}
function am(m){A.h.push([m.from,m.to,m.san]);A.f.push(A.g.fen())}
const myT=()=>(A.g.turn()==='w')===A.w;
function turn(){const a=A;if(a.over)return;if(a.g.game_over()){end();return}
if(myT()){if(a.h.length>=a.b0+40){end();return}const i=a.h.length,f=a.g.fen();ask1E(f,11,1).then(r=>{if(r[0])a.ev[i]=r[0]},()=>{});draw();return}
a.st='think';draw();const t0=now(),go=u=>{if(A!==a||mode!=='arena')return;setTimeout(()=>{if(A!==a||a.over)return;const m=typeof u==='string'&&/^[a-h][1-8][a-h][1-8]/.test(u)?a.g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'}):a.g.move(u);if(!m){end('err');return}am(m);a.st='';turn()},Math.max(0,500-(now()-t0)))};
const b=BK&&BK[key(a.g)];if(b){const ms=b.split(' ').map(x=>x.split(':')),t=ms.reduce((s,x)=>s+ +x[1],0);let q=Math.random()*t;for(const x of ms){q-=x[1];if(q<=0){go(x[0]);return}}}
const lv=a.lv,dp=lv<1100?4:lv<1400?6:lv<1700?8:10,tmp=cl((1750-lv)/6,6,150);
ask1E(a.g.fen(),dp,5).then(r=>{if(!r.length){end('err');return}const w=r.map(x=>Math.exp((x.cp-r[0].cp)/tmp)),s=w.reduce((x,y)=>x+y,0);let q=Math.random()*s,i=0;for(;i<r.length-1;i++){q-=w[i];if(q<=0)break}go(r[i].u)},()=>end('err'))}
async function end(why){const a=A;if(a.over)return;a.over='wait';a.st='';if(mode==='arena')draw();if(why==='err'){a.over='err';draw();return}
let cp;if(a.g.in_checkmate())cp=myT()?-10000:10000;else if(a.g.in_draw()||a.g.in_stalemate()||a.g.in_threefold_repetition())cp=0;else if(why==='quit')cp=-10000;else{try{const r=await ask1E(a.g.fen(),14,1);cp=(r[0]?r[0].cp:0)*(myT()?1:-1)}catch(e){a.over='err';draw();return}}
a.cp=cp;const x=cp>=100?1:cp>-100?.5:0,z=AR(a.c),n={r:z.r,n:z.n+1,w:z.w+(x===1?1:0)};a.d=Math.round((z.n<10?60:36)*(x-.5))||(x===.5?0:0);n.r=cl(z.r+a.d,400,2400);ar[a.c.n]=n;mark1();save();
let bs=null;for(let i=a.b0;i<a.h.length;i++)if((i%2===0)===a.w&&a.ev[i]&&a.ev[i+2]){const ls=cl(a.ev[i].cp,-900,900)-cl(a.ev[i+2].cp,-900,900);if(ls>70&&(!bs||ls>bs.ls))bs={ls,i,b:[a.ev[i].u.slice(0,2),a.ev[i].u.slice(2,4)],u:a.ev[i].u}}
if(bs){const g=new Chess(a.f[bs.i]),m=g.move({from:bs.b[0],to:bs.b[1],promotion:bs.u[4]||'q'});bs.s=m?m.san:'';if(!m||m.san===a.h[bs.i][2])bs=null}
a.slip=bs;a.x=x;a.over='done';if(A===a&&mode==='arena')draw()}
function arena(){const a=A,z=AR(a.c);$('nm').textContent=a.c.n;$('bl').textContent=`Level ${z.r}. You play ${a.w?'White':'Black'}.`;const ml=a.h.slice(-6),o=a.h.length-ml.length,tr=ml.map((m,i)=>((i+o)%2===0||i===0?num(i+o)+((i+o)%2?'':' '):'')+esc(m[2])).join(' ');
if(a.over==='err'){say('The engine could not start','It needs to download once. Go online and try again.');btn('All modes','Try again');return}
if(a.over==='wait'){say('Checking the position','');btn('','');return}
if(a.over==='done'){if(a.view!=null){say(`Move ${num(a.slip.i)}`,`You played ${esc(a.h[a.slip.i][2])}. ${esc(a.slip.s)} was better.`);btn('Back','Play again');return}
const mate=a.g.in_checkmate();say(a.x===1?'You came out ahead':a.x===.5?'Even game':'They came out ahead',`${mate?'Checkmate. ':Math.abs(a.cp)<9000?`The engine says ${(a.cp/100>0?'+':'')+(a.cp/100).toFixed(1)} for you. `:''}${a.d?(a.d>0?'+':'')+a.d+' level. ':''}${a.slip?`Your biggest slip was ${num(a.slip.i)} ${esc(a.h[a.slip.i][2])}.`:'No big slips.'}`);btn(a.slip?'Show the slip':'All modes','Play again');return}
say(a.st?'Their move':'Your move',tr+(a.h.length===a.b0?'<br>Play 20 good moves. Then the engine judges the position.':''));btn('Give up','');$('pv').disabled=!!a.st}
function atap(s){if(A.over||!myT()||A.st)return;const q=A.g.get(s);if(sel&&sel!==s){const m=A.g.move({from:sel,to:s,promotion:'q'});if(m){sel=null;am(m);turn();return}}
sel=q&&(q.color==='w')===A.w&&sel!==s?s:null;board()}

/* ---- name the opening ---- */
const QZ=D.quiz||[];let qz=null;
function askQ(){const o=qz[Math.random()*qz.length|0];if(Q&&o[0]===Q.n)return askQ();const g=new Chess();o[1].split(' ').forEach(s=>g.move(s));const h=g.history({verbose:true}),l=h[h.length-1],f0=o[1].split(' ')[0],same=shuf(qz.filter(x=>x!==o&&x[1].split(' ')[0]===f0)),oth=shuf(qz.filter(x=>x[1].split(' ')[0]!==f0)),a=[o[0]];
for(const x of same.concat(oth))if(a.length<4&&!a.includes(x[0]))a.push(x[0]);Q={n:o[0],w:true,f:g.fen(),last:[l.from,l.to],san:h.map((v,i)=>(i%2?'':(i/2+1)+'.')+v.san).join(' '),a:shuf(a),pick:null}}
function quiz(){$('nm').textContent='Name the opening';$('bl').textContent=asked?`Score: ${score} of ${asked}`:'Which opening is this?';say(Q.pick?(Q.pick===Q.n?'Correct: ':'It was the ')+Q.n:Q.san,Q.pick?Q.san:'');
$('an').innerHTML=Q.a.map(n=>`<button data-a="${esc(n)}" ${Q.pick?'disabled':''} aria-pressed="${!!Q.pick&&n===Q.n}">${esc(n)}</button>`).join('');btn('',Q.pick?'Next question':'')}

/* ---- explore ---- */
const trk=()=>T[G.history().length]=G.fen().split(' ').slice(0,2).join(' ');
function free(){const h=G.history();btn('Undo','Ask the engine',true);$('pv').disabled=!h.length;let nm='';if(B)for(let i=h.length;i>0&&!nm;i--){const r=T[i]&&B.k.get(T[i]);if(r)nm=r[1]}
$('nm').textContent=nm||(h.length?'No named opening yet':'Explore');$('bl').textContent='Move either side.';
say(G.ev&&G.evf===G.fen()?G.ev:'',h.map((s,i)=>(i%2?'':(i/2+1)+'.')+esc(s)).join(' ')+(G.in_checkmate()?' Checkmate.':''));
const b=BK&&BK[key(G)];$('exh').textContent=b?'What people play here':'';
if(!b){$('ch').innerHTML=BK?`<p>${h.length?'Too few games from here. Undo, or keep playing.':''}</p>`:'<p>Loading games...</p>';return}
const ms=b.split(' ').map(x=>x.split(':')),t=ms.reduce((s,x)=>s+ +x[1],0);
$('ch').innerHTML=ms.slice(0,8).map(([s,n,w,d])=>{const g=new Chess(G.fen());g.move(s);const r=B&&B.k.get(g.fen().split(' ').slice(0,2).join(' '));return `<button data-c="${esc(s)}"><b>${esc(s)}</b><span>${Math.round(n/t*100)||'<1'}%</span><i class="wb" role="img" aria-label="White wins ${w}%, draw ${d}%, Black wins ${100-w-d}%"><i style="width:${w}%"></i><i style="width:${d}%"></i></i><small>${r?esc(r[1]):''}</small></button>`}).join('')+`<p class="k">Share of games, then White wins, draws, Black wins. ${t>=1000?Math.round(t/1000)+',000':t} games, players rated 900 to 2100.</p>`}
function ftap(s){const p=G.get(s);if(sel&&sel!==s){const m=G.move({from:sel,to:s,promotion:'q'});if(m){trk();sel=null;draw();return}}sel=p&&(p.color==='w')===(G.turn()==='w')&&sel!==s?s:null;board()}

/* ---- screens ---- */
let scr='home';
const hm=(g,n,d,c)=>`<button data-g="${g}"${c?' class="'+c+'"':''}><b>${n}</b><span>${d}</span></button>`;
function home(){const d=allDue().length,pd=due().length,all=D.reduce((n,c)=>n+c.l.length,0),k=D.reduce((n,c)=>n+learned(c).length,0),n=nextNew(C);
$('mn').innerHTML=(d?hm('rev','Review',plural(d,'line')+' due today','hot'):'')+(n?hm('go','Continue',C.n+', line '+(n.i+1)):'')+hm('list','Openings',`${k} of ${all.toLocaleString('en-US')} lines learned`)+hm('sets','Puzzles',(Z.filter(z=>mt[z.id]&&mt[z.id].ok).length+Object.keys(op.s).length)+' of '+(Z.length+ALL.length).toLocaleString('en-US')+' done'+(pd?', '+pd+' to review':''))+hm('name','Name the opening','Guess it from the board')+hm('free','Explore','See what people really play')+hm('stats','Progress',streak()?plural(streak(),'day')+' in a row':'Lines, streaks and ratings')}
function streak(){let n=0,t=now();const k=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};if(!days[k(t)])t-=DAY;while(days[k(t)]){n++;t-=DAY}return n}
function list(){const q=$('fq').value.trim().toLowerCase(),g={};D.filter(c=>!q||(c.n+' '+c.b+' '+c.g).toLowerCase().includes(q)).forEach(c=>(g[c.g]=g[c.g]||[]).push(c));
$('ls').innerHTML=Object.entries(g).map(([n,a])=>`<section><h3>${n}</h3><div>${a.map(c=>{const k=learned(c).length,u=dueL(c).length;return `<button data-o="${c.i}" class="${k===c.l.length?'dn':''}"><b>${esc(c.n)}</b><span>${u?`<em>${u} due</em> `:''}${k}/${c.l.length}</span></button>`}).join('')}</div></section>`).join('')||'<p>No opening by that name.</p>'}
function course(){const c=C,L=learned(c),n=nextNew(c),d=dueL(c).length,o=opl(c),z=AR(c),few=L.length<3,cv=cover(c,L);$('cn').textContent=c.n;$('cb').textContent=c.b;
$('cp').innerHTML=`<h3>Your plan</h3><p>${esc(c.p)}</p><h3>Watch out</h3><p>${esc(c.w)}</p>`;
$('cg').innerHTML=`<i><i style="width:${L.length/c.l.length*100}%"></i></i><p>${L.length} of ${c.l.length} lines learned.${c.cov<20?'':L.length?` They cover ${cv<1?'under 1':cv}% of what opponents play.`:` All of them cover ${c.cov}% of what opponents play.`}</p>`;
$('md').innerHTML=[['learn','Learn',n?'Line '+(n.i+1)+', with notes':'All lines learned',!n],['practice','Practice',d?d+' due now':L.length?'Nothing due. Run them anyway':'Learn a line first',!L.length],['drill','Drill',few?'Learn 3 lines first':'One miss ends it. Best '+(best['d|'+c.n]||0),few],['time','Time trial',few?'Learn 3 lines first':'60 seconds. Best '+(best['t|'+c.n]||0),few],['op','Puzzles',o.length?`${o.filter(p=>op.s[p[0]]!=null).length} of ${o.length} done`:'None for this one',!o.length],['arena','Play it out',`Level ${z.r}${z.n?', '+plural(z.n,'game'):''}`]].map(([k,n,s,x])=>`<button data-m="${k}"${x?' disabled':''}><b>${n}</b><span>${s}</span></button>`).join('');
$('cl').innerHTML=c.l.map(l=>{const s=sr[l.id];return `<button data-l="${l.i}"><b>${esc(l.n)}<small>${l.s?'1 in '+l.s.toLocaleString('en-US')+' games':c.g.startsWith('Your')&&l.o?'Your own line':'Rare'}</small></b><span class="${s?'y':''}">${s?(s.d<=now()?'due':'learned'):'new'}</span></button>`}).join('')}
function stats(){const L=D.flatMap(learned),sol=L.filter(l=>sr[l.id].s>=21).length,pr=Object.values(mt).filter(x=>x.ok).length,g=Object.values(ar).reduce((n,x)=>n+x.n,0),bd=Math.max(0,...Object.entries(best).filter(x=>x[0][0]==='d').map(x=>x[1])),bt=Math.max(0,...Object.entries(best).filter(x=>x[0][0]==='t').map(x=>x[1]));
const wk=[...Array(7)].map((_,i)=>L.filter(l=>{const d=Math.floor((sr[l.id].d-now())/DAY)+1;return i?d===i+0+0&&d>0&&i===d:d<=0}).length);
$('sb').innerHTML=[['Days in a row',streak()],['Lines learned',L.length],['Lines that have stuck for 3 weeks',sol],['Puzzles solved',pr+op.n],['Opening puzzle rating',Math.round(op.r)],['Best drill streak',bd],['Best time trial',bt],['Games played out',g]].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join('')+(L.length?`<h3>Reviews coming up</h3>`+wk.map((n,i)=>`<div><span>${i?i===1?'Tomorrow':'In '+i+' days':'Today'}</span><b>${n}</b></div>`).join(''):'')+(Object.keys(ar).length?'<h3>Levels</h3>'+Object.entries(ar).sort((a,b)=>b[1].r-a[1].r).map(([n,x])=>`<div><span>${esc(n)}</span><b>${x.r}</b></div>`).join(''):'')}
function sets(){const d=due().length;$('st').innerHTML=(d?[['rev','Review','Puzzles you missed',d+' due']]:[]).concat([['opx','Opening mistakes','Your opponent slips. Punish it.',ALL.filter(p=>op.s[p[0]]!=null).length+'/'+ALL.length.toLocaleString('en-US')]]).concat(SETS.map(([k,n,q])=>{const a=Z.filter(z=>z.s===k);return [k,n,q,a.filter(z=>mt[z.id]&&mt[z.id].ok).length+'/'+a.length]})).map(([k,n,q,c])=>`<button data-k="${k}"><b>${n}<small>${q}</small></b><span>${c}</span></button>`).join('')}
function show(s){if(scr==='play'&&s!=='play'){tok++;if(A)A.id=0}scr=s;for(const x of['home','list','sets','course','stats','play'])$('s-'+x).hidden=x!==s;$('bk').hidden=s==='home';
$('bk').textContent=s==='course'?'< Openings':s==='play'?(mode==='mate'||mode==='op'&&OX?'< Puzzles':SES&&SES.all||mode==='name'||mode==='free'?'< Menu':'< '+(C.n.length>24?'Back':C.n)):'< Menu';
({home,list,sets,course,stats})[s]&&({home,list,sets,course,stats})[s]();scrollTo(0,0)}
$('bk').onclick=()=>{if(scr==='play'){const all=SES&&SES.all;SES=null;if(mode==='arena'){const a=A;A=Object.assign({},a,{over:a.over||'left'});a.over=a.over||'left'}show(mode==='mate'||mode==='op'&&OX?'sets':all||mode==='name'||mode==='free'?'home':'course')}else show(scr==='course'?'list':'home')};
$('mn').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=b.dataset.g;
if(g==='go')learn(nextNew(C));else if(g==='rev')session('practice',allDue().slice(0,40),'all',true);else if(g==='name'){mode='name';show('play');if(qz){askQ();draw()}else get('data/quiz.json').then(q=>{qz=q;if(mode==='name'){askQ();draw()}}).catch(()=>{$('nm').textContent='Could not load. Go online once and try again.'})}
else if(g==='free'){mode='free';flip=false;sel=bad=null;tok++;G=new Chess();T=[null];show('play');draw();book().then(()=>mode==='free'&&draw()).catch(()=>{});if(!B)get('openings.json').then(r=>{B={r,k:new Map(r.map(x=>[x[0],x]))};if(mode==='free')draw()}).catch(()=>{})}
else show(g)};
$('fq').oninput=list;
$('ls').onclick=e=>{const b=e.target.closest('button');if(b){C=D[b.dataset.o];show('course')}};
$('cl').onclick=e=>{const b=e.target.closest('button');if(b)learn(C.l[b.dataset.l])};
$('md').onclick=e=>{const b=e.target.closest('button');if(!b)return;const m=b.dataset.m,L=learned(C);lastC=C.n;save();SES=null;
if(m==='learn')learn(nextNew(C));else if(m==='practice'){const d=dueL(C);session('practice',d.length?d:shuf(L).slice(0,10),C.n)}else if(m==='drill'||m==='time')session(m,shuf(L),C.n);
else if(m==='op'){OX=false;mode='op';show('play');nextO()}else{mode='arena';show('play');play()}};
$('st').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;if(k==='opx'){SES=null;OX=true;mode='op';show('play');nextO();return}if(k!==cs){M=null;cs=k}SES=null;
if(k!=='rev'&&Z.every(z=>z.s!==k||(mt[z.id]&&mt[z.id].ok))){for(const z of Z)if(z.s===k)mt[z.id]=Object.assign({},mt[z.id],{ok:false,again:1});M=null}
tok++;sel=bad=null;flip=false;if(!M||M.ph==='done'||M.end||(cs==='rev'?!M.list:M.p.s!==cs)){const l=cs==='rev'?due():null;M=null;pop(l)}else if(M.ph==='wrong'||M.ph==='wait')setTo(M.step);mode='mate';show('play');draw()};
function tap(s){if(mode==='mate')mtap(s);else if(mode==='op')otap(s);else if(mode==='arena')atap(s);else if(mode==='free')ftap(s);else if(mode!=='name'&&!(SES&&SES.over))ltap(s)}
$('bd').onclick=e=>{const b=e.target.closest('[data-s]');if(b)tap(b.dataset.s)};
let dn=null;$('bd').onpointerdown=e=>{const b=e.target.closest('[data-s]');dn=e.pointerType==='mouse'&&b?b.dataset.s:null;if(dn)e.preventDefault()};
$('bd').onpointerup=e=>{const b=e.target.closest('[data-s]');if(dn&&b&&b.dataset.s!==dn&&sel!==dn){sel=null;tap(dn);if(sel===dn)tap(b.dataset.s)}dn=null};
$('an').onclick=e=>{const b=e.target.closest('button');if(!b||Q.pick)return;Q.pick=b.dataset.a;asked++;if(Q.pick===Q.n)score++;draw()};
$('ch').onclick=e=>{const b=e.target.closest('button');if(b&&G.move(b.dataset.c)){trk();sel=null;draw()}};
$('fl').onclick=()=>{flip=!flip;board()};
function again(){const k=SES;session(k.kind,shuf(learned(C)),k.key)}
$('pv').onclick=()=>{sel=bad=null;if(mode==='free'){G.undo();draw()}
else if(mode==='op'){if(O.ph==='done')show(OX?'sets':'course');else{O.ok=false;O.miss=2;O.head='Here it is';O.msg='Follow the arrow.';draw()}}
else if(mode==='arena'){if(!A.over)end('quit');else if(A.view!=null){A.view=null;draw()}else if(A.over==='done'&&A.slip){A.view=A.slip.i;draw()}else show('course')}
else if(R.dead||(SES&&SES.over)){SES=null;show('course')}
else if(R.fin){if(mode==='learn'&&R.ok&&R.ph==='recall')show('course');else begin(R.l,'guide',0)}
else if(mode==='learn'&&R.ph==='guide'){tok++;R.msg='';if(R.ply)R.ply--;if(R.ply&&!mine())R.ply--;draw();if(!mine())auto()}
else if(mine()){R.ok=false;R.miss=2;R.head='Here it is';R.msg='Follow the arrow.';draw()}};
$('nx').onclick=()=>{sel=bad=null;if(mode==='mate')mnext();else if(mode==='name'){askQ();draw()}else if(mode==='op')nextO();else if(mode==='arena')play();
else if(mode==='free'){const g=G,f=g.fen();if(g.game_over())return;$('nx').textContent='Thinking...';$('nx').disabled=true;ask1E(f,16,1).then(r=>{const c=r[0],s=c&&new Chess(f).move({from:c.u.slice(0,2),to:c.u.slice(2,4),promotion:c.u[4]||'q'});if(s){const v=c.cp*(g.turn()==='w'?1:-1);G.ev=`Best: ${s.san}. ${Math.abs(v)>=9000?'Forced mate.':(v>0?'+':'')+(v/100).toFixed(1)+(Math.abs(v)<40?', even':v>0?', White is better':', Black is better')}`;G.evf=f}if(mode==='free')draw()},()=>{say('The engine needs to download once. Go online and try again.','');btn('Undo','Ask the engine',true)})}
else if(R.dead||(SES&&SES.over))again();
else if(R.fin){if(mode==='practice'){nextS();return}if(R.ph==='guide'){begin(R.l,'recall',skip(R.l))}else if(R.ok){const n=nextNew(R.c);n?learn(n):show('course')}else begin(R.l,'recall',skip(R.l))}
else if(mine())adv()};
addEventListener('keydown',e=>{if(scr!=='play'||e.target.tagName==='INPUT')return;if(e.key==='ArrowRight'&&!$('nx').hidden&&!$('nx').disabled)$('nx').click();if(e.key==='ArrowLeft'&&mode==='learn'&&R.ph==='guide'&&!$('pv').disabled)$('pv').click()});
for(const k in mt)if(mt[k].ok&&!mt[k].first&&mt[k].lv==null){mt[k].lv=0;mt[k].due=now()}
save();show('home');
})();
