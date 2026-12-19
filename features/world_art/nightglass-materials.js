/* Original ART-001 material study. Only semantic, existing Nightglass surfaces. */
const wcNightglassMaterials = (() => {
 'use strict';
 const baseline = typeof location !== 'undefined' &&
  new URLSearchParams(location.search).has('verify') &&
  new URLSearchParams(location.search).get('artStudy') === 'baseline';
 // Baseline values are retained while the actual before views are captured.
 // The candidate palette is finalized only after those views are inspected.
 const colors = Object.freeze({
  head:0xc59b83, jaw:0xc59b83, ear:0xc59b83, nose:0xc59b83,
  'neck-collar':0x25243c,
  'scarf-root':0x8c67bd, 'scarf-middle':0x76549f, 'scarf-tip':0xb18af2
 });
 function color(hero, surface, fallback) {
  return !baseline && hero === 3 && Object.prototype.hasOwnProperty.call(colors,surface) ? colors[surface] : fallback;
 }
 return Object.freeze({color, profile:()=>baseline?'baseline':'candidate', colors});
})();
if(typeof module !== 'undefined' && module.exports)module.exports=wcNightglassMaterials;
