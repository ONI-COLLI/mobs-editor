// Семейство разбойников в стиле генерала: отдельные кости для деталей, чтобы их можно было анимировать.
// Плащ — cloak (не cape…: такое имя BetterModel считает плащом игрока и не рисует), плюмаж/гребень, табард, нимб, знамя.
// Запускать после warden_illager_generals.mjs / warden_ravager_general.mjs:
//   node tools/agent.mjs "library/Мобы/Поборник (анимации).mob.json" --role textures --run styles/examples/warden_raiders_bones.mjs
export default (editor) => editor.batch(() => {
  const find = (l, n) => { for (const b of l) { if (b.name === n) return b; const r = find(b.bones, n); if (r) return r; } return null; };
  const cubeOf = (n) => { let r = null; (function w(l) { l.forEach((b) => { const c = b.cubes.find((x) => x.name === n); if (c) r = c; w(b.bones); }); })(editor.info().bones); return r; };
  const boneOfCube = (n) => { let r = null; (function w(l) { l.forEach((b) => { if (b.cubes.some((x) => x.name === n)) r = b.name; w(b.bones); }); })(editor.info().bones); return r; };
  const mk = (name, parent, origin, cubes) => {
    const have = cubes.filter((c) => cubeOf(c)); if (!have.length) return;
    if (!find(editor.info().bones, name)) editor.addBone({ name, parent, origin });
    for (const c of have) editor.setCube(c, { bone: name });
  };
  const id = editor.info().name;
  if (id === 'sculk_ravager') {
    const pole = cubeOf('banner_pole'), bar = cubeOf('banner_bar'), plume = cubeOf('plume');
    mk('banner_bone', 'body', [pole.from[0] + 0.5, pole.from[1] + 6, pole.from[2] + 0.5], ['banner_pole', 'banner_bar', 'banner_tip']); // знамя качается от крепления у седла
    mk('banner_cloth', 'banner_bone', [bar.from[0] + 1, bar.from[1], bar.from[2] + 0.5], ['banner']);                                  // полотнище — от перекладины
    mk('plume', 'h_head', [0, plume.from[1], plume.from[2] + plume.size[2] / 2], ['plume', 'plume_l', 'plume_r']);
  } else {
    const head = boneOfCube('head'), cape = cubeOf('cape');
    mk('cloak', 'body', [0, cape.from[1] + cape.size[1], cape.from[2] + 0.3], ['cape']);                                            // плащ — от плеч
    if (id === 'sculk_pillager') { const f = cubeOf('hat_feather'); mk('plume', head, f.origin, ['hat_feather', 'hat_feather2', 'hat_feather3']); }
    if (id === 'sculk_vindicator') {
      const c = cubeOf('helmet_crest'), t = cubeOf('tabard');
      mk('crest', head, [0, c.from[1], c.from[2] + c.size[2] / 2], ['helmet_crest', 'helmet_crest_l', 'helmet_crest_r']);
      mk('tabard_bone', 'body', [0, t.from[1] + t.size[1], t.from[2]], ['tabard']);                                                  // табард — от пояса
    }
    if (id === 'sculk_evoker') { const h = cubeOf('halo'); mk('halo_bone', head, [h.from[0] + h.size[0] / 2, h.from[1] + h.size[1] / 2, h.from[2]], ['halo']); } // нимб крутится вокруг центра
  }
  const out = []; (function w(l) { l.forEach((b) => { if (/cloak|plume|crest|tabard_bone|halo_bone|banner/.test(b.name)) out.push(`${b.name} @${b.origin.map((v) => +v.toFixed(2))} [${b.cubes.map((c) => c.name).join(', ')}]`); w(b.bones); }); })(editor.info().bones);
  return out;
});
