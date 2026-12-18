/* Original generated skill art. Atlas coordinates are presentation-only; save IDs stay stable. */
WC.art = (() => {
  const files = __WC_ART_MANIFEST__;
  const entries = Object.create(null), loads = Object.create(null);
  function assign(kit, item, slot, category, fallback) {
    const token = 'art:' + kit.id + ':' + slot;
    // Fault Rupture reuses the existing fractured-stone emblem, not the old leap boot.
    const artSlot=kit.id==='faultline'&&category==='active'&&slot===3?12:slot;
    entries[token] = {
      hero: kit.id, slot, category, name: item.name,
      fallback: item.icon || fallback || 'diamond',
      column: artSlot % 4, row: Math.floor(artSlot / 4), sourceSlot:artSlot,
      url: files[kit.id].url
    };
    item.icon = token;
  }
  WC.kits.forEach(kit => {
    assign(kit, kit.basic, 0, 'basic', 'sword');
    kit.skills.forEach((skill, index) => assign(kit, skill, index + 1, 'active'));
    assign(kit, kit.ultimate, 4, 'ultimate');
    assign(kit, kit.passive, 5, 'passive', 'diamond');
    assign(kit, kit.traversal, 6, 'traversal', 'arrow');
    kit.controls = {
      block: {name: 'Block', icon: 'shield'},
      dodge: {name: 'Dodge', icon: 'arrow'},
      jump: {name: kit.id === 'daybreak' ? 'Flight' : 'Jump', icon: 'leap'}
    };
    assign(kit, kit.controls.block, 7, 'block');
    kit.nodes.forEach((node, index) => assign(kit, node, index + 8, 'upgrade'));
    assign(kit, kit.controls.dodge, 14, 'dodge');
    assign(kit, kit.controls.jump, 15, 'jump');
  });
  function load(hero) {
    if (!files[hero]) return Promise.resolve(false);
    const existing = loads[hero];
    if (existing && (existing.state !== 'error' || Date.now() - existing.tried < 10000)) return existing.promise;
    const record = loads[hero] = {state: 'loading', tried: Date.now(), image: new Image()};
    record.promise = new Promise(resolve => {
      const finish = ok => {
        record.state = ok ? 'ready' : 'error';
        document.documentElement.setAttribute('data-wc-art-' + hero, record.state);
        resolve(ok);
      };
      record.image.onload = async () => {
        try {
          if (typeof record.image.decode === 'function') await record.image.decode();
          finish(record.image.naturalWidth === files[hero].width && record.image.naturalHeight === files[hero].height);
        } catch (_) { finish(false); }
      };
      record.image.onerror = () => finish(false);
      record.image.src = files[hero].url;
    });
    return record.promise;
  }
  const api = {
    get: token => entries[token] || null,
    load,
    catalog: () => Object.entries(entries).map(([token, entry]) => ({token, ...entry})),
    status: () => Object.fromEntries(Object.keys(files).map(hero => [hero, {
      state: loads[hero]?.state || 'idle', width: loads[hero]?.image.naturalWidth || 0,
      height: loads[hero]?.image.naturalHeight || 0, url: files[hero].url
    }]))
  };
  load(WC.kits[save.hero].id);
  return api;
})();
