/* Verify real cargo pickup/throw messages without changing heavy-object rules. */
const assert=require('node:assert/strict');

module.exports=async function verifyCargoPrompts({page,pass=name=>console.log('CARGO PASS:',name)}){
 const result=await page.evaluate(()=>{
  __wcRPG.shipSetup(0,{deck:'engineering',x:820,y:165,dx:1,dy:0});
  const before=__wcRPG.snapshot(),nearby=__wcRPG.interaction();
  const grabbed=__wcRPG.action('interact').snapshot;
  const carrying=__wcRPG.interaction(),grabMessage=document.querySelector('#message').textContent;
  __wcRPG.advance(.1);__wcRPG.render();const heldPixels=__wcVerifyPixels(),heldPrompt=document.querySelector('#prompt').textContent;
  const thrown=__wcRPG.action('interact').snapshot;
  const throwMessage=document.querySelector('#message').textContent;
  __wcRPG.advance(.1);__wcRPG.render();const throwPixels=__wcVerifyPixels(),afterThrowPrompt=document.querySelector('#prompt').textContent;
  __wcRPG.shipSetup(3,{deck:'engineering',x:820,y:165});
  const otherHero=__wcRPG.interaction();
  return {before,nearby,grabbed,carrying,grabMessage,thrown,throwMessage,otherHero,heldPixels,throwPixels,heldPrompt,afterThrowPrompt};
 });
 assert.equal(result.nearby.available,true);
 assert.equal(result.nearby.prompt,'GRAB · CARGO','Engineering equipment is identified as cargo');
 assert.equal(result.nearby.targetName,'Nearby cargo');
 assert.equal(result.grabbed.carrying,true,'Faultline still picks up the real heavy cargo');
 assert.equal(result.carrying.prompt,'THROW · CARGO');
 assert.equal(result.carrying.targetName,'Carried cargo');
 assert.equal(result.heldPrompt,'THROW · CARGO','The displayed interaction prompt updates after pickup');
 assert.equal(result.grabMessage,'Cargo grabbed · USE to throw');
 assert.equal(result.thrown.carrying,false,'Throw still releases the held object');
 assert(result.thrown.player.throwFx,'Throw still creates the gameplay projectile');
 assert.equal(result.thrown.player.throwFx.shipCargo,true,'Thrown cargo retains its crate renderer');
 assert.equal(result.heldPixels.glError,0,'Held crate renders without a WebGL error');
 assert.equal(result.throwPixels.glError,0,'Thrown crate renders without a WebGL error');
 assert.equal(result.throwMessage,'Cargo throw');
 assert.equal(result.afterThrowPrompt,'','The displayed cargo prompt clears after throwing');
 assert.deepEqual(result.thrown.campaign,result.before.campaign,'Cargo interactions preserve campaign progress');
 assert.equal(result.otherHero.available,false,'Cargo remains a Faultline-only heavy interaction');
 pass('Ship cargo has correct pickup and throw prompts while preserving Faultline heavy-object behavior');
};
