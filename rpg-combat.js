/* Worlds Collide: original hero kits and local mastery progression. */
const WC = (() => {
  const kits = [
    {id:'faultline',name:'Faultline',title:'The Living Fault',role:'Vanguard · Earth',color:'#f3a567',summary:'Break the front line with heavy finishers, ground shocks and stone armor.',
      basic:{name:'Tectonic Chain',description:'Two heavy punches lead into a wide ground breaker. The third strike hits up to four foes and pushes them back.'},
      passive:{name:'Bedrock',description:'Take 10% less damage. The third basic strike staggers nearby enemies.'},
      traversal:{name:'Titan Leap',description:'Hold Jump to charge the biggest ground leap, then release to clear a gap and land with a heavy impact. Only Faultline can lift and throw heavy vehicles.'},
      skills:[{id:'seismic',name:'Seismic Wave',short:'Quake',description:'Deal 44 damage in a 145-unit radius, push enemies away and stagger them for 0.65 seconds.',cost:22,cooldown:6,icon:'slam'},{id:'stoneguard',name:'Stoneguard',short:'Armor',description:'Gain 60 barrier for 5 seconds. The armor bursts for 28 damage around you when activated.',cost:24,cooldown:11,icon:'shield'},{id:'faultstep',name:'Fault Rupture',short:'Rupture',description:'Drive a fracture forward from your current position. Hit up to three enemies within 140 units for 52 damage, push them back and stagger them for 0.8 seconds. This attack does not jump or move you.',cost:26,cooldown:8,icon:'slam'}],
      ultimate:{id:'worldbreaker',name:'Worldbreaker',description:'Three seismic pulses deal 55 damage each in a 235-unit radius. Gain 80 barrier for 5 seconds.',icon:'slam'},
      upgrades:[['Aftershock','Seismic Wave damage +15% per rank.','Tectonic Reach','Seismic Wave radius +15 units and cooldown −10% per rank.'],['Granite Skin','Stoneguard barrier +20 and duration +1 second per rank.','Deep Reserves','Stoneguard energy cost −3 and cooldown −10% per rank.'],['Rupture Force','Fault Rupture damage +15% per rank.','World Shaper','Ultimate damage +10% and charge gained +15% per rank.']]},
    {id:'daybreak',name:'Daybreak',title:'The Solar Vanguard',role:'Striker · Solar',color:'#f2d894',summary:'Fight at range in the air, pierce the opposition, and turn solar power into recovery.',
      basic:{name:'Radiant Chain',description:'Two quick strikes end in a piercing solar bolt. While flying, all three attacks become ranged bolts.'},
      passive:{name:'Solar Circuit',description:'Each basic attack that hits restores 2 energy. Flying trades energy for height and ranged attacks.'},
      traversal:{name:'Solar Flight',description:'Tap Jump to hop; hold to lift into sustained flight. Press again to land or use Sunstrike to dive into a fight. Flight drains 12 energy per second and turns more slowly near indoor walls.'},
      skills:[{id:'lance',name:'Solar Lance',short:'Lance',description:'Fire a 340-unit beam through up to four enemies, dealing 58 damage to each.',cost:24,cooldown:7,icon:'sun'},{id:'nova',name:'Radiant Nova',short:'Nova',description:'Release 42 damage in a 160-unit radius and restore 18 health.',cost:26,cooldown:10,icon:'star'},{id:'sunstrike',name:'Sunstrike',short:'Dive',description:'Rush up to 170 units toward an enemy and crash down for 50 damage. Gain 0.65 seconds of invulnerability.',cost:24,cooldown:8,icon:'arrow'}],
      ultimate:{id:'supernova',name:'Supernova',description:'Release a 115-damage solar explosion, then a burning field that deals 16 damage every half second for 2 seconds.',icon:'sun'},
      upgrades:[['Focused Light','Solar Lance damage +15% per rank.','Long Horizon','Solar Lance range +30 units and cooldown −10% per rank.'],['Renewal','Radiant Nova healing +8 and damage +15% per rank.','Solar Reserve','Radiant Nova energy cost −3 and cooldown −10% per rank.'],['Falling Star','Sunstrike damage +15% per rank.','Critical Mass','Ultimate damage +10% and charge gained +15% per rank.']]},
    {id:'stormwright',name:'Stormwright',title:'Architect of Thunder',role:'Controller · Lightning',color:'#83d8f4',summary:'Connect enemies with chain lightning and hold territory with persistent storm fields.',
      basic:{name:'Conductive Staff',description:'Three deliberate staff strikes with a short windup before contact. The third sends lightning to two additional enemies within 135 units of the first target.'},
      passive:{name:'Live Circuit',description:'The third basic strike chains for 18 damage to two extra foes. Conductor empowers this chain.'},
      traversal:{name:'Flash Step',description:'Choose a direction and dash for the longest straight-line burst in the roster. The burst stays on that line and stops at walls; normal running stays moderate.'},
      skills:[{id:'chain',name:'Chain Lightning',short:'Chain',description:'Strike one enemy for 48 damage, then chain to up to four nearby foes. Each link loses 10% damage.',cost:22,cooldown:6,icon:'bolt'},{id:'tempest',name:'Tempest Field',short:'Storm',description:'Create a stationary 130-unit storm for 4 seconds. It deals 13 damage every half second and briefly staggers foes.',cost:28,cooldown:12,icon:'star'},{id:'conductor',name:'Conductor',short:'Charge',description:'Shock nearby enemies for 36 damage. For 6 seconds, all your attacks and skills deal 20% more damage.',cost:24,cooldown:11,icon:'charge'}],
      ultimate:{id:'thunderhead',name:'Thunderhead',description:'Strike every visible enemy within 340 units for 90 damage, then create a 5-second storm field around your cast point.',icon:'bolt'},
      upgrades:[['Voltage','Chain Lightning damage +15% per rank.','Arc Length','Chain jump reach +20 units and cooldown −10% per rank.'],['Storm Keeper','Tempest Field duration +1 second per rank.','Cloud Reserve','Tempest Field energy cost −3 and cooldown −10% per rank.'],['Overcharge','Conductor activation damage +15% and duration +1 second per rank.','Storm Sovereign','Ultimate damage +10% and charge gained +15% per rank.']]},
    {id:'nightglass',name:'Nightglass',title:'The Silent Tactician',role:'Assassin · Tech',color:'#b5a2eb',summary:'Control an opening with darts and smoke, then cash it in with an empowered ambush.',
      basic:{name:'Midnight Sequence',description:'Two quick close strikes end in a precise finisher. Basic attacks deal 35% more damage to stunned foes.'},
      passive:{name:'Opening Found',description:'After a grapple dash or Smoke Veil, your next basic attack within 3 seconds deals 60% more damage.'},
      traversal:{name:'Grapple Dash',description:'A short, responsive dodge follows the direction you press and prepares an empowered basic attack. Nightglass starts, stops and reverses faster than the rest of the team.'},
      skills:[{id:'darts',name:'Pulse Darts',short:'Darts',description:'Throw darts at up to three enemies within 260 units. Deal 32 damage and stun them for 1.4 seconds.',cost:18,cooldown:6,icon:'arrow'},{id:'smoke',name:'Smoke Veil',short:'Veil',description:'Stun nearby enemies for 0.8 seconds. For 4 seconds take 50% less damage; empower your next basic attack.',cost:22,cooldown:12,icon:'smoke'},{id:'ambush',name:'Shadow Ambush',short:'Ambush',description:'Close up to 190 units toward a target. Strike for 64 damage, or 96 if the target is already stunned.',cost:26,cooldown:9,icon:'sword'}],
      ultimate:{id:'blackout',name:'Blackout Protocol',description:'Strike up to six visible enemies within 300 units for 110 damage and stun them for 2 seconds. Gain Smoke Veil for 4 seconds.',icon:'eye'},
      upgrades:[['Needlepoint','Pulse Darts damage +15% per rank.','Signal Lock','Pulse Darts stun +0.25 seconds and cooldown −10% per rank.'],['Long Shadow','Smoke Veil duration +1 second per rank.','Quiet Reserve','Smoke Veil energy cost −3 and cooldown −10% per rank.'],['Perfect Entry','Shadow Ambush damage +15% per rank.','Lights Out','Ultimate damage +10% and charge gained +15% per rank.']]},
    {id:'silkshift',name:'Silkshift',title:'The Fracture Acrobat',role:'Skirmisher · Filament',color:'#f38daa',summary:'Pull light enemies into a combo, bind them in place and take marked ledges through the air.',
      basic:{name:'Silken Rhythm',description:'Two fast strikes end in a binding finisher. The third roots ordinary foes for 1 second. Filament Bind pulls light foes into this combo.'},
      passive:{name:'Caught in the Weave',description:'Basic attacks deal 30% more damage to rooted or stunned foes.'},
      traversal:{name:'Filament Zip',description:'Press Jump toward a marked ledge to zip up. Press again beside a wall while airborne to kick away. Strong air control wins vertical routes; Nightglass is faster in a flat sprint.'},
      skills:[{id:'bind',name:'Filament Bind',short:'Bind',description:'Pull up to four light enemies toward melee range, deal 30 damage and root them for 3 seconds. Heavy foes and bosses resist the pull; rooted foes can still attack.',cost:20,cooldown:7,icon:'web'},{id:'cocoon',name:'Cocoon Field',short:'Cocoon',description:'Create a stationary 125-unit web for 4 seconds. It deals 9 damage every half second and roots ordinary enemies inside.',cost:26,cooldown:12,icon:'web'},{id:'zipkick',name:'Zip Kick',short:'Zip Kick',description:'Zip up to 200 units toward a target and kick for 52 damage, or 78 against a rooted or stunned target.',cost:22,cooldown:7,icon:'leap'}],
      ultimate:{id:'grandweave',name:'Grand Weave',description:'Bind enemies within 260 units, pull ordinary foes toward the center and deal 105 damage. The web lingers for 4 seconds.',icon:'web'},
      upgrades:[['Tensile Strength','Filament Bind damage +15% per rank.','Tightening Knot','Filament Bind root +0.5 seconds and cooldown −10% per rank.'],['Woven Shelter','Cocoon Field duration +1 second per rank.','Spool Reserve','Cocoon Field energy cost −3 and cooldown −10% per rank.'],['Impact Thread','Zip Kick damage +15% per rank.','Master Weaver','Ultimate damage +10% and charge gained +15% per rank.']]},
    {id:'aegis',name:'Aegis',title:'The Unbroken Ward',role:'Guardian · Kinetic',color:'#9cbde8',summary:'Hold the line with a barrier, turn incoming attacks into counters, and ricochet your shield.',
      basic:{name:'Wardblade Chain',description:'Two shield-edge strikes end in a wide shield bash. A connecting finisher grants 15 barrier for 3 seconds. After a perfect block, Attack immediately becomes a shield counter.'},
      passive:{name:'Perfect Defense',description:'Block within 0.18 seconds of a hit to take no health damage and ready a fast shield counter on Attack. Held blocks reduce damage by 85% and gain 4 ultimate charge.'},
      traversal:{name:'Shield Charge',description:'Make a short shield rush; each nearby enemy takes 18 damage once per rush. Hold Block while moving to advance behind the shield. Aegis has a low hop and a deliberate ground pace.'},
      skills:[{id:'ricochet',name:'Shield Ricochet',short:'Shield',description:'Throw your shield at up to four enemies within 270 units. Each takes 42 damage; the shield visibly returns to you.',cost:20,cooldown:7,icon:'shield'},{id:'bastion',name:'Bastion',short:'Bastion',description:'Gain 75 barrier for 5 seconds and push nearby enemies away with a 24-damage pulse.',cost:26,cooldown:12,icon:'shield'},{id:'counter',name:'Counter Stance',short:'Counter',description:'Deal 28 damage nearby and prepare a 2.5-second counter. The next hit deals 80% less damage and triggers a 64-damage retaliation.',cost:22,cooldown:9,icon:'sword'}],
      ultimate:{id:'citadel',name:'Citadel Break',description:'Unleash a 125-damage shield shockwave in a 245-unit radius. Gain 120 barrier for 7 seconds.',icon:'shield'},
      upgrades:[['Sharpened Rim','Shield Ricochet damage +15% per rank.','Return Vector','Shield Ricochet range +25 units and cooldown −10% per rank.'],['Fortification','Bastion barrier +20 and duration +1 second per rank.','Ward Reserve','Bastion energy cost −3 and cooldown −10% per rank.'],['Reversal','Counter activation and retaliation damage +15% per rank.','Living Citadel','Ultimate damage +10% and charge gained +15% per rank.']]}
  ];
  const chainDamage=[[28,34,46],[20,24,32],[22,26,30],[18,22,32],[16,21,30],[26,30,38]];
  const chainRange=[[80,88,120],[85,95,220],[105,110,130],[80,90,110],[95,105,120],[85,95,120]];
  // Each roster slot has a different cadence before any upgrade is purchased.
  // Heavy attacks telegraph the contact, but never slow ordinary locomotion.
  const chainTiming=[[.42,.46,.64],[.24,.27,.34],[.37,.40,.52],[.16,.18,.24],[.20,.23,.31],[.30,.34,.44]];
  const chainWindup=[[.08,.10,.16],[0,.025,.05],[.07,.085,.12],[0,0,.035],[0,.025,.045],[.035,.05,.08]];
  kits.forEach((k,i)=>{k.basic.damage=chainDamage[i];k.basic.range=chainRange[i];k.basic.timing=chainTiming[i];k.basic.windup=chainWindup[i];});
  const suffix=['force','reach','sustain','reserve','impact','mastery'];
  kits.forEach(k=>{k.nodes=k.upgrades.flatMap((u,b)=>[0,1].map(t=>({id:k.id+'-'+suffix[b*2+t],name:u[t*2],description:u[t*2+1],branch:k.skills[b].name,tier:t+1,requires:t?[k.id+'-'+suffix[b*2]]:[],maxRank:2,icon:t?'star':k.skills[b].icon})));delete k.upgrades;});
  const key='worlds-collide-rpg-v1',XP_STEP=120,MAX_LEVEL=11;
  let stored={};try{const raw=JSON.parse(localStorage.getItem(key)||'null');if(raw&&raw.version===1&&raw.heroes&&typeof raw.heroes==='object')stored=raw.heroes;}catch(e){}
  const int=(x,max)=>Number.isFinite(Number(x))?Math.max(0,Math.min(max,Math.floor(Number(x)))):0;
  const progress=kits.map(k=>{
    const source=stored[k.id]&&typeof stored[k.id]==='object'?stored[k.id]:{};
    const xp=int(source.xp,(MAX_LEVEL-1)*XP_STEP),level=Math.min(MAX_LEVEL,1+Math.floor(xp/XP_STEP));
    let available=2+level-1;const ranks={};
    for(const n of k.nodes){const rank=n.requires.every(id=>(ranks[id]||0)>0)?Math.min(available,int(source.ranks&&source.ranks[n.id],n.maxRank)):0;ranks[n.id]=rank;available-=rank;}
    const ids=k.skills.map(s=>s.id),loadout=[];
    if(Array.isArray(source.loadout))for(const id of source.loadout)if(ids.includes(id)&&!loadout.includes(id))loadout.push(id);
    ids.forEach(id=>{if(!loadout.includes(id))loadout.push(id)});
    return {xp,level,points:available,ranks,loadout};
  });
  const runtime=kits.map(()=>({charge:0,ready:{},barrier:0,barrierUntil:0,smoke:0,conductor:0,ambush:0,counter:0,trail:0,skillLockUntil:0,dashHits:new Set(),lastHit:0,guardHeld:false,guardStarted:-Infinity,guardUsed:false,riposte:0}));
  let fields=[],chargeSuppressed=false,change=null,pending=null,swing=null,swingSequence=0;
  const combatEvents=[];
  function combatEvent(kind,detail={}){combatEvents.push({kind,hero:save.hero,time,...detail});if(combatEvents.length>48)combatEvents.shift();}
  const valid=i=>Number.isInteger(i)&&i>=0&&i<6;
  const rank=(n,i=save.hero)=>progress[i].ranks[kits[i].id+'-'+suffix[n]]||0;
  const rt=()=>runtime[save.hero];
  function notify(){if(typeof change==='function')change();}
  function persistMastery(){try{const heroes={};kits.forEach((k,i)=>heroes[k.id]={xp:progress[i].xp,ranks:progress[i].ranks,loadout:progress[i].loadout});localStorage.setItem(key,JSON.stringify({version:1,heroes}));}catch(e){storageOK=false;}notify();}
  function getProgress(i=save.hero){if(!valid(i))i=save.hero;const v=progress[i];return {...v,ranks:{...v.ranks},loadout:[...v.loadout],spent:Object.values(v.ranks).reduce((a,b)=>a+b,0),xpIntoLevel:v.level>=MAX_LEVEL?0:v.xp%XP_STEP,xpNext:v.level>=MAX_LEVEL?0:XP_STEP};}
  function gainXP(n,i=save.hero){if(!valid(i)||!Number.isFinite(n)||n<=0)return;const v=progress[i],before=v.level;v.xp=Math.min((MAX_LEVEL-1)*XP_STEP,v.xp+Math.floor(n));v.level=Math.min(MAX_LEVEL,1+Math.floor(v.xp/XP_STEP));v.points+=v.level-before;if(v.level>before)say(kits[i].name+' · Mastery '+v.level+' · +'+(v.level-before)+' skill point'+(v.level-before>1?'s':''),3);persistMastery();}
  function unlock(i,id){if(!valid(i))return {ok:false,message:'Choose a hero first.'};const v=progress[i],node=kits[i].nodes.find(n=>n.id===id);if(!node)return {ok:false,message:'Unknown upgrade.'};if(v.ranks[id]>=node.maxRank)return {ok:false,message:'Upgrade already at maximum rank.'};if(!node.requires.every(x=>v.ranks[x]>0))return {ok:false,message:'Unlock the connected prerequisite first.'};if(v.points<1)return {ok:false,message:'Earn a mastery level to gain another skill point.'};v.ranks[id]++;v.points--;persistMastery();return {ok:true,message:node.name+' upgraded to rank '+v.ranks[id]+'.'};}
  function respec(i){if(!valid(i))return {ok:false,message:'Choose a hero first.'};const v=progress[i];v.points=2+v.level-1;for(const n of kits[i].nodes)v.ranks[n.id]=0;persistMastery();return {ok:true,message:'All '+kits[i].name+' skill points refunded.'};}
  function equip(i,slot,id){if(!valid(i)||!Number.isInteger(slot)||slot<0||slot>2)return {ok:false,message:'Invalid ability slot.'};const v=progress[i],other=v.loadout.indexOf(id);if(other<0)return {ok:false,message:'That ability belongs to another hero.'};[v.loadout[slot],v.loadout[other]]=[v.loadout[other],v.loadout[slot]];persistMastery();return {ok:true,message:'Ability order saved.'};}
  function skillForSlot(slot,i=save.hero){return valid(i)&&Number.isInteger(slot)?kits[i].skills.find(s=>s.id===progress[i].loadout[slot]):null;}
  function skillStatus(slot,i=save.hero){const skill=skillForSlot(slot,i);if(!skill)return {remaining:0,ready:false,cost:0,reason:'Unavailable'};const idx=kits[i].skills.indexOf(skill),remaining=Math.max(0,(runtime[i].ready[skill.id]||0)-time),cost=skill.cost-(idx===1?3*rank(3,i):0);return {remaining,ready:remaining<=0&&p.energy>=cost,cost,reason:remaining>0?'Cooldown':p.energy<cost?'Not enough energy':'Ready',cooldown:skill.cooldown*(1-.1*rank(idx===0?1:idx===1?3:4,i)*(idx===2?0:1))};}
  function getState(i=save.hero){if(!valid(i))i=save.hero;const r=runtime[i],cooldowns={};kits[i].skills.forEach(s=>cooldowns[s.id]=Math.max(0,(r.ready[s.id]||0)-time));const buffs=[];if(r.barrierUntil>time&&r.barrier>0)buffs.push('Barrier '+Math.ceil(r.barrier));if(r.smoke>time)buffs.push('Smoke Veil');if(r.conductor>time)buffs.push('Conductor');if(r.counter>time)buffs.push('Counter ready');if(r.ambush>time)buffs.push('Empowered strike');if(r.riposte>time)buffs.push('Shield counter ready');return {charge:r.charge,cooldowns,buff:buffs.join(' · '),ultimateReady:r.charge>=100,passiveLabel:kits[i].passive.name};}
  function charge(n){if(chargeSuppressed)return;const r=rt();r.charge=Math.min(100,r.charge+n*(1+.15*rank(5)));}
  function visible(radius,origin=p){return enemies.filter(e=>e.hp>0&&distance(origin,e)<=radius&&lineClear(origin,e)).sort((a,b)=>distance(origin,a)-distance(origin,b));}
  function movementIntent(){
    let x=joy.x+(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0),y=joy.y+(keys.s||keys.ArrowDown?1:0)-(keys.w||keys.ArrowUp?1:0);
    if(WC.stationCamera){({x,y}=WC.stationCamera.mapInput(x,y));}const length=Math.hypot(x,y);
    return length>.001?{x:x/length,y:y/length,active:true}:{x:0,y:0,active:false};
  }
  function facingDirection(){const intent=movementIntent();if(intent.active)return intent;const length=Math.hypot(p.dx,p.dy)||1;return {x:p.dx/length,y:p.dy/length};}
  function aimed(radius,origin=p){
    const list=visible(radius,origin),intent=movementIntent();if(!intent.active)return list;
    const score=e=>{const d=distance(origin,e)||1,dot=((e.x-origin.x)*intent.x+(e.y-origin.y)*intent.y)/d;return d+(1-dot)*radius*.6;};
    return list.sort((a,b)=>score(a)-score(b));
  }
  function face(e,seconds=.18){
    const d=e?distance(p,e):0,aim=d>0?{x:(e.x-p.x)/d,y:(e.y-p.y)/d}:facingDirection();
    p.wcAimX=aim.x;p.wcAimY=aim.y;p.wcAimUntil=time+seconds;p.face=aim.x<0?-1:1;
    return aim;
  }
  function cancelSwing(reason='cancel'){
    if(swing&&!swing.hit)combatEvent('attack-cancelled',{step:swing.step+1,reason});
    swing=null;p.wcAttackPhase='idle';p.wcAttackImpactAt=0;
  }
  function clearInput(){const had=!!pending;pending=null;p.attackBufferedUntil=0;cancelSwing('input-cleared');if(had)notify();}
  function guardChanged(value){
    const r=rt(),held=!!value;
    if(held&&!r.guardHeld){r.guardStarted=time;r.guardUsed=false;}
    if(!held)r.guardStarted=-Infinity;
    r.guardHeld=held;
  }
  function resolveSwing(){
    const hit=swing;if(!hit||hit.hit||hit.hero!==save.hero||time+1e-7<hit.at)return;
    if(paused||cleared||p.hp<=0||guarding){cancelSwing('interrupted');return;}
    hit.hit=true;p.wcAttackPhase='recovery';
    const i=hit.hero,k=kits[i],r=rt(),step=hit.step,range=hit.range,aim=hit.aim;
    const targets=visible(range).filter(e=>{const d=distance(p,e)||1;return ((e.x-p.x)*aim.x+(e.y-p.y)*aim.y)/d>-.35;}).slice(0,i===0&&step===2?4:i===3?1:2);
    hit.confirmedHits=targets.length;
    const empowered=i===3&&r.ambush>time;
    for(const e of targets){
      const controlled=e.stun>0||(e.wcRootUntil||0)>time;let amount=k.basic.damage[step];
      if(i===3){if(controlled)amount*=1.35;if(empowered)amount*=1.6;}
      if(i===4&&controlled)amount*=1.3;
      hurt(e,amount,hit.riposte?.8:step===2?.35:.12);
      if(i===1&&(p.flight||step===2))line(p,e,k.color,.23);
      if(i===4&&step===2)bind(e,1);
      if(step===2)push(e,hit.riposte?32:i===0?24:i===5?20:8);
    }
    if(targets.length){
      combo++;comboTime=2.5;
      if(i===1)p.energy=Math.min(100,p.energy+2);
      if(empowered){r.ambush=0;combatEvent('smoke-opener',{hits:targets.length});say('OPENING FOUND',.7);}
      if(i===5&&step===2)barrier(15,3);
      if(i===2&&step===2){
        const extra=visible(135,targets[0]).filter(e=>!targets.includes(e)).slice(0,2);
        for(const e of extra){line(targets[0],e,k.color,.35);hurt(e,18,.2);}
        if(extra.length)combatEvent('staff-chain',{extraHits:extra.length});
      }
      burst(targets[0].x,targets[0].y,k.color,step===2?14:6);
    }
    if(hit.riposte){combatEvent('shield-counter',{hits:targets.length});say('SHIELD COUNTER',.8);}
    ring(p.x+aim.x*32,p.y+aim.y*32,k.color,step===2?range*.7:range*.45);
    smashProps(Math.min(range,110));hitSite();shake=targets.length?(step===2?4:1.7):.3;
    combatEvent('attack-impact',{step:step+1,hits:targets.length,delay:hit.at-hit.started,riposte:hit.riposte});
  }
  function basicAttack(){
    if(paused||guarding||cleared||p.hp<=0){clearInput();return false;}
    const queued=getPending();
    if(queued&&queued.kind!=='attack'){consumePending();return false;}
    if(p.attack>0||p.dash>0||time<rt().skillLockUntil){queueAction('attack');return false;}
    clearInput();
    const i=save.hero,k=kits[i],r=rt(),riposte=i===5&&r.riposte>time;
    p.combo=riposte?3:(time-(p.lastAttackTime??-10)>1?0:(p.combo||0))%3+1;
    p.lastAttackTime=time;const step=p.combo-1,duration=riposte?.24:k.basic.timing[step],windup=riposte?0:k.basic.windup[step];
    if(riposte)r.riposte=0;
    p.attack=duration;p.comboSide=-(p.comboSide||1);
    rigAction(i===2?'punch_right':i===5?'punch_left':step===2&&i===0?'power':p.comboSide===1?'punch_right':'punch_left',duration);
    const range=i===1&&p.flight?220:k.basic.range[step],target=aimed(range)[0],aim=face(target,Math.max(.16,windup+.1));
    swing={id:++swingSequence,action:'basic',hero:i,step,range,aim,started:time,at:time+windup,until:time+duration,hit:false,confirmedHits:0,riposte};
    p.wcAttackPhase=windup>0?'windup':'active';p.wcAttackImpactAt=swing.at;
    combatEvent('attack-start',{step:step+1,windup,duration,riposte});
    resolveSwing();return true;
  }
  function getPending(){
    if(pending&&(pending.hero!==save.hero||time>pending.expires)){pending=null;p.attackBufferedUntil=0;}
    return pending?{...pending}:null;
  }
  function queueAction(kind,slot){
    if(paused||cleared||p.hp<=0||guarding)return false;
    const skill=kind==='skill'?skillForSlot(slot):null;
    const old=getPending();
    if(old&&old.kind===kind&&(kind!=='skill'||old.skillId===skill?.id))return false;
    const recovery=Math.max(p.dash||0,rt().skillLockUntil-time,kind==='attack'?p.attack||0:0,0);
    if(recovery<=0)return false;
    pending={kind,hero:save.hero,readyAt:time+recovery,expires:time+recovery+.16};
    if(skill){pending.slot=slot;pending.skillId=skill.id;}
    p.attackBufferedUntil=pending.expires;notify();return true;
  }
  function consumePending(){
    const next=getPending();if(!next||next.kind==='attack')return false;
    if(paused||cleared||p.hp<=0){clearInput();return false;}
    if(!actionReady()||time+1e-7<next.readyAt)return false;
    clearInput();
    return next.kind==='ultimate'?ultimate():cast(progress[save.hero].loadout.indexOf(next.skillId));
  }
  function line(a,b,color,life=.25){beams.push({x:a.x,y:a.y,tx:b.x,ty:b.y,color,life});}
  function push(e,amount,origin=p){if(e.boss)return;const d=distance(origin,e)||1,dx=(e.x-origin.x)/d*Math.sign(amount),dy=(e.y-origin.y)/d*Math.sign(amount);for(let moved=0;moved<Math.abs(amount);moved+=8){const step=Math.min(8,Math.abs(amount)-moved);move(e,dx*step,dy*step);}}
  function slide(length,target=null,stop=38){const aim=face(target,.22),limit=target?Math.min(length,Math.max(0,distance(p,target)-stop)):length;for(let d=0;d<limit;d+=8){const amount=Math.min(8,limit-d),x=p.x,y=p.y;move(p,aim.x*amount,aim.y*amount);if(Math.hypot(p.x-x,p.y-y)<amount*.3)break;}p.moveX=p.moveY=0;return aim;}
  function bind(e,duration){if(e.boss){e.stun=Math.max(e.stun,Math.min(.6,duration*.2));return;}e.wcRootUntil=Math.max(e.wcRootUntil||0,time+duration);ring(e.x,e.y,kits[4].color,24);}
  function damage(e,n,stun=0){if(e.hp<=0)return;hurt(e,n,stun);}
  function blast(origin,radius,n,stun=.25,knock=0){const list=visible(radius,origin);for(const e of list){damage(e,n,stun);if(knock)push(e,knock,origin);}ring(origin.x,origin.y,kits[save.hero].color,radius);burst(origin.x,origin.y,kits[save.hero].color,12);return list;}
  function barrier(amount,seconds){const r=rt();r.barrier=Math.max(r.barrier,amount);r.barrierUntil=Math.max(r.barrierUntil,time+seconds);ring(p.x,p.y,kits[save.hero].color,48);}
  function field(kind,x,y,radius,duration,n){fields.push({kind,x,y,radius,until:time+duration,next:time+.5,damage:n,owner:save.hero,color:kits[save.hero].color});ring(x,y,kits[save.hero].color,radius);}
  function actionReady(){return !paused&&!cleared&&p.hp>0&&!guarding&&p.dash<=0&&time>=rt().skillLockUntil;}
  function castPoint(target,range){const q=target&&distance(p,target)<range?{x:target.x,y:target.y}:{x:p.x+p.dx*80,y:p.y+p.dy*80};return !collide(q.x,q.y,2)&&lineClear(p,q)?q:{x:p.x,y:p.y};}
  function cast(slot){
    const skill=skillForSlot(slot);if(!skill||paused||cleared||p.hp<=0||guarding)return false;
    const status=skillStatus(slot);if(!status.ready){say(status.remaining>0?skill.name+' · '+status.remaining.toFixed(1)+'s':skill.name+' · need '+status.cost+' energy',1.1);return false;}
    if(!actionReady()){queueAction('skill',slot);return false;}
    clearInput();
    const i=save.hero,index=kits[i].skills.indexOf(skill),r=rt(),power=1+.15*rank(index===0?0:index===2?4:2);p.energy-=status.cost;r.ready[skill.id]=time+status.cooldown;r.skillLockUntil=time+.36;p.attack=.36;p.attackBufferedUntil=0;rigAction('power',.45);const target=aimed(index===0?380:320)[0],aim=face(target,.22);const c=kits[i].color;
    if(i===0){if(index===0){blast(p,145+15*rank(1),44*power,.65,24);smashProps(145);hitSite();}else if(index===1){barrier(60+20*rank(2),5+rank(2));blast(p,90,28,.2);}else{const hit=visible(140).filter(e=>{const x=e.x-p.x,y=e.y-p.y;return x*aim.x+y*aim.y>=0&&Math.abs(x*aim.y-y*aim.x)<52;}).slice(0,3);for(const e of hit){damage(e,52*power,.8);push(e,28);}for(const reach of [28,65,105]){const x=p.x+aim.x*reach,y=p.y+aim.y*reach;if(!collide(x,y,2)&&lineClear(p,{x,y})){ring(x,y,c,20+reach*.2);burst(x,y,c,4);}}smashProps(100);hitSite();rigAction('power',.45);combatEvent('ground-rupture',{hits:hit.length});}}
    else if(i===1){if(index===0){const length=340+30*rank(1),end={x:p.x+aim.x*length,y:p.y+aim.y*length};for(const e of visible(length).filter(e=>{const ex=e.x-p.x,ey=e.y-p.y;return ex*aim.x+ey*aim.y>=0&&Math.abs(ex*aim.y-ey*aim.x)<40;}).slice(0,4))damage(e,58*power,.25);line(p,end,c,.45);ring(end.x,end.y,c,35);}else if(index===1){blast(p,160,42*power,.3,10);p.hp=Math.min(hero().hp,p.hp+18+8*rank(2));}else{const airborne=p.flight||p.jumpHeight>15;slide(170,target);if(airborne&&WC.movement?.dive)WC.movement.dive();p.inv=Math.max(p.inv,.65);blast(p,95,50*power,.5,10);rigAction('dash',.36);if(airborne)combatEvent('solar-dive',{x:p.x,y:p.y});}}
    else if(i===2){if(index===0){const hit=new Set();let from={x:p.x,y:p.y},next=target;for(let j=0;j<5&&next;j++){line(from,next,c,.45);damage(next,48*power*Math.pow(.9,j),.35);hit.add(next);from=next;next=visible(150+20*rank(1),from).find(e=>!hit.has(e));}if(hit.size>1)combatEvent('chain-lightning',{hits:hit.size});if(!hit.size)line(p,{x:p.x+p.dx*170,y:p.y+p.dy*170},c,.4);}else if(index===1){const q=castPoint(target,240);field('storm',q.x,q.y,130,4+rank(2),13);}else{blast(p,140,36*power,.5);r.conductor=time+6+rank(4);}}
    else if(i===3){if(index===0){for(const e of aimed(260).slice(0,3)){line(p,e,c);damage(e,32*power,1.4+.25*rank(1));}if(!target)line(p,{x:p.x+p.dx*200,y:p.y+p.dy*200},c);}else if(index===1){r.smoke=time+4+rank(2);r.ambush=time+3;blast(p,115,0,.8);burst(p.x,p.y,'#82778e',32);}else{const stunned=target&&(target.stun>0||(target.wcRootUntil||0)>time);slide(190,target);p.inv=Math.max(p.inv,.5);if(target&&distance(p,target)<92&&lineClear(p,target))damage(target,(stunned?96:64)*power,.5);else blast(p,70,64*power,.4);rigAction('punch_right',.35);}}
    else if(i===4){if(index===0){for(const e of aimed(240).slice(0,4)){line(p,e,'#f8dfe9',.45);damage(e,30*power,.15);bind(e,3+.5*rank(1));if(!e.boss&&e.kind!=='brute'&&e.mass!=='heavy'){const before=distance(p,e);push(e,-Math.min(150,Math.max(0,before-54)));combatEvent('filament-pull',{distance:Math.max(0,before-distance(p,e))});}}ring(p.x,p.y,c,120);}else if(index===1){const q=castPoint(target,230);field('web',q.x,q.y,125,4+rank(2),9);}else{const trapped=target&&(target.stun>0||(target.wcRootUntil||0)>time);if(target)line(p,target,'#ffe0e9',.45);slide(200,target);p.inv=Math.max(p.inv,.45);if(target&&distance(p,target)<95&&lineClear(p,target)){damage(target,(trapped?78:52)*power,.4);push(target,25);}else blast(p,65,52*power,.3);rigAction('punch_left',.35);}}
    else {if(index===0){const list=aimed(270+25*rank(1)).slice(0,4);let from={x:p.x,y:p.y};for(const e of list){if(!lineClear(from,e))continue;line(from,e,c,.35);damage(e,42*power,.35);from=e;}line(from,p,c,.55);if(!list.length)ring(p.x+p.dx*100,p.y+p.dy*100,c,30);}else if(index===1){barrier(75+20*rank(2),5+rank(2));blast(p,120,24,.25,28);}else{r.counter=time+2.5;blast(p,100,28*power,.3);barrier(10,2.5);}}
    shake=Math.max(shake,index===2?5:3);say(skill.name,1.3);notify();return true;
  }
  function ultimate(){
    if(paused||cleared||p.hp<=0||guarding)return false;
    if(rt().charge<100){say('Ultimate · '+Math.floor(rt().charge)+'% charged',1.2);return false;}
    if(!actionReady()){queueAction('ultimate');return false;}
    clearInput();face(null,.22);
    const i=save.hero,r=rt(),mult=1+.1*rank(5),c=kits[i].color;r.charge=0;r.skillLockUntil=time+.75;p.attack=.75;p.attackBufferedUntil=0;p.inv=Math.max(p.inv,.9);rigAction('power',.8);chargeSuppressed=true;
    try{if(i===0){blast(p,235,55*mult,.65,24);field('quake',p.x,p.y,235,1.1,55*mult);barrier(80,5);}else if(i===1){blast(p,250,115*mult,.6,22);field('solar',p.x,p.y,230,2.1,16*mult);}else if(i===2){for(const e of visible(340)){line(p,e,c,.65);damage(e,90*mult,.6);}field('ultimateStorm',p.x,p.y,210,5.1,15*mult);}else if(i===3){for(const e of visible(300).slice(0,6)){line(p,e,c,.55);damage(e,110*mult,2);}r.smoke=time+4;r.ambush=time+3;}else if(i===4){for(const e of visible(260)){line(p,e,'#fff0f4',.7);bind(e,4);push(e,-45);damage(e,105*mult,.4);}field('ultimateWeb',p.x,p.y,230,4.1,9*mult);}else{blast(p,245,125*mult,.8,40);barrier(120,7);}}
    finally{chargeSuppressed=false;}ring(p.x,p.y,c,285);burst(p.x,p.y,c,40);shake=9;say(kits[i].ultimate.name,2);notify();return true;
  }
  function clearTransient(){clearInput();p.wcAimUntil=0;p.wcHurtUntil=0;fields=[];for(const r of runtime){r.barrier=0;r.barrierUntil=r.smoke=r.conductor=r.ambush=r.counter=r.riposte=0;r.guardHeld=false;r.guardStarted=-Infinity;r.guardUsed=false;r.dashHits.clear();}for(const e of enemies){e.wcRootUntil=0;}}
  function switchHero(i){if(!valid(i))return {ok:false,message:'Unknown hero.'};if(i===save.hero){clearInput();return {ok:true,message:kits[i].name+' is ready.'};}const fraction=Math.max(0,p.hp)/hero().hp;clearTransient();if(p.carry){p.carry.x=p.x+32;p.carry.y=p.y;p.carry.hp=1;p.carry=null;}save.hero=i;p.hp=Math.max(1,hero().hp*fraction);p.flight=0;p.vJump=0;p.jumpHeight=0;p.attack=p.dash=0;p.combo=0;p.attackBufferedUntil=0;p.lastAttackTime=-10;p.rigUntil=0;p.rigAction=null;p.moveX=p.moveY=0;guarding=false;persist();pausedRender=false;notify();return {ok:true,message:kits[i].name+' ready.'};}
  function training(){hub();const point=freePoint(-465,-45);p.x=point.x;p.y=point.y;p.dx=-1;p.dy=0;cam.x=p.x;cam.y=p.y;props=props.filter(a=>!a.training);enemies=[];for(const y of [-90,0,90])enemies.push({x:-530,y,hp:500,max:500,boss:false,color:'#79bed9',face:1,stun:0,hit:0,cool:99,step:0,wind:0,kind:'brute',attackCount:0,charge:0,tx:p.x,ty:p.y,training:true});runtime[save.hero].charge=100;close();say('TRAINING · Practice all three abilities and your ultimate. Open Heroes → Try kit to reset. No XP awarded.',7);notify();return true;}
  function tick(dt){getPending();resolveSwing();if(swing&&time>=swing.until){swing=null;p.wcAttackPhase='idle';}const r=rt();if(r.barrierUntil<=time)r.barrier=0;for(const f of fields){if(f.owner!==save.hero)continue;while(f.next<=Math.min(time,f.until)+1e-7){f.next+=.5;const ult=f.kind.startsWith('ultimate')||f.kind==='quake'||f.kind==='solar';const prior=chargeSuppressed;if(ult)chargeSuppressed=true;try{for(const e of visible(f.radius,f)){if(f.kind.includes('Web')||f.kind==='web')bind(e,.7);damage(e,f.damage,f.kind==='storm'||f.kind==='ultimateStorm'?.12:f.kind==='quake'?.35:0);}ring(f.x,f.y,f.color,f.radius);}finally{chargeSuppressed=prior;}}}fields=fields.filter(f=>f.until>time&&f.owner===save.hero);if(save.hero===5&&p.dash>0){for(const e of visible(62)){if(!r.dashHits.has(e)){r.dashHits.add(e);damage(e,18,.25);push(e,15);}}}if(stage<0)for(const e of enemies){e.stun=Math.max(0,e.stun-dt);e.hit=Math.max(0,e.hit-dt);}if((r.barrier>0||r.smoke>time||r.conductor>time)&&time>r.trail){r.trail=time+.45;ring(p.x,p.y,kits[save.hero].color,r.smoke>time?60:35);}}
  return {kits,getProgress,getState,skillStatus,skillForSlot,unlock,respec,equip,cast,ultimate,switchHero,training,tick,gainXP,rank,runtime,clearInput,getPending,consumePending,guardChanged,basicAttack,queueAttack:()=>queueAction('attack'),
    combat:{
      presentationState(){return !swing||paused||cleared||p.hp<=0||guarding||swing.hero!==save.hero||time>=swing.until?null:swing;},
      cancelForDodge(){if(paused||cleared||p.hp<=0)return false;clearInput();p.attack=0;p.attackBufferedUntil=0;rt().skillLockUntil=0;p.rigUntil=0;p.rigAction=null;combatEvent('dodge-cancel');return true;},
      snapshot(){const r=rt();return {phase:p.wcAttackPhase||'idle',swing:swing?{id:swing.id,action:swing.action,hero:swing.hero,step:swing.step+1,windup:swing.at-swing.started,impactAt:swing.at,until:swing.until,hit:swing.hit,confirmedHits:swing.confirmedHits}:null,perfectGuard:save.hero===5&&r.guardHeld&&!r.guardUsed&&time-r.guardStarted<=.18,riposteRemaining:Math.max(0,r.riposte-time),events:combatEvents.map(e=>({...e}))};},
      guardWindow:.18
    },
    get onChange(){return change;},set onChange(fn){change=fn;},
    _:{visible,aimed,movementIntent,face,line,push,slide,bind,damage,blast,barrier,charge,clearTransient,rt,notify,combatEvent},
    reset(){clearTransient();for(const r of runtime){r.ready={};r.charge=0;r.lastHit=0;r.skillLockUntil=0;}},
    get storageKey(){return key;},controlNote:'Bosses resist crowd control: stuns are shorter, roots become brief staggers, and bosses cannot be pushed or pulled.'
  };
})();

/* Engine adapters keep original campaign, checkpoints, collision and renderer. */
const wcOriginalHurt=hurt;
hurt=function(e,n,stun=0){if(e.hp<=0)return;const before=e.hp,pr=WC._.rt(),boost=save.hero===2&&pr.conductor>time?1.2:1;const amount=Math.max(0,Math.round(n*boost));wcOriginalHurt(e,amount,e.boss?Math.min(.45,stun*.35):stun);if(amount>0)WC._.charge(Math.min(8,Math.min(before,amount)*.12));if(before>0&&e.hp<=0){if(!e.training)WC.gainXP(e.boss?70:18);WC._.charge(e.boss?18:10);}return amount;};
const wcOriginalDamage=damagePlayer;
damagePlayer=function(n,inv){
  const ground=WC.movement?.floorAt?.()||0,relativeHeight=(p.jumpHeight||0)-ground;
  if(p.inv>0||relativeHeight>=15)return false;
  const r=WC._.rt(),blocked=guarding&&guardBreak<=0&&p.energy>=8,counter=save.hero===5&&r.counter>time;
  const perfect=n>0&&save.hero===5&&blocked&&r.guardHeld&&!r.guardUsed&&time-r.guardStarted<=WC.combat.guardWindow;
  if(perfect){
    r.guardUsed=true;r.riposte=time+1.25;p.inv=inv;p.wcHurtUntil=0;
    p.energy=Math.max(0,p.energy-8);WC._.charge(4);
    ring(p.x,p.y,'#e1f4ff',58);burst(p.x,p.y,'#b6e5ff',8);
    WC._.combatEvent('perfect-block',{counterUntil:r.riposte});
    if(counter){r.counter=0;WC._.blast(p,145,64*(1+.15*WC.rank(4)),.6,25);}
    if(p.energy<8){guardBreak=1.2;guarding=false;WC.guardChanged(false);}
    say('PERFECT BLOCK · ATTACK TO COUNTER',1.25);return true;
  }
  if(save.hero===0)n*=.9;if(save.hero===5&&blocked)n*=.6;if(r.smoke>time)n*=.5;if(counter)n*=.2;
  let absorbed=0;
  if(r.barrierUntil>time&&r.barrier>0){absorbed=Math.min(r.barrier,n);r.barrier-=absorbed;n-=absorbed;ring(p.x,p.y,WC.kits[save.hero].color,45);}
  const hpBefore=p.hp;let landed;
  if(absorbed>0&&n<=0){
    // Absorption still grants the original hit invulnerability and pays block energy.
    p.inv=inv;p.wcHurtUntil=0;landed=true;
    if(blocked){p.energy=Math.max(0,p.energy-8);ring(p.x,p.y,'#8fdcff',38);if(p.energy<8){guardBreak=1.2;guarding=false;}}
  }else{
    // The legacy damage adapter also checks jump height. Supply height above the
    // current floor so standing on a ledge does not grant permanent immunity.
    const worldHeight=p.jumpHeight;
    try{p.jumpHeight=Math.max(0,relativeHeight);landed=wcOriginalDamage(n,inv);}
    finally{p.jumpHeight=worldHeight;}
    if(landed&&p.hp<hpBefore)p.wcHurtUntil=time+.2;
  }
  if(landed){if(save.hero===5&&blocked)WC._.charge(4);if(counter){r.counter=0;WC._.blast(p,145,64*(1+.15*WC.rank(4)),.6,25);say('COUNTER',1);}}
  if(p.hp<=0)WC.clearInput();
  return landed;
};
const wcOriginalEnemyMove=enemyMove;
enemyMove=function(e,dx,dy,dt,speed){if(!e.boss&&(e.wcRootUntil||0)>time)return;wcOriginalEnemyMove(e,dx,dy,dt,speed);};
attack=function(){return WC.basicAttack();};
special=function(){return WC.cast(0);};
const wcOriginalDash=dash;
dash=function(){
  if(paused||p.dash>0||p.energy<10||cleared||p.hp<=0)return false;
  WC.clearInput();const intent=WC._.movementIntent();
  if(intent.active){p.dx=intent.x;p.dy=intent.y;}
  wcOriginalDash();const i=save.hero,r=WC._.rt();r.dashHits.clear();
  const target=intent.active?null:WC._.visible(270)[0];
  if(i===2){const origin={x:p.x,y:p.y};WC._.slide(110);p.dash=.06;WC._.line(origin,p,WC.kits[i].color,.3);}
  else if(i===3){const aim=WC._.slide(140,target,50);p.dx=aim.x;p.dy=aim.y;p.dash=.08;r.ambush=time+3;}
  else if(i===4){if(target)WC._.line(p,target,'#ffe6ee',.35);const aim=WC._.slide(180,target,45);p.dx=aim.x;p.dy=aim.y;p.dash=.06;}
  else if(i===5){p.dash=.27;WC._.face(null,.18);}
  else if(i===0){p.dash=.22;WC._.face(null,.18);}
  else{p.dash=.28;WC._.face(null,.18);}
  p.inv=Math.max(p.inv,.35);return true;
};
const wcOriginalReset=resetPlayer;
resetPlayer=function(){WC.enemyTurns?.reset('player-reset');wcOriginalReset();WC.reset();};
const wcOriginalFinish=finish;
finish=function(){
  if(cleared)return;
  WC.clearInput();
  const credited={stage,hero:save.hero,heroName:WC.kits[save.hero].name,before:WC.getProgress(save.hero)};
  WC.gainXP(90);
  const after=WC.getProgress(credited.hero);
  wcOriginalFinish();
  if(credited.stage===0)WC.progression.present({...credited,after,storageOK});
};
const wcOriginalUpdate=update;
update=function(dt){if(guarding)WC.clearInput();wcOriginalUpdate(dt);if(!paused&&!cleared&&p.hp>0)WC.tick(dt);else WC.clearInput();};
const wcOriginalTraining=resetTraining;
resetTraining=function(notify=true){if(notify===false)return wcOriginalTraining(false);return WC.training();};
