/* Native completion buttons use the existing menu's pointer and keyboard filter. */
(function () {
 'use strict';
 const api=typeof module!=='undefined'&&module.exports?require('./clear-receipt.js'):globalThis.WCProgression;
 function createCompletionAdapter({getPanel,startChapter,getStorageOK=()=>true,onPresent=()=>{}}) {
  if(typeof getPanel!=='function'||typeof startChapter!=='function')throw TypeError('Completion adapter requires the canonical panel and chapter start');
  const navigation=api.createCompletionNavigation();let serial=0,current=null;
  function invalidate(){navigation.invalidate();current=null;}
  function updateSavingNotice(panel,receipt) {
   // Saving failures are sticky in the engine. Never replace its warning with
   // success or imply that the separate campaign/mastery/checkpoint writes are atomic.
   const unavailable=!receipt.storageOK||getStorageOK()===false;
   const paragraph=Array.from(panel.querySelectorAll('p')).find(p=>/Progress saved locally\.|Local saving unavailable in this browser\./.test(p.textContent));
   if(paragraph){
    paragraph.classList.add('wc-completion-feedback');
    if(unavailable)paragraph.textContent=paragraph.textContent.replace('Progress saved locally.','Local saving unavailable in this browser.');
    paragraph.classList.toggle('wc-save-unavailable',unavailable);
   }
   panel.dataset.saving=unavailable?'unavailable':'available';
  }
  function refresh() {
   if(!current)return null;
   const panel=getPanel();
   if(panel!==current.panel||!panel.contains(current.actions)){invalidate();return null;}
   updateSavingNotice(panel,current.receipt);return current.receipt;
  }
  function present(input) {
   if(input.stage!==0)return null;
   const panel=getPanel(),next=panel?.querySelector('#next'),home=panel?.querySelector('#home');
   if(!next||!home||typeof next.onclick!=='function'||typeof home.onclick!=='function')throw Error('Chapter completion must be presented after canonical finish');
   // One call from canonical finish per clear; refresh never reopens the token.
   invalidate();const receipt=api.createClearReceipt({...input,completionId:++serial,storageOK:input.storageOK!==false&&getStorageOK()!==false});
   const token=navigation.begin(receipt),nextAction=next.onclick,homeAction=home.onclick;
   const doc=panel.ownerDocument,actions=doc.createElement('div');actions.className='wc-completion-actions';
   next.insertAdjacentHTML('beforebegin',api.renderClearReceipt(receipt));
   next.before(actions);actions.append(next);
   const replay=doc.createElement('button');replay.id='replayChapter';replay.className='backbtn';replay.type='button';replay.textContent='Replay chapter';
   actions.append(replay,home);
   next.onclick=function(event){return token.activate('next',()=>nextAction.call(this,event));};
   home.onclick=function(event){return token.activate('station',()=>homeAction.call(this,event));};
   replay.onclick=()=>token.activate('replay',()=>startChapter(receipt.stage));
   current={receipt,panel,actions};panel.dataset.completion=String(receipt.completionId);updateSavingNotice(panel,receipt);onPresent(receipt);return receipt;
  }
  return Object.freeze({present,refresh,invalidate,snapshot:()=>current?Object.freeze({receipt:current.receipt,navigation:navigation.snapshot(),storageOK:current.receipt.storageOK&&getStorageOK()!==false}):null});
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={createCompletionAdapter};
 globalThis.WCProgression=Object.assign(globalThis.WCProgression||{},{createCompletionAdapter});
})();
