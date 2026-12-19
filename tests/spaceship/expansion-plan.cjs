/* Runs the shipped ship module with minimal host stubs; no render/hardware claims. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const context=vm.createContext({console,URLSearchParams,location:{search:'?verify'},localStorage:{getItem:()=>null,setItem(){}}});
vm.runInContext(`
var stage=-1,buildings=[],props=[],collected=[],portals=[],area=2000,time=0,pausedRender=false,particles=[],rings=[],beams=[],floating=[];
var p={x:0,y:60,dx:0,dy:-1,jumpHeight:0},cam={x:0,y:60},save={unlocked:8};
var hubSites=[{id:'east',action:'roster'},{id:'west',action:'training'},{id:'south',action:'medical'},{id:'north',action:'briefing'},{id:'observatory',action:'observation'}],stationPlan={spawn:{x:0,y:60}};
var WC={movement:{isTraining:()=>false,clearHeld(){},clearPathAt:(x,y,h,r)=>!collide(x,y,r),jumpPress(){},jumpRelease(){}},input:{clear(){}},contextInteraction:()=>({kind:'none',available:false})};
function stationLayout(){}function stationMesh(){}function districtAt(){}function wcDrawHubConsoles(){}function gateMesh(){}function propMesh(){}function interact(){}function update(){}function attack(){}function dash(){}
function box(){}function limb(){}function ellipsoid(){}function disc(){}function hoop(){}function tint(c){return c;}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}function say(){}
function collide(x,y,r=15){if(Math.abs(x)>area-r||Math.abs(y)>area-r)return true;return buildings.some(b=>x>b.x-r&&x<b.x+b.w+r&&y>b.y-r&&y<b.y+b.d+r)}
function move(o,dx,dy){if(!collide(o.x+dx,o.y,17))o.x+=dx;if(!collide(o.x,o.y+dy,17))o.y+=dy}
`,context);
const artPath=process.env.WC_SHIP_ART_SOURCE||path.join(root,'features/world_art/ship-districts.js');
if(fs.existsSync(artPath))vm.runInContext(fs.readFileSync(artPath,'utf8'),context,{filename:artPath});
vm.runInContext(fs.readFileSync(path.join(root,'spaceship-hub.js'),'utf8'),context,{filename:'spaceship-hub.js'});
const expected={command:[1427800,2202700,8],operations:[1702800,2335000,9],engineering:[1828000,2576300,8]};
const blockers={conservatory:{deck:'command',x:-830,y:218,w:300,d:24},'stellar-lounge':{deck:'command',x:460,y:-32,w:300,d:24},'research-lab':{deck:'operations',x:750,y:68,w:300,d:24},'crew-ready-room':{deck:'operations',x:-840,y:-242,w:300,d:24},'cargo-foundry':{deck:'engineering',x:-860,y:288,w:300,d:24},'sensor-workshop':{deck:'engineering',x:580,y:268,w:300,d:24}};
function reach(ship,blocker=null){
 const start=ship.spawn,grid=20,r=20,targets=ship.rooms.map(room=>({id:room.id,x:room.waypoints.at(-1)[0],y:room.waypoints.at(-1)[1],radius:38}));
 const clear=(x,y)=>context.WC.spaceship.contains(x,y,r)&&!context.collide(x,y,r)&&(!blocker||!(x>blocker.x-r&&x<blocker.x+blocker.w+r&&y>blocker.y-r&&y<blocker.y+blocker.d+r));
 assert(clear(start.x,start.y),'Existing spawn remains clear');
 const nodes=[start],seen=new Set([start.x+','+start.y]),found=new Set();
 for(let n=0;n<nodes.length;n++){
  const at=nodes[n];for(const target of targets)if(Math.hypot(at.x-target.x,at.y-target.y)<target.radius)found.add(target.id);
  if(found.size===targets.length)break;
  for(const [dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
   const x=at.x+dx*grid,y=at.y+dy*grid,key=x+','+y;if(seen.has(key))continue;
   if([1,2,3,4].every(step=>clear(at.x+dx*grid*step/4,at.y+dy*grid*step/4))){seen.add(key);nodes.push({x,y});}
  }
  assert(nodes.length<30000,'Bounded walkable hull');
 }
 return {found,cells:seen.size};
}
const report=[];
for(const deck of Object.keys(expected)){
 const ship=context.WC.spaceship.setDeckForVerification(deck),geometry=context.WC.spaceship.cameraGeometry();
 assert.equal(ship.baselineFloorArea,expected[deck][0]);assert.equal(ship.floorArea,expected[deck][1]);assert.equal(ship.rooms.length,expected[deck][2]);
 assert(ship.floorCells<ship.rawFloorCells*.4,'Coalescing reduces grid geometry');
 const ceilings=geometry.solids.filter(s=>/^ceiling-\d+-\d+$/.test(s.id));
 assert.equal(ceilings.reduce((sum,c)=>sum+(c.xmax-c.xmin)*(c.zmax-c.zmin),0),ship.floorArea,'Merged ceiling exactly covers floor area');
 for(let i=0;i<ceilings.length;i++)for(let j=i+1;j<ceilings.length;j++)assert(!(ceilings[i].xmin<ceilings[j].xmax&&ceilings[i].xmax>ceilings[j].xmin&&ceilings[i].zmin<ceilings[j].zmax&&ceilings[i].zmax>ceilings[j].zmin),'Merged ceiling cells do not overlap');
 assert.equal(new Set(geometry.solids.map(s=>s.id)).size,geometry.solids.length,'Unique camera solid IDs');
 for(const view of context.WC.spaceship.visualCases().filter(v=>v.deck===deck&&v.tags?.includes('expansion')))assert(context.WC.spaceship.contains(view.x,view.y,17)&&!context.collide(view.x,view.y,17),'New rendered viewpoint is on clear ground: '+view.id);
 const normal=reach(ship);assert.equal(normal.found.size,ship.rooms.length,'All rooms grounded reachable: '+deck+' missing '+ship.rooms.filter(r=>!normal.found.has(r.id)).map(r=>r.id));
 const loops=[];for(const [id,blocker] of Object.entries(blockers).filter(([,b])=>b.deck===deck)){assert(reach(ship,blocker).found.has(id),id+' has alternate route after first approach blocked');loops.push(id);}
 report.push({deck,baselineArea:ship.baselineFloorArea,expandedArea:ship.floorArea,rooms:ship.rooms.length,rawCells:ship.rawFloorCells,mergedCells:ship.floorCells,reachableRooms:normal.found.size,alternateRoutes:loops,withDistrictArt:fs.existsSync(artPath)});
}
console.log(JSON.stringify(report,null,2));
console.log('PASS: 25 reachable rooms, six alternate routes, exact floor coverage and unique camera solids. No renderer or hardware acceptance implied.');
