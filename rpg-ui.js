/* Original action-RPG interface, generated skill artwork and crisp navigation symbols. */
const wcUI = WC.ui = { hero: save.hero, tab: 'overview', ability: 0, node: null, notice: '', screen: '' };
let wcNoticeTimer = 0;
const wcEsc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wcIconPaths = {
  sword: '<path d="m5 20 3-3m-3-4 6 6M9 15 18 3l3 1-1 3-12 9"/>',
  slam: '<path d="m8 3 4-1 3 4 4 1-1 7-5 2-5-3-3-1 1-5 3 1M4 20l5-2m6 1 5 2M12 18v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  bolt: '<path d="m14 2-9 12h6l-1 8 9-13h-6z"/>',
  smoke: '<path d="M5 18a4 4 0 0 1-1-8 5 5 0 0 1 9-4 4 4 0 0 1 6 5 4 4 0 0 1-1 7M8 21l2-3m4 3 2-3M7 13h10"/>',
  web: '<path d="M12 2v20M2 12h20M4 4l16 16M4 20 20 4M12 5l5 2 2 5-2 5-5 2-5-2-2-5 2-5zM12 9l3 3-3 3-3-3z"/>',
  shield: '<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6zM8 12l3 3 6-7"/>',
  arrow: '<path d="M3 12h16m-6-6 6 6-6 6M3 6l5 6-5 6"/>',
  leap: '<path d="M5 20h14M7 15l5-11 5 11M8 8l4-4 4 4"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1z"/>',
  charge: '<path d="m12 2 2 6 7 4-7 3-2 7-3-7-7-3 7-4z"/>',
  diamond: '<path d="m12 2 10 10-10 10L2 12zM7 12h10M12 7v10"/>',
  map: '<path d="m3 5 6-2 6 3 6-2v16l-6 2-6-3-6 2zM9 3v16m6-13v16"/>',
  roster: '<path d="M2 20v-2c0-3 4-5 7-5s7 2 7 5v2M17 12c3 0 5 2 5 5v2"/><circle cx="9" cy="6" r="4"/><path d="M17 3a4 4 0 0 1 0 8"/>',
  pause: '<path d="M8 4v16M16 4v16"/>',
  camera: '<path d="M3 7h5l2-3h4l2 3h5v13H3z"/><circle cx="12" cy="13" r="3.5"/>',
  back: '<path d="m14 5-7 7 7 7M7 12h15"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  reset: '<path d="M3 9a9 9 0 1 1 1 9M3 3v6h6"/>',
  hand: '<path d="M7 13V6a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v8c0 5-3 7-7 7-3 0-5-2-7-5l-3-4a2 2 0 0 1 3-2l2 2"/>',
  health: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  speed: '<path d="M3 18a10 10 0 0 1 18 0M12 17l5-8M6 15l1 1m11-1-1 1M11 6h2"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>'
};
function wcIcon(name, cls = '') {
  const art = WC.art.get(name);
  if (art) {
    WC.art.load(art.hero);
    const position = (art.column * 100 / 3) + '% ' + (art.row * 100 / 3) + '%';
    return `<span class="wc-icon wc-skill-art wc-art-${art.hero} ${cls}" data-art="${name}" aria-hidden="true"><svg class="wc-art-fallback" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${wcIconPaths[art.fallback] || wcIconPaths.diamond}</svg><span class="wc-art-paint" style="background-image:url('${art.url}');background-position:${position}"></span></span>`;
  }
  return `<svg class="wc-icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${wcIconPaths[name] || wcIconPaths.diamond}</svg>`;
}
function wcKit(i = wcUI.hero) { return WC.kits[i]; }
function wcSkill(i, id) { return WC.kits[i].skills.find(s => s.id === id) || WC.kits[i].skills[0]; }
function wcSetScreen(name) { wcUI.screen = name; $('panel').className = name ? `wc-panel wc-${name}-panel` : ''; document.documentElement.dataset.wcScreen = name; $('overlay').setAttribute('aria-label',({roster:'Hero roster',campaign:'Choose a mission',pause:'Game paused',title:'Worlds Collide','control-settings':'Control settings','control-layout':'Arrange controls'})[name]||'Game menu'); }
WC.progression=WCProgression.createCompletionAdapter({getPanel:()=>$('panel'),startChapter:i=>start(i),getStorageOK:()=>storageOK,onPresent:()=>wcSetScreen('completion')});
const wcBaseModal = modal, wcBaseClose = close;
let wcModalFocusTicket=0, wcMenuChanging=false, wcRosterActive=save.hero;
const wcViewScroll=new Map(), wcHeroSelection=new Map();
const wcMenuPointerStarts=new Set();
// A field tap can reveal a menu before the browser sends its compatibility
// click. Menu pointer clicks must begin inside this instance of the menu.
document.addEventListener('pointerdown',event=>{
  wcMenuPointerStarts.clear();
  const overlay=$('overlay');
  if(overlay.classList.contains('open')&&overlay.contains(event.target))wcMenuPointerStarts.add(event.pointerId);
},true);
document.addEventListener('pointercancel',event=>wcMenuPointerStarts.delete(event.pointerId),true);
document.addEventListener('click',event=>{
  const overlay=$('overlay');
  if(!overlay.classList.contains('open')||!overlay.contains(event.target))return;
  if(wcKeyboardClick(event)){wcMenuPointerStarts.clear();return;}
  const beganHere=typeof event.pointerId==='number'?wcMenuPointerStarts.has(event.pointerId):wcMenuPointerStarts.size>0;
  wcMenuPointerStarts.clear();
  if(!beganHere){event.preventDefault();event.stopImmediatePropagation();}
},true);
const wcFocusables=()=>Array.from($('panel').querySelectorAll('button:not(:disabled),select:not(:disabled),input:not(:disabled),textarea:not(:disabled),summary,a[href],[tabindex="0"]')).filter(el=>!el.hidden&&el.getClientRects().length);
function wcClearMenuInput(){ keys={};attacking=false;joy.x=joy.y=0;WC.input?.clear();WC.clearInput?.(); }
function wcFocusMenu(){const ticket=++wcModalFocusTicket;queueMicrotask(()=>{if(ticket!==wcModalFocusTicket||!$('overlay').classList.contains('open')||$('panel').contains(document.activeElement))return;($('resume')||$('play')||$('panel').querySelector('.wc-tabs .selected')||wcFocusables()[0]||$('overlay')).focus({preventScroll:true});});}
modal = function(html) { WC.progression.invalidate();wcMenuPointerStarts.clear();wcClearMenuInput();wcSetScreen('');wcBaseModal(html);$('hud').inert=true;$('overlay').setAttribute('role','dialog');$('overlay').setAttribute('aria-modal','true');$('overlay').tabIndex=-1;wcFocusMenu(); };
close = function() {
  if(!rigAssets){const message=rigError?'Character graphics failed. Reload the page.':'Loading character models…';if($('offline'))$('offline').textContent=message;if(wcUI.screen==='roster')wcNotice(message);return;}
  WC.progression.invalidate();wcMenuPointerStarts.clear();wcRememberScroll();wcClearMenuInput();wcBaseClose();wcSetScreen('');$('hud').inert=false;$('overlay').removeAttribute('aria-modal');++wcModalFocusTicket;
  WC.controls?.apply();
  const world=$('world');world.tabIndex=0;world.setAttribute('aria-label','Game field. Move with WASD, hold Space to attack. Drag empty space to look around. Press C to reset the camera.');world.focus({preventScroll:true});
  // Restore contextual controls immediately; ordinary HUD refreshes are throttled.
  WC.updateHUD?.(true);
};
function wcModal(html, screen) { modal(html); wcSetScreen(screen); }
function wcButton(label, id, icon = 'arrow', primary = false) { return `<button id="${id}" class="${primary ? 'wc-primary' : 'wc-secondary'}">${wcIcon(icon)}<span>${label}</span></button>`; }
function wcBack() { return '<button id="back" class="wc-back" aria-label="Return to game">'+wcIcon('back')+'<span>BACK</span></button>'; }
function wcBindBack() { if ($('back')) $('back').onclick = close; }
function wcRememberScroll(){const content=$('wcTabContent');if(wcUI.screen==='roster'&&content)wcViewScroll.set(wcUI.hero+':'+wcUI.tab,content.scrollTop);}
function wcFocusKey(el=document.activeElement){if(!el||!$('panel').contains(el))return null;if(el.id)return '#'+el.id;for(const key of ['hero','wc-tab','ability','node','loadout-slot'])if(el.hasAttribute('data-'+key))return '[data-'+key+'="'+el.getAttribute('data-'+key)+'"]';return null;}
function wcRestoreFocus(key){if(!key)return;const el=$('panel').querySelector(key);if(el&&!el.disabled)el.focus({preventScroll:true});else if(key==='#unlockNode')$('panel').querySelector('.wc-node.selected')?.focus({preventScroll:true});}
function wcNotice(message=''){wcUI.notice=message;clearTimeout(wcNoticeTimer);const notice=$('wcNotice');if(notice){notice.textContent=message;notice.classList.toggle('show',!!message);}if(message)wcNoticeTimer=setTimeout(()=>wcNotice(''),2200);}
addEventListener('keydown',e=>{
  if(!$('overlay').classList.contains('open'))return;
  if(e.key==='Escape'&&WC.controls?.handleEscape()){e.preventDefault();e.stopImmediatePropagation();return;}
  if(e.key==='Escape'&&($('resume')||$('back'))){e.preventDefault();e.stopImmediatePropagation();close();return;}
  if(e.key==='Tab'){const list=wcFocusables(),first=list[0],last=list[list.length-1];if(!first){e.preventDefault();$('overlay').focus();return;}if(e.shiftKey&&(document.activeElement===first||!$('panel').contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!$('panel').contains(document.activeElement))){e.preventDefault();first.focus();}return;}
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)&&e.target.matches('[role="tab"]')){const list=Array.from(e.target.parentElement.querySelectorAll('[role="tab"]')),index=list.indexOf(e.target),next=e.key==='Home'?0:e.key==='End'?list.length-1:(index+(e.key==='ArrowRight'?1:-1)+list.length)%list.length;e.preventDefault();list[next].click();list[next].focus({preventScroll:true});}
},true);
addEventListener('focusin',e=>{if($('overlay').classList.contains('open')&&!$('overlay').contains(e.target))wcFocusMenu();});
function wcMastery(i) { const q = WC.getProgress(i), cap = q.xpNext === 0; const part = q.xpIntoLevel ?? q.xp % 120; return `<div class="wc-mastery"><span>MASTERY <b>${q.level}</b></span><div class="wc-xp"><i style="width:${cap ? 100 : Math.min(100,part / (q.xpNext || 120) * 100)}%"></i></div><small>${cap ? 'MAX LEVEL' : `${part} / ${q.xpNext || 120} XP`}</small></div>`; }
function wcOverview() {
  const k = wcKit(), h = heroes[wcUI.hero];
  return `<div class="wc-overview"><div class="wc-eyebrow">${wcEsc(k.title || 'ZENITH OPERATIVE')}</div><h2>${wcEsc(k.role)}</h2><p class="wc-summary">${wcEsc(k.summary)}</p><div class="wc-stats"><span>${wcIcon('health')}<b>${h.hp}</b><small>HEALTH</small></span><span class="wc-chain-stat">${wcIcon('sword')}<b>${(k.basic.damage||[]).join(" · ")}</b><small>CHAIN DAMAGE</small></span><span>${wcIcon('speed')}<b>${k.nodes.length}</b><small>TREE UPGRADES</small></span></div><div class="wc-traits"><div><span class="wc-trait-icon">${wcIcon(k.basic.icon)}</span><section><small>ATTACK CHAIN</small><h3>${wcEsc(k.basic.name)}</h3><p>${wcEsc(k.basic.description)}</p></section></div><div><span class="wc-trait-icon">${wcIcon(k.passive.icon)}</span><section><small>PASSIVE</small><h3>${wcEsc(k.passive.name)}</h3><p>${wcEsc(k.passive.description)}</p></section></div><div><span class="wc-trait-icon">${wcIcon(k.traversal.icon)}</span><section><small>TRAVERSAL</small><h3>${wcEsc(k.traversal.name)}</h3><p>${wcEsc(k.traversal.description)}</p></section></div></div></div>`;
}
function wcAbilities() {
  const k = wcKit(), items = [...k.skills, k.ultimate], chosen = items[wcUI.ability] || items[0], ult = wcUI.ability === 3, q=WC.getProgress(wcUI.hero), status=ult?null:WC.skillStatus(q.loadout.indexOf(chosen.id),wcUI.hero);
  return `<div class="wc-abilities"><div class="wc-eyebrow">${wcEsc(k.role)} / COMBAT KIT</div><div class="wc-ability-tabs" role="tablist" aria-label="Hero abilities">${items.map((a,i)=>`<button data-ability="${i}" class="${i===wcUI.ability?'selected':''}" role="tab" aria-selected="${i===wcUI.ability}">${wcIcon(a.icon)}<span>${wcEsc(a.name)}</span><small>${i===3?'ULTIMATE':'ACTIVE '+(i+1)}</small></button>`).join('')}</div><article class="wc-ability-detail"><div class="wc-ability-emblem">${wcIcon(chosen.icon)}</div><div><small>${ult?'ULTIMATE ABILITY':'ACTIVE ABILITY '+(wcUI.ability+1)}</small><h2>${wcEsc(chosen.name)}</h2><div class="wc-measures">${ult?'<span>100% ultimate charge</span>':`<span>${status.cost} energy</span><span>${Number((status.cooldown ?? chosen.cooldown).toFixed(1))}s cooldown</span>`}</div><p>${wcEsc(chosen.description)}</p><small class="wc-base-note">Base effect · learned skill-tree bonuses apply</small></div></article><div class="wc-tip">${wcIcon('target')}<span>${ult?'Deal damage to charge your ultimate. The training deck starts fully charged.':'Aim with movement. Abilities target nearby enemies; use the skill tree to improve this kit.'}</span></div><div class="wc-boss-note">${wcEsc(WC.controlNote||'')}</div></div>`;
}
function wcNodeState(n,q) { const rank=q.ranks[n.id]||0, missing=(n.requires||[]).filter(id=>!(q.ranks[id]>0)); return {rank,missing,max:rank>=(n.maxRank||1),available:!missing.length&&q.points>0&&rank<(n.maxRank||1)}; }
function wcTree() {
  const k=wcKit(), q=WC.getProgress(wcUI.hero), branches=[...new Set(k.nodes.map(n=>n.branch))];
  const selected=k.nodes.find(n=>n.id===wcUI.node)||k.nodes[0]; wcUI.node=selected.id;
  const state=wcNodeState(selected,q), requirement=state.missing.map(id=>k.nodes.find(n=>n.id===id)?.name||id).join(', ');
  return `<div class="wc-tree"><div class="wc-tree-top"><div><div class="wc-eyebrow">BUILD YOUR PLAYSTYLE</div><span class="wc-points"><b>${q.points}</b> SKILL POINT${q.points===1?'':'S'} AVAILABLE</span></div><button id="respecTree" class="wc-text-button" aria-label="Reset this hero's skill tree and refund all points">${wcIcon('reset')}<span>RESET</span></button></div><div class="wc-tree-layout"><div class="wc-tree-branches">${branches.map((b,bi)=>`<div class="wc-branch"><div class="wc-branch-label"><small>0${bi+1}</small><span>${wcEsc(b)}</span></div>${k.nodes.filter(n=>n.branch===b).sort((a,b)=>a.tier-b.tier).map((n,ni)=>{const z=wcNodeState(n,q);return `${ni?`<div class="wc-connector ${z.missing.length?'locked':'open'}"></div>`:''}<button data-node="${wcEsc(n.id)}" class="wc-node ${z.rank?'learned':z.missing.length?'locked':z.available?'available':'unspent'} ${selected.id===n.id?'selected':''}" aria-pressed="${selected.id===n.id}" aria-label="${wcEsc(n.name)}, rank ${z.rank} of ${n.maxRank||1}${z.missing.length?', locked':z.available?', upgrade available':''}"><span class="wc-node-shape">${wcIcon(n.icon)}${z.missing.length?`<span class="wc-node-lock">${wcIcon('lock')}</span>`:''}<i>${z.rank}/${n.maxRank||1}</i></span><span class="wc-node-name">${wcEsc(n.name)}</span></button>`;}).join('')}</div>`).join('')}</div><aside class="wc-node-detail"><span class="wc-detail-state">${state.max?'FULLY UPGRADED':state.missing.length?'LOCKED':state.rank?(state.available?'UPGRADE AVAILABLE':'LEARNED'):'SKILL UPGRADE'}</span><div class="wc-detail-icon">${wcIcon(selected.icon)}</div><h3>${wcEsc(selected.name)}</h3><small>RANK ${state.rank} / ${selected.maxRank||1}</small><p>${wcEsc(selected.description)}</p><div class="wc-node-requirement">${state.missing.length?'Requires '+wcEsc(requirement):state.max?'All ranks learned.':q.points?'Cost: 1 skill point':'Earn mastery XP to gain another point.'}</div><button id="unlockNode" class="wc-primary" ${state.available?'':'disabled'}>${wcIcon(state.max?'check':state.missing.length?'lock':'diamond')}<span>${state.max?'MAX RANK':state.missing.length?'LOCKED':q.points?'LEARN RANK '+(state.rank+1):'NO POINTS'}</span></button></aside></div><div class="wc-tree-note">Earn mastery XP from enemies and completed chapters. Reset returns every spent point.</div></div>`;
}
function wcLoadout() {
  const k=wcKit(), q=WC.getProgress(wcUI.hero);
  return `<div class="wc-loadout"><div class="wc-eyebrow">YOUR CONTROLS, YOUR COMBOS</div><h2>Ability loadout</h2><p class="wc-summary">Arrange your three active abilities. Swapping a slot moves its previous ability to the other slot.</p><div class="wc-loadout-slots">${q.loadout.map((id,slot)=>{const a=wcSkill(wcUI.hero,id), status=WC.skillStatus(slot,wcUI.hero);return `<div class="wc-loadout-row"><span class="wc-slot-number">0${slot+1}<kbd>${['Q / 1','2','3'][slot]}</kbd></span><span class="wc-slot-icon">${wcIcon(a.icon)}</span><label><small>ACTIVE SLOT ${slot+1}</small><select data-loadout-slot="${slot}" aria-label="Ability for active slot ${slot+1}">${k.skills.map(s=>`<option value="${wcEsc(s.id)}" ${s.id===id?'selected':''}>${wcEsc(s.name)}</option>`).join('')}</select></label><span class="wc-slot-meta">${status.cost} ENERGY<br>${Number((status.cooldown ?? a.cooldown).toFixed(1))}s COOLDOWN</span></div>`;}).join('')}</div><div class="wc-ultimate-loadout">${wcIcon(k.ultimate.icon)}<div><small>ULTIMATE · R</small><strong>${wcEsc(k.ultimate.name)}</strong></div><span>CHARGES IN COMBAT</span></div><div class="wc-tip">${wcIcon('check')}<span>Each hero keeps their own tree and loadout. Changing slots preserves ability cooldowns.</span></div></div>`;
}
function wcPatchElement(target,source,content=true){
  if(!target||!source)return;
  for(const name of ['class','aria-selected','aria-pressed','aria-label','disabled']){const value=source.getAttribute(name);if(value===null){if(target.hasAttribute(name))target.removeAttribute(name);}else if(target.getAttribute(name)!==value)target.setAttribute(name,value);}
  if(content&&target.innerHTML!==source.innerHTML)target.innerHTML=source.innerHTML;
}
function wcPatchRoster(source,mode){
  const panel=$('panel'),content=$('wcTabContent'),incoming=source.querySelector('#wcTabContent'),scroll=content.scrollTop;
  if(mode==='hero')wcPatchElement(panel.querySelector('.wc-showcase'),source.querySelector('.wc-showcase'));
  panel.querySelectorAll('[data-wc-tab]').forEach(button=>{wcPatchElement(button,source.querySelector('[data-wc-tab="'+button.dataset.wcTab+'"]'));button.tabIndex=button.dataset.wcTab===wcUI.tab?0:-1;});
  panel.querySelector('.wc-hero-stage').classList.toggle('wc-tree-stage',wcUI.tab==='tree');
  if(mode==='hero'||mode==='tab'){content.innerHTML=incoming.innerHTML;content.scrollTop=wcViewScroll.get(wcUI.hero+':'+wcUI.tab)||0;}
  else if(wcUI.tab==='tree'){
    wcPatchElement(content.querySelector('.wc-points'),incoming.querySelector('.wc-points'));
    content.querySelectorAll('[data-node]').forEach(button=>wcPatchElement(button,incoming.querySelector('[data-node="'+button.dataset.node+'"]')));
    const connections=incoming.querySelectorAll('.wc-connector');content.querySelectorAll('.wc-connector').forEach((el,i)=>wcPatchElement(el,connections[i],false));
    wcPatchElement(content.querySelector('.wc-node-detail'),incoming.querySelector('.wc-node-detail'));
  }else if(wcUI.tab==='abilities'){
    content.querySelectorAll('[data-ability]').forEach(button=>wcPatchElement(button,incoming.querySelector('[data-ability="'+button.dataset.ability+'"]'),false));
    for(const selector of ['.wc-ability-detail','.wc-tip','.wc-boss-note'])wcPatchElement(content.querySelector(selector),incoming.querySelector(selector));
  }else if(wcUI.tab==='loadout'){
    content.querySelectorAll('[data-loadout-slot]').forEach(select=>{const next=incoming.querySelector('[data-loadout-slot="'+select.dataset.loadoutSlot+'"]');if(select.value!==next.value)select.value=next.value;const row=select.closest('.wc-loadout-row'),nextRow=next.closest('.wc-loadout-row');for(const selector of ['.wc-slot-icon','.wc-slot-meta'])wcPatchElement(row.querySelector(selector),nextRow.querySelector(selector));});
  }
  panel.querySelectorAll('[data-hero]').forEach(button=>wcPatchElement(button,source.querySelector('[data-hero="'+button.dataset.hero+'"]')));
  wcPatchElement($('deployHero'),source.querySelector('#deployHero'));
  wcPatchElement(panel.querySelector('.wc-mastery'),source.querySelector('.wc-mastery'));
  if(mode!=='hero'&&mode!=='tab')content.scrollTop=scroll;
}
function wcMenuChange(action,fallback){let result;wcMenuChanging=true;try{result=action();}finally{wcMenuChanging=false;}wcRenderHero('state');wcNotice(result?.message||fallback);return result;}
function wcRenderHero(mode='state') {
  const k=wcKit(), q=WC.getProgress(wcUI.hero), views={overview:wcOverview,abilities:wcAbilities,tree:wcTree,loadout:wcLoadout};
  const html=`<header class="wc-menu-header">${wcBack()}<div class="wc-section-title">ZENITH / <strong>HERO ROSTER</strong></div><span class="wc-roster-count">06 <i>OPERATIVES</i></span></header><nav class="wc-tabs" role="tablist" aria-label="Hero details">${[['overview','Overview'],['abilities','Abilities'],['tree','Skill Tree'],['loadout','Loadout']].map(([id,label])=>`<button data-wc-tab="${id}" role="tab" aria-selected="${wcUI.tab===id}" class="${wcUI.tab===id?'selected':''}">${label}${id==='tree'&&q.points?`<i>${q.points}</i>`:''}</button>`).join('')}</nav><div class="wc-hero-stage ${wcUI.tab==='tree'?'wc-tree-stage':''}"><aside class="wc-showcase"><img class="wc-showcase-art" src="${heroPortraits[k.name]}" alt="${wcEsc(k.name)} character portrait"><div class="wc-showcase-fade"></div><div class="wc-hero-code">WC / ${String(wcUI.hero+1).padStart(2,'0')}</div><div class="wc-hero-caption"><span>${wcEsc(k.role)}</span><h1>${wcEsc(k.name)}</h1>${wcMastery(wcUI.hero)}</div></aside><main class="wc-hero-content" id="wcTabContent" role="tabpanel">${views[wcUI.tab]()}</main></div><footer class="wc-roster-footer"><div class="wc-roster-strip" aria-label="Choose a hero to inspect">${WC.kits.map((h,i)=>`<button data-hero="${i}" class="wc-roster-hero ${i===wcUI.hero?'selected':''}" aria-pressed="${i===wcUI.hero}" aria-label="Inspect ${wcEsc(h.name)}${i===save.hero?', active hero':''}" style="--hero-color:${h.color}"><img src="${heroPortraits[h.name]}" alt=""><span>${wcEsc(h.name)}</span>${i===save.hero?'<i class="wc-active-dot" title="Active hero"></i>':''}</button>`).join('')}</div><div class="wc-roster-actions"><button id="tryHero" class="wc-train" title="Try this hero with fully charged abilities at the training deck">${wcIcon('target')}<span>TRAIN</span></button><button id="deployHero" class="wc-primary">${wcIcon('arrow')}<span>${wcUI.hero===save.hero?'RETURN TO FIELD':'DEPLOY HERO'}<small>${wcEsc(k.name)}</small></span></button></div></footer><div id="wcNotice" class="wc-notice ${wcUI.notice?'show':''}" role="status" aria-live="polite">${wcEsc(wcUI.notice)}</div>`;
  const existing=wcUI.screen==='roster'&&$('wcTabContent'),focus=existing?wcFocusKey():null;
  if(existing){const source=document.createElement('template');source.innerHTML=html;wcPatchRoster(source.content,mode);}
  else wcModal(html,'roster');
  $('panel').style.setProperty('--hero-accent',k.color);$('panel').dataset.tab=wcUI.tab;
  $('wcTabContent').setAttribute('aria-label',({overview:'Hero overview',abilities:'Hero abilities',tree:'Hero skill tree',loadout:'Ability loadout'})[wcUI.tab]);
  document.querySelectorAll('[data-wc-tab]').forEach(b=>{b.tabIndex=b.dataset.wcTab===wcUI.tab?0:-1;b.setAttribute('aria-controls','wcTabContent');});
  wcBindBack();
  document.querySelectorAll('[data-hero]').forEach(b=>b.onclick=()=>{const next=+b.dataset.hero;if(next===wcUI.hero)return;wcRememberScroll();wcHeroSelection.set(wcUI.hero,{node:wcUI.node,ability:wcUI.ability});wcUI.hero=next;const remembered=wcHeroSelection.get(next);wcUI.node=remembered?.node||null;wcUI.ability=remembered?.ability||0;wcNotice('');wcRenderHero('hero');});
  document.querySelectorAll('[data-wc-tab]').forEach(b=>b.onclick=()=>{if(wcUI.tab===b.dataset.wcTab)return;wcRememberScroll();wcUI.tab=b.dataset.wcTab;wcNotice('');wcRenderHero('tab');});
  document.querySelectorAll('[data-ability]').forEach(b=>b.onclick=()=>{wcUI.ability=+b.dataset.ability;wcRenderHero('ability');});
  document.querySelectorAll('[data-node]').forEach(b=>b.onclick=()=>{wcUI.node=b.dataset.node;wcNotice('');wcRenderHero('node');});
  document.querySelectorAll('[data-loadout-slot]').forEach(s=>s.onchange=()=>wcMenuChange(()=>WC.equip(wcUI.hero,+s.dataset.loadoutSlot,s.value),'Loadout saved.'));
  if($('unlockNode'))$('unlockNode').onclick=()=>wcMenuChange(()=>WC.unlock(wcUI.hero,wcUI.node),'Upgrade unavailable.');
  if($('respecTree'))$('respecTree').onclick=()=>wcMenuChange(()=>WC.respec(wcUI.hero),'Skill points returned.');
  const modelsReady=()=>{if(rigAssets)return true;wcNotice(rigError?'Character graphics failed. Reload the page.':'Loading character models…');return false;};
  $('deployHero').onclick=()=>{if(!modelsReady())return;wcMenuChanging=true;try{WC.switchHero(wcUI.hero);wcRosterActive=save.hero;close();}finally{wcMenuChanging=false;}say(wcKit(wcUI.hero).name+' ready',1.4);};
  $('tryHero').onclick=()=>{if(!modelsReady())return;wcMenuChanging=true;try{WC.switchHero(wcUI.hero);wcRosterActive=save.hero;close();WC.training();}finally{wcMenuChanging=false;}};
  if(existing)wcRestoreFocus(focus);else{$('wcTabContent').scrollTop=wcViewScroll.get(wcUI.hero+':'+wcUI.tab)||0;wcNotice(wcUI.notice);}
}
heroMenu = function() { if(wcRosterActive!==save.hero){wcUI.hero=save.hero;wcUI.node=null;wcUI.ability=0;wcRosterActive=save.hero;}wcUI.notice='';wcRenderHero(); };
menu = function() {
  const k=WC.kits[save.hero];
  wcModal(`<div class="wc-title-art"><img src="${heroPortraits[k.name]}" alt="${wcEsc(k.name)}"></div><div class="wc-title-shade"></div><header class="wc-title-header"><span>${wcIcon('diamond')} ZENITH INITIATIVE</span><small>HEROES / MASTERY / CAMPAIGN</small></header><section class="wc-title-copy"><div class="wc-eyebrow">ONE WORLD. A THOUSAND FRACTURES.</div><h1>WORLDS<br><span>COLLIDE</span></h1><p>Choose your hero. Master their power.<br>Fight for the worlds between.</p><div class="wc-title-buttons">${wcButton(save.completed.length?'CONTINUE ADVENTURE':'BOARD ZENITH','play','arrow',true)}${checkpoint?wcButton('RESUME CHECKPOINT','continueCheckpoint','reset'):''}<button id="titleRoster" class="wc-secondary">${wcIcon('roster')}<span>EXPLORE HEROES</span></button></div><div id="offline" class="wc-save-note">Drag empty space to look around. Progress saves on this device.</div></section><footer class="wc-title-footer"><span>06 HEROES <i>/</i> 08 CHAPTERS</span><span>LANDSCAPE ACTION RPG <i>·</i> V0.30</span></footer>`,'title');
  $('play').onclick=()=>{if(H>W)return;if(!rigAssets){$('offline').textContent=rigError?'Character graphics failed: '+rigError:'Loading character models…';return;}close();say('Welcome to Zenith. Open HEROES to build your kit, or MAP to choose a chapter.',5);};
  $('titleRoster').onclick=heroMenu;
  if($('continueCheckpoint'))$('continueCheckpoint').onclick=()=>{if(H>W)return;if(!rigAssets){$('offline').textContent='Loading character models…';return;}restoreCheckpoint();};
};
missionMenu = function() {
  wcModal(`<header class="wc-menu-header">${wcBack()}<div class="wc-section-title">ZENITH / <strong>DEPLOYMENT</strong></div><span class="wc-roster-count">${save.completed.length}<i> / 08 COMPLETE</i></span></header><section class="wc-campaign-heading"><div><div class="wc-eyebrow">THE FRACTURE CAMPAIGN</div><h1>Choose your next world.</h1></div><div class="wc-current-hero"><img src="${heroPortraits[hero().name]}" alt=""><span>DEPLOYING AS<strong>${wcEsc(hero().name)}</strong></span></div></section><div class="wc-mission-grid">${missions.map((m,i)=>{const locked=i>=save.unlocked,done=save.completed.includes(i);return `<button data-mission="${i}" class="wc-mission ${locked?'locked':''} ${done?'completed':''}" ${locked?'disabled':''} style="--mission-color:${m.color}"><span class="wc-mission-number">${String(i+1).padStart(2,'0')}</span><span class="wc-mission-info"><small>${wcEsc(m.place)}</small><strong>${wcEsc(m.title)}</strong><em>${locked?'Complete chapter '+i+' to unlock':done?'Replay chapter':wcEsc(m.goal)}</em></span><span class="wc-mission-state">${wcIcon(locked?'lock':done?'check':'arrow')}</span></button>`;}).join('')}</div><footer class="wc-campaign-footer"><span>Completed chapters can be replayed with any hero.</span>${wcButton('RETURN TO ZENITH','home','arrow')}</footer>`,'campaign');
  wcBindBack();document.querySelectorAll('[data-mission]').forEach(b=>b.onclick=()=>start(+b.dataset.mission));$('home').onclick=()=>{hub();close();};
};
pauseMenu = function() {
  const k=WC.kits[save.hero];
  wcModal(`<div class="wc-eyebrow">MISSION PAUSED</div><h1>Take a breath.</h1><div class="wc-pause-hero"><img src="${heroPortraits[k.name]}" alt=""><div><h2>${wcEsc(k.name)}</h2><span>MASTERY ${WC.getProgress(save.hero).level} · ${wcEsc(k.role)}</span></div></div><p>Your campaign progress, hero mastery and loadouts save on this device. Mission checkpoints save after major objectives.</p><div class="wc-pause-buttons">${wcButton('RESUME','resume','arrow',true)}${wcButton('CONTROLS','controlSettings','hand')}${wcButton('HERO ROSTER','pauseRoster','roster')}${wcButton('RETURN TO ZENITH','home','map')}</div><details class="wc-controls-guide"><summary>Keyboard & touch guide</summary><p>Look: drag empty space with a finger or mouse. Reset view: camera button / C. · Move: left stick / WASD. Hold steady to keep your course while looking; steer the stick to use the current view. · Attack: hold ATTACK / Space · Abilities: Q or 1, 2, 3 · Ultimate: R · Dodge: Shift · Jump: hold the right-side Jump button / J to charge, release to jump. Keep moving with the left stick. Daybreak: tap J to hop, hold to fly. · Block: hold F · Interact: E</p></details>`,'pause');
  $('resume').onclick=close;$('controlSettings').onclick=()=>WC.controls?.open();$('pauseRoster').onclick=heroMenu;$('home').onclick=()=>{hub();close();};
};
$('heroes').onclick=heroMenu;$('missions').onclick=missionMenu;$('pause').onclick=pauseMenu;
$('heroes').innerHTML=wcIcon('roster')+'<span>HEROES</span>';$('missions').innerHTML=wcIcon('map')+'<span>MAP</span>';$('pause').innerHTML=wcIcon('pause');$('pause').setAttribute('aria-label','Pause game');
const wcCameraResetButton=document.createElement('button');
wcCameraResetButton.id='cameraReset';wcCameraResetButton.type='button';
wcCameraResetButton.innerHTML=wcIcon('camera');wcCameraResetButton.dataset.manual='false';
wcCameraResetButton.setAttribute('aria-label','Reset camera to automatic view');
wcCameraResetButton.setAttribute('aria-keyshortcuts','C');
wcCameraResetButton.title='Reset view · C. Drag empty space to look around.';
$('topright').insertBefore(wcCameraResetButton,$('pause'));
wcCameraResetButton.onpointerdown=event=>{if(event.button>0||paused||H>W)return;event.preventDefault();wcResetCamera();};
wcCameraResetButton.onclick=event=>{if(wcKeyboardClick(event))wcResetCamera();};
for(const [id,label,icon] of [['skill2','Ability slot 2','bolt'],['skill3','Ability slot 3','star'],['ultimate','Ultimate ability','charge']]){const b=document.createElement('button');b.id=id;b.className='wc-action';b.setAttribute('aria-label',label);$('actions').append(b);}
const wcHudButtons=['special','skill2','skill3'];
const wcBuffLine=document.createElement('div');wcBuffLine.id='wcBuff';wcBuffLine.setAttribute('role','status');$('status').append(wcBuffLine);
function wcControl(id,icon,label,key) {
  const b=$(id);
  const signature=icon+'|'+label+'|'+key;
  if(b.dataset.signature!==signature){b.classList.add('wc-action');b.dataset.signature=signature;b.innerHTML=wcIcon(icon)+`<span class="wc-action-label">${wcEsc(label)}</span><kbd>${wcEsc(key)}</kbd><span class="wc-cooldown" aria-hidden="true"></span>`;b._wcCooldown=b.querySelector('.wc-cooldown');}
  return b;
}
wcControl('attack','sword','ATTACK','SPACE');wcControl('dash','arrow','DODGE','SHIFT');wcControl('guard','shield','BLOCK','F');wcControl('jump','leap','JUMP','J');wcControl('interact','hand','USE','E');
const wcHud={hud:$('hud'),hero:$('hero'),hp:$('hp').parentElement,energy:$('energy').parentElement,progress:$('progressnote'),attack:$('attack'),dash:$('dash'),guard:$('guard'),jump:$('jump'),interact:$('interact'),ultimate:$('ultimate'),skills:wcHudButtons.map($)};
function wcUIText(el,value){const text=String(value??'');if(el&&el.textContent!==text)el.textContent=text;}
function wcUIAttr(el,name,value){const text=String(value);if(el.getAttribute(name)!==text)el.setAttribute(name,text);}
function wcUIClass(el,name,active){if(el.classList.contains(name)!==!!active)el.classList.toggle(name,!!active);}
function wcUIStyle(el,name,value){if(el.style.getPropertyValue(name)!==value)el.style.setProperty(name,value);}
let wcHudHero=-1,wcHudLoadout='',wcHudNext=0;
WC.updateHUD=function(force=false){
  const now=performance.now();if(!force&&now<wcHudNext&&wcHudHero===save.hero)return;wcHudNext=now+100;
  const i=save.hero,k=WC.kits[i],q=WC.getProgress(i),state=WC.getState(i),signature=q.loadout.join('|');
  const pending=WC.getPending?.(),queued=pending?.hero===i?pending:null;
  if(wcHudHero!==i||wcHudLoadout!==signature){wcHudHero=i;wcHudLoadout=signature;wcUIStyle(wcHud.hud,'--hero-accent',k.color);wcControl('attack',k.basic.icon||'sword','ATTACK','SPACE');wcControl('dash',k.controls.dodge.icon,'DODGE','SHIFT');wcControl('guard',k.controls.block.icon,'BLOCK','F');wcUIAttr(wcHud.attack,'title',k.basic.name+' · hold to continue the attack chain');wcUIAttr(wcHud.dash,'title','Dodge · Shift');wcUIAttr(wcHud.guard,'title','Hold to block · F');wcUIAttr(wcHud.guard,'aria-label','Hold to block');wcControl('ultimate',k.ultimate.icon||'charge','ULTIMATE','R');wcUIAttr(wcHud.ultimate,'title',k.ultimate.name);wcHudButtons.forEach((id,slot)=>{const a=wcSkill(i,q.loadout[slot]);wcControl(id,a.icon,a.short||a.name,['Q / 1','2','3'][slot]);});}
  wcHud.skills.forEach((b,slot)=>{const s=WC.skillStatus(slot,i),a=wcSkill(i,q.loadout[slot]),cool=Math.max(0,s.remaining||0),waiting=queued?.kind==='skill'&&queued.slot===slot;wcUIClass(b,'wc-not-ready',!s.ready);wcUIClass(b,'wc-low-energy',cool<=0&&!s.ready);wcUIClass(b,'wc-queued',waiting);wcUIStyle(b,'--cooldown-angle',(Math.min(360,cool/(s.cooldown||a.cooldown||1)*360)).toFixed(1)+'deg');wcUIText(b._wcCooldown,cool>.05?String(Math.ceil(cool)):!s.ready?'ENERGY':'');wcUIAttr(b,'title',a.name+' · '+s.cost+' energy · '+Number((s.cooldown||a.cooldown).toFixed(1))+'s cooldown');wcUIAttr(b,'aria-label',a.name+(waiting?', queued':cool>.05?', '+Math.ceil(cool)+' seconds remaining':!s.ready?', insufficient energy':', ready'));});
  const charge=Math.max(0,Math.min(100,state.charge||0)),u=wcHud.ultimate;wcUIStyle(u,'--ultimate-angle',(charge*3.6).toFixed(1)+'deg');wcUIClass(u,'wc-ultimate-ready',charge>=100);wcUIClass(u,'wc-not-ready',charge<100);wcUIClass(u,'wc-queued',queued?.kind==='ultimate');wcUIClass(wcHud.attack,'wc-queued',queued?.kind==='attack');wcUIText(u._wcCooldown,charge<100?Math.floor(charge)+'%':'');wcUIAttr(u,'aria-label',k.ultimate.name+(queued?.kind==='ultimate'?', queued':', '+Math.floor(charge)+' percent charged'));
  const travel=WC.movement?.snapshot(),profile=WC.movement?.profile(i);
  const jumpLabel=travel?.jumpLabel||profile?.jumpLabel||'JUMP';
  wcControl('jump',k.controls.jump.icon,jumpLabel,'J');wcUIAttr(wcHud.jump,'aria-label',profile?.jumpDescription||jumpLabel);wcUIAttr(wcHud.jump,'title',(profile?.jumpDescription||jumpLabel)+' · J');
  wcUIClass(wcHud.jump,'wc-charging',!!travel?.charging);wcUIStyle(wcHud.jump,'--traversal-charge',String(Math.round((travel?.charge||0)*360))+'deg');
  const dashLabel=profile?.dashLabel||'DODGE';wcControl('dash',k.controls.dodge.icon,dashLabel,'SHIFT');wcUIAttr(wcHud.dash,'aria-label',(profile?.dashDescription||dashLabel));wcUIAttr(wcHud.dash,'title',(profile?.dashDescription||dashLabel)+' · Shift');
  const guardLabel=i===5?'SHIELD':'BLOCK';wcControl('guard',k.controls.block.icon,guardLabel,'F');wcUIAttr(wcHud.guard,'aria-label',i===5?'Hold shield; time a block to counter':'Hold to block');

  const interaction=WC.contextInteraction?.()||{available:false,label:'Use'},useLabel=String(interaction.label||'Use');wcControl('interact','hand',useLabel.toUpperCase(),'E');if(wcHud.interact.hidden===!!interaction.available)wcHud.interact.hidden=!interaction.available;wcUIAttr(wcHud.interact,'aria-label',interaction.targetName?useLabel+' '+interaction.targetName:useLabel);wcUIAttr(wcHud.interact,'title',interaction.prompt||useLabel+' · E');
  wcUIAttr(wcHud.hero,'aria-label',k.name+', mastery '+q.level);wcUIAttr(wcHud.hp,'title',Math.ceil(p.hp)+' / '+hero().hp+' health');wcUIAttr(wcHud.energy,'title',Math.floor(p.energy)+' / 100 energy');
  wcUIText(wcHud.progress,combo?combo+' HIT COMBO':'MASTERY '+q.level+' · '+save.fragments+' SHARDS');wcUIText(wcBuffLine,state.buff);if(wcBuffLine.hidden!==!state.buff)wcBuffLine.hidden=!state.buff;
};
const wcUiDraw=draw;draw=function(){wcUiDraw();WC.updateHUD();};
const wcOldChange=WC.onChange;WC.onChange=function(){if(typeof wcOldChange==='function')wcOldChange();WC.updateHUD(true);if(wcUI.screen==='roster'&&!wcMenuChanging)wcRenderHero('state');};
document.documentElement.dataset.rpgUI='v0.24';
