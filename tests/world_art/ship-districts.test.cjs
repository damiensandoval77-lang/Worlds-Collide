'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const source=fs.readFileSync(path.join(root,'features/world_art/ship-districts.js'),'utf8');
const baseline=fs.readFileSync(path.join(root,'spaceship-hub.js'),'utf8'),original=fs.readFileSync(path.join(root,'build-parts/part-013.txt'),'utf8');
function extract(text,name){const start=text.indexOf('function '+name+'(');assert(start>=0,name);let i=text.indexOf('{',start),level=1;for(i++;level&&i<text.length;i++){if(text[i]==='{')level++;else if(text[i]==='}')level--;}assert.equal(level,0);return text.slice(start,i);}
const rooms=[['conservatory','command',-760,560,600,480],['stellar-lounge','command',790,330,560,480],['research-lab','operations',800,420,640,420],['crew-ready-room','operations',-680,-450,520,380],['cargo-foundry','engineering',-760,600,620,500],['sensor-workshop','engineering',800,520,640,440]].map(([id,deck,cx,cy,w,d])=>({id,deck,cx,cy,w,d}));
const points=[],context={WC:{},Math,Number,Object,Map,Array,Error,TAU:Math.PI*2,time:0,vertex:(p,n,c,g)=>points.push({p:[...p],c:JSON.stringify(c),g}),rgb:c=>c,tint:c=>c,norm:a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);},sub:(a,b)=>a.map((v,i)=>v-b[i]),add:(a,b)=>a.map((v,i)=>v+b[i]),mul:(a,k)=>a.map(v=>v*k),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],clipped:p=>p};
context.tri=(a,b,c,col,g)=>[a,b,c].forEach(p=>context.vertex(p,[],col,g));context.quad=(a,b,c,d,col,g)=>[a,b,c,a,c,d].forEach(p=>context.vertex(p,[],col,g));
vm.createContext(context);
vm.runInContext(['box','ellipsoid','limb','disc','hoop'].map(n=>extract(original,n)).join('\n')+'\n'+['outline','surface','border','bevelBox','strip','screen','crew'].map(n=>extract(baseline,n)).join('\n')+'\n'+source,context);
const art=context.WC.shipDistrictArt,meta=art.configure(rooms),helpers=Object.fromEntries(['box','ellipsoid','limb','disc','hoop','outline','surface','border','bevelBox','strip','screen','crew','tint'].map(n=>[n,context[n]]));
assert.equal(meta.rooms.length,6);assert.equal(new Set(meta.rooms.map(r=>r.floor)).size,6);assert.equal(art.controls().length,6);assert.equal(new Set(art.controls().map(c=>c.colliderId)).size,6);
const collides=(x,y,s,r=17)=>Math.hypot(Math.max(s.x-x,0,x-(s.x+s.w)),Math.max(s.y-y,0,y-(s.y+s.d)))<r;
for(const room of rooms)assert(!art.solids(room.deck).some(s=>collides(room.cx,room.cy,s)),room.id+' centre stays clear');
for(const a of art.controls()){
 const ss=art.solids(a.deck);assert(ss.some(s=>s.id===a.colliderId),'authoritative collider '+a.id);
 assert(Math.hypot(a.approach.x-a.x,a.approach.y-a.y)<=a.radius,'control within Use reach');
 assert(!ss.some(s=>collides(a.approach.x,a.approach.y,s)),a.id+' clear approach');
}
// Flat floor trim deliberately remains nonblocking below four world units.
// Every substantial rendered vertex above it must lie inside a shared solid.
const budgets={},shots={};
for(const active of [false,true])for(const time of [0,2,7])for(const deck of ['command','operations','engineering']){
 points.length=0;const activities={greenhouse:{progress:active?3:0,completed:active,activeControl:active?'nutrients':null},cargo:{completed:active,phase:active?'complete':'idle',cursor:active?.5:0},stellar:{variant:active?2:0}};
 art.draw(deck,helpers,{time,activities});const ss=art.solids(deck),bad=points.filter(({p})=>p.some(v=>!Number.isFinite(v))||p[1]>4&&!ss.some(s=>p[0]>=s.x-.001&&p[0]<=s.x+s.w+.001&&p[2]>=s.y-.001&&p[2]<=s.y+s.d+.001&&p[1]>=s.base-.001&&p[1]<=s.base+s.h+.001));
 assert.equal(bad.length,0,deck+' model outside authoritative solids: '+JSON.stringify(bad.slice(0,4)));
 const triangles=points.length/3;assert(Number.isInteger(triangles));assert(triangles<5000,'bounded new per-deck geometry: '+deck+' '+triangles);budgets[deck]=Math.max(budgets[deck]||0,triangles);
 if(time===2)shots[deck+'-'+active]=JSON.stringify(points);
}
assert.notEqual(shots['command-false'],shots['command-true'],'greenhouse/stellar actions alter visible geometry or light');assert.notEqual(shots['engineering-false'],shots['engineering-true'],'cargo completion moves visible machinery');
points.length=0;art.draw('command',helpers,{player:{x:10000,y:10000},time:1});assert.equal(points.length,0,'far rooms avoid unnecessary geometry');
const anchor=art.controls()[0];anchor.approach.x=10000;assert.notEqual(art.controls()[0].approach.x,10000,'returned controls cannot mutate source anchors');
const repeated=art.configure(rooms);assert.equal(repeated.featureCount,meta.featureCount,'reconfigure does not duplicate solids');
// The timing target is visible before completion, with the same inclusive range as the activity.
const cargoAnchor=art.controls().find(a=>a.id==='cargo-align'),boxCalls=[];
const captureHelpers={...helpers,box:(...args)=>{boxCalls.push(args);return helpers.box(...args);}};
function cargoDisplay(cursor,range={}){
 boxCalls.length=0;art.draw('engineering',captureHelpers,{time:0,activities:{cargo:{phase:'running',cursor,...range}}});
 const band=boxCalls.find(b=>b[2]===cargoAnchor.y-8.1&&b[1]===48.5);
 const marker=boxCalls.find(b=>b[2]===cargoAnchor.y-8.6&&b[3]===2.4);
 assert(band&&marker,'visible target band and foreground marker are emitted');
 assert.equal(band[6],'#58a66e');
 return {band,marker};
}
for(const [cursor,green]of [[.1,false],[.34,true],[.5,true],[.66,true],[.9,false]]){
 const {band,marker}=cargoDisplay(cursor);
 assert(Math.abs(band[0]-cargoAnchor.x)<1e-9);
 assert(Math.abs(band[3]-(.66-.34)*25)<1e-9,'default target band matches .34–.66');
 assert.equal(marker[6],green?'#b8e7a2':'#f6d79b','running marker matches target membership');
}
const custom=cargoDisplay(.3,{targetMin:.2,targetMax:.4});
assert(Math.abs(custom.band[0]-(cargoAnchor.x-5))<1e-9,'target band follows supplied range centre');
assert(Math.abs(custom.band[3]-5)<1e-9,'target band follows supplied range width');
assert.equal(custom.marker[6],'#b8e7a2');
// Laboratory capsules must expose their specimen, not enclose it in an opaque barrel.
const capsules=art.solids('operations').filter(s=>s.id==='district-research-lab-probe'||s.id==='district-research-lab-specimen');
const probe=capsules.find(s=>s.id==='district-research-lab-probe');
assert.equal(probe.x+probe.w/2,940);assert.equal(probe.y+probe.d/2,320);
const limbs=[],specimens=[];
art.draw('operations',{...helpers,limb:(...a)=>{limbs.push(a);return helpers.limb(...a);},ellipsoid:(...a)=>{specimens.push(a);return helpers.ellipsoid(...a);}},{time:0});
for(const capsule of capsules){
 const within=p=>p[0]>=capsule.x&&p[0]<=capsule.x+capsule.w&&p[2]>=capsule.y&&p[2]<=capsule.y+capsule.d;
 const longSupports=limbs.filter(a=>within(a[0])&&within(a[1])&&Math.abs(a[1][1]-a[0][1])>80);
 assert(longSupports.length>0,'capsule retains visible support frame');
 assert(longSupports.every(a=>Math.max(a[2],a[3])<=2),'long supports cannot become opaque enclosing barrels');
 assert(specimens.some(a=>within(a[0])&&a[0][1]>60&&a[0][1]<120&&a[1][0]>=8&&a[1][1]>=18),'visible central specimen remains');
}
console.log(JSON.stringify({status:'passed',rooms:6,features:meta.featureCount,controls:6,maximumAddedTrianglesByDeck:budgets,maximumAddedVertexBytesByDeck:Object.fromEntries(Object.entries(budgets).map(([k,n])=>[k,n*3*10*4])),notes:'Counts use production geometry helpers. These are incremental streamed-geometry counts, not device FPS or draw-call measurements.'},null,2));

require('./modular-scifi.test.cjs');

require('./modular-uv.test.cjs');
