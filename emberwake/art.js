// Emberwake: painted art. Where a character has art here it replaces their pixel sprite in battles,
// conversations and menus (the siege and keep scenes still use the pixel sprites).
// idle and attack face left (towards the enemy); portrait is a head and shoulders picture.
(function (root) {
'use strict';
root.ART = {
  bram: { idle: 'art/bram_idle.webp', attack: 'art/bram_attack.webp', portrait: 'art/bram_portrait.webp' },
  wren: { idle: 'art/wren_idle.webp', attack: 'art/wren_attack.webp', portrait: 'art/wren_portrait.webp' },
  isolde: { idle: 'art/isolde_idle.webp', attack: 'art/isolde_attack.webp', portrait: 'art/isolde_portrait.webp' },
  hesk: { idle: 'art/hesk_idle.webp', attack: 'art/hesk_attack.webp', portrait: 'art/hesk_portrait.webp' },
  dace: { idle: 'art/dace_idle.webp', attack: 'art/dace_attack.webp', portrait: 'art/dace_portrait.webp' },
  aldric: { idle: 'art/aldric_idle.webp', attack: 'art/aldric_attack.webp', portrait: 'art/aldric_portrait.webp' },
  morwen: { idle: 'art/morwen_idle.webp', attack: 'art/morwen_attack.webp', portrait: 'art/morwen_portrait.webp' },
};
// Battle backgrounds, keyed by area id (or the background key it borrows). Square, ground in the bottom third.
root.ART_BG = {};
for (const k of ['thornwood', 'millroad', 'barrows', 'fenmire', 'tower', 'arena', 'greyfort_keep', 'kingsbridge_town', 'drowned_temple', 'hollow_court', 'stillwater', 'hoarwood', 'lantern_college', 'still_heart']) root.ART_BG[k] = 'art/bg_' + k + '.webp';
// Paintings whose floor sits low: zoomed up from the bottom in battle so everyone stands on it.
root.ART_BG_ZOOM = { lantern_college: 1.4 };
// Enemies and bosses, keyed by enemy id (not sprite: some chapter two bosses borrow a chapter one sprite). Face right.
root.ART_FOE = {};
for (const k of ['old_tusk', 'rook', 'shade', 'drowned', 'hand', 'warden', 'grieve', 'cinder', 'saint', 'vael', 'mother_rime', 'white_stag', 'provost', 'the_hush']) root.ART_FOE[k] = { idle: 'art/boss_' + k + '.webp' };
// Chapter four: the Hush in borrowed faces
for (const [k, v] of [['kept_rook', 'rook'], ['kept_warden', 'warden'], ['kept_vael', 'vael'], ['hush_mask', 'the_hush']]) root.ART_FOE[k] = { idle: 'art/boss_' + v + '.webp' };
for (const k of ['soldier', 'hound', 'acolyte', 'wolf', 'cutthroat', 'archer', 'skeleton', 'wight', 'lurker', 'hag', 'boarling', 'rat', 'briar', 'crows', 'bat', 'slime', 'h_knight', 'h_crossbow', 'cinderling', 'ash_hound', 'deep_lurker', 'court_guard', 'hollow_noble', 'drowned_dead', 'gladiator', 'pitmage', 'shieldbearer', 'beastmaster', 'emberfox', 'rime_villager', 'rime_hound', 'hushmoth', 'hoar_boar', 'rimeguard', 'hush_cantor', 'glacier_slime', 'frost_wight']) root.ART_FOE[k] = { idle: 'art/foe_' + k + '.webp' };
// Sable (the rival): stand-in until his own art arrives (art/boss_sable.webp, npc_sable)
root.ART_FOE.sable = { idle: 'art/boss_sable.webp', scale: 0.62 };
root.ART_FOE.white_wick = { idle: 'art/boss_sable.webp', scale: 0.62 };
// beasts stand lower than a person
root.ART_FOE.wolf.scale = 0.75; root.ART_FOE.hound.scale = 0.75; root.ART_FOE.lurker.scale = 0.85;
Object.assign(root.ART_FOE.boarling, { scale: 0.75 }); Object.assign(root.ART_FOE.rat, { scale: 0.6 }); Object.assign(root.ART_FOE.briar, { scale: 0.8 });
Object.assign(root.ART_FOE.bat, { scale: 0.9 }); Object.assign(root.ART_FOE.cinderling, { scale: 0.7 }); Object.assign(root.ART_FOE.ash_hound, { scale: 0.8 }); Object.assign(root.ART_FOE.deep_lurker, { scale: 0.85 }); Object.assign(root.ART_FOE.emberfox, { scale: 0.7 }); Object.assign(root.ART_FOE.slime, { scale: 0.7 });
Object.assign(root.ART_FOE.rime_hound, { scale: 0.75 }); Object.assign(root.ART_FOE.hushmoth, { scale: 0.8 }); Object.assign(root.ART_FOE.hoar_boar, { scale: 0.75 }); Object.assign(root.ART_FOE.glacier_slime, { scale: 0.7 });
// Evolved creatures: their own painting per form, keyed kind@form (level 8) and kind@form2 (level 16; Elder reuses it).
// Face right like the enemies. Add a kind here when its sheet arrives.
root.ART_EVO = {};
for (const k of ['wolf', 'rat', 'boarling', 'briar', 'crows', 'bat', 'slime', 'emberfox', 'hound', 'lurker'])
  for (const f of ['attack', 'guard', 'support']) for (const n of ['', '2']) root.ART_EVO[k + '@' + f + n] = { idle: 'art/evo_' + k + '_' + f + n + '.webp', scale: (root.ART_FOE[k] || {}).scale };
// The lead: four stages of him, each a full set. ART.hero always points at the stage he's at (setHeroArt).
for (let n = 1; n <= 4; n++) {
  const k = 'hero' + n;
  root.ART[k] = {};
  for (const pose of ['idle', 'attack', 'power', 'hurt', 'portrait', 'eyes']) root.ART[k][pose] = 'art/' + k + '_' + pose + '.webp';
}
root.ART.hero = root.ART.hero1;
// Faces for people who aren't heroes, and later art. Add a name here when its file arrives.
root.ART_EXTRA = ['keep_stage2', 'keep_stage3', 'npc_maud', 'npc_rook', 'npc_tilly', 'npc_hale', 'npc_sable', 'sable_down', 'npc_rime', 'npc_provost', 'npc_hush'];
for (const k of root.ART_EXTRA) root.ART[k] = 'art/' + k + '.webp';
// Wide (16:9) versions used in cinematics when the phone is sideways. Add a name here when its file arrives:
// 'open_cart' looks for art/open_cart_wide.webp; 'thornwood' for art/bg_thornwood_wide.webp.
root.ART_WIDE_LIST = ['open_cart', 'open_ambush', 'open_wreck', 'open_gate', 'thornwood', 'millroad', 'barrows', 'fenmire', 'tower', 'arena', 'greyfort_keep', 'kingsbridge_town', 'drowned_temple', 'hollow_court', 'stillwater', 'hoarwood', 'lantern_college', 'still_heart'];
root.ART_WIDE = {};
for (const k of root.ART_WIDE_LIST) {
  const plain = k.startsWith('open_') ? 'art/' + k + '.webp' : 'art/bg_' + k + '.webp';
  root.ART_WIDE[plain] = plain.replace('.webp', '_wide.webp');
}
root.setHeroArt = n => { root.ART.hero = root.ART['hero' + Math.max(1, Math.min(4, n || 1))]; };
// Scene paintings for cinematics and new screens
for (const k of ['open_cart', 'open_ambush', 'open_wreck', 'open_gate', 'world_map', 'keep_ruined']) root.ART[k] = 'art/' + k + '.webp';
})(this);
