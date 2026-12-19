/* Original ART-001 material study. Only semantic, existing Nightglass surfaces. */
const wcNightglassMaterials = (() => {
 'use strict';
 const baseline = typeof location !== 'undefined' &&
  new URLSearchParams(location.search).has('verify') &&
  new URLSearchParams(location.search).get('artStudy') === 'baseline';
 // Selected after inspecting the 18 actual baseline views from run 50450896815.
 // Warm skin, a darker collar and lifted lavender distinguish existing surfaces.
 // Geometry, shared palette entries and the renderer's color packing stay intact.
 const colors = Object.freeze({
  head:0xd6b092, jaw:0xcba184, ear:0xcfa58a, nose:0xdfba9e,
  'neck-collar':0x171b2c,
  'scarf-root':0xb08eda, 'scarf-middle':0x9b79c4, 'scarf-tip':0xd2b4f0
 });
 function color(hero, surface, fallback) {
  return !baseline && hero === 3 && Object.prototype.hasOwnProperty.call(colors,surface) ? colors[surface] : fallback;
 }
 return Object.freeze({color, profile:()=>baseline?'baseline':'candidate', colors});
})();
if(typeof module !== 'undefined' && module.exports)module.exports=wcNightglassMaterials;
