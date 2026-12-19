# Звуки мобов из ванильного Minecraft: каждый звук — несколько событий из sounds.json игры, у каждого высота (p),
# громкость (v) и задержка в секундах (d). Ничего из файлов игры сюда не копируется — только имена событий,
# поэтому sounds/vanilla.json можно публиковать. Сами .ogg редактор берёт локально из public/vanilla/sounds
# (их копирует tools/extract-vanilla.ps1 из клиента). Запуск: python tools/vanilla_sounds.py
import json, os, sys
L = lambda s, p=1.0, v=1.0, d=0.0: {'s': s, 'p': p, 'v': v, 'd': d}
SC = 'block.sculk_sensor.clicking'; TC = 'entity.warden.tendril_clicks'

def zfam(p):   # общие анимации семейства зомби (вылезает, прыгает, копает, строит) — своя высота у каждого моба
    return {
        'spawn': [L('entity.warden.dig', 1.2 + p * 0.3, 0.7), L('block.sculk.spread', 0.8 + p * 0.2)],
        'emerge': [L('entity.warden.emerge', 1.5 + p * 0.2, 0.6), L('block.rooted_dirt.break', 0.8 + p * 0.1)],
        'jump': [L('entity.zombie.step', 0.7 + p * 0.1), L('block.sculk.step', 0.8 + p * 0.1, 0.7)],
        'mine': [L('block.deepslate.hit', 0.8 + p * 0.1), L('block.deepslate.break', 0.9 + p * 0.1, 0.5, 0.15)],
        'build': [L('block.deepslate_bricks.place', 0.85 + p * 0.1), L('block.sculk.place', 0.9 + p * 0.1, 0.6)],
    }

SOUNDS = {
  'sculk_zombie': {**zfam(0),
    'ambient': [L('entity.zombie.ambient', 0.8), L(TC, 1.2, 0.5)],
    'attack': [L('entity.player.attack.strong', 0.8), L('entity.zombie.ambient', 1.1, 0.6)],
    'hurt': [L('entity.zombie.hurt', 0.8), L('block.sculk.break', 0.9, 0.6)],
    'death': [L('entity.zombie.death', 0.75), L('block.sculk_catalyst.bloom', 0.8, 1, 0.2)]},
  'sculk_bombardier': {**zfam(1),
    'ambient': [L('entity.zombie.ambient', 0.9), L('entity.tnt.primed', 1.6, 0.25)],
    'throw_tnt': [L('entity.witch.throw', 0.6), L('entity.tnt.primed', 1.0, 0.6, 0.1)],
    'attack': [L('entity.zombie.attack_wooden_door', 1.2, 0.5), L('entity.player.attack.strong', 0.85)],
    'melee': [L('entity.player.attack.knockback', 0.8), L('entity.zombie.ambient', 1.3, 0.5)],
    'hurt': [L('entity.zombie.hurt', 0.9), L('block.sculk.break', 1.1, 0.5)],
    'death': [L('entity.zombie.death', 0.8), L('entity.generic.explode', 1.4, 0.4, 0.2)]},
  'sculk_trapper': {**zfam(2),
    'ambient': [L('entity.zombie.ambient', 1.0), L(TC, 1.4, 0.5)],
    'cast_rod': [L('entity.fishing_bobber.throw', 0.7), L('entity.player.attack.sweep', 1.2, 0.5)],
    'reel_in': [L('entity.fishing_bobber.retrieve', 0.6), L('block.chain.place', 0.8, 0.7, 0.2)],
    'attack': [L('entity.player.attack.sweep', 0.8), L('block.chain.hit', 0.9, 0.6)],
    'melee': [L('entity.player.attack.crit', 0.8), L('entity.zombie.ambient', 1.2, 0.5)],
    'hurt': [L('entity.zombie.hurt', 1.0), L('block.chain.break', 0.8, 0.5)],
    'death': [L('entity.zombie.death', 0.9), L('block.chain.fall', 0.7, 1, 0.3)]},
  'sculk_resonator': {**zfam(3),
    'ambient': [L(SC, 0.6), L('entity.zombie.ambient', 0.7, 0.7)],
    'sonic_pulse': [L('entity.warden.sonic_charge', 1.3), L('entity.warden.sonic_boom', 1.5, 0.5, 0.6)],
    'attack': [L('block.amethyst_block.resonate', 0.7), L('entity.player.attack.strong', 0.8, 0.8, 0.1)],
    'melee': [L('block.amethyst_block.hit', 0.6), L('entity.player.attack.knockback', 0.85)],
    'hurt': [L('entity.zombie.hurt', 0.75), L('block.amethyst_cluster.break', 0.9, 0.6)],
    'death': [L('entity.zombie.death', 0.65), L('block.amethyst_block.break', 0.6), L('block.sculk_shrieker.shriek', 1.6, 0.3, 0.3)]},
  'sculk_alchemist': {**zfam(4),
    'ambient': [L('block.brewing_stand.brew', 0.8, 0.5), L('entity.zombie.ambient', 1.1)],
    'throw_potion': [L('entity.splash_potion.throw', 0.7), L('entity.witch.throw', 0.8, 0.7)],
    'mix_potion': [L('item.bottle.fill', 0.8), L('block.brewing_stand.brew', 1.0, 0.7, 0.3)],
    'attack': [L('entity.splash_potion.break', 0.8), L('entity.witch.celebrate', 0.7, 0.5)],
    'melee': [L('entity.player.attack.weak', 0.8), L('item.bottle.empty', 0.7, 0.7)],
    'hurt': [L('entity.witch.hurt', 0.7), L('entity.zombie.hurt', 1.1, 0.4)],
    'death': [L('entity.witch.death', 0.6), L('entity.splash_potion.break', 0.6, 1, 0.3)]},
  'sculk_skeleton': {
    'ambient': [L('entity.skeleton.ambient', 0.8), L(SC, 1.0, 0.4)],
    'aim': [L('entity.warden.sonic_charge', 1.6, 0.5), L('entity.skeleton.ambient', 1.2, 0.4)],
    'charge': [L('block.sculk_shrieker.shriek', 1.8, 0.4), L('block.sculk.charge', 0.8)],
    'fire': [L('entity.skeleton.shoot', 0.7), L('entity.warden.sonic_boom', 1.8, 0.35)],
    'recover': [L('block.sculk.charge', 1.2, 0.7), L('block.bone_block.step', 0.8)],
    'attack': [L('entity.player.attack.knockback', 0.9), L('entity.skeleton.ambient', 1.2, 0.6)],
    'jump': [L('block.bone_block.step', 0.8), L('block.sculk.step', 1.0, 0.6)],
    'hurt': [L('entity.skeleton.hurt', 0.8), L('block.bone_block.break', 0.9, 0.6)],
    'death': [L('entity.skeleton.death', 0.7), L('block.bone_block.fall', 0.7, 1, 0.3)]},
  'sculk_creeper_ears': {
    'ambient': [L(SC, 0.7), L(TC, 0.9, 0.6)],
    'warning': [L('entity.creeper.primed', 0.7), L('entity.warden.listening_angry', 1.3, 0.5)],
    'sprint': [L('entity.warden.step', 1.6), L('block.sculk.step', 1.2, 0.7)],
    'detonate': [L('entity.generic.explode', 0.8), L('block.sculk_shrieker.shriek', 0.7, 0.6)],
    'spawn': [L('block.sculk_catalyst.bloom', 0.7), L('entity.creeper.primed', 1.6, 0.3)],
    'jump': [L('block.sculk.step', 0.8), L('entity.creeper.hurt', 1.5, 0.3)],
    'leap': [L('entity.goat.long_jump', 0.8), L('entity.warden.attack_impact', 1.4, 0.5, 0.25)],
    'hurt': [L('entity.creeper.hurt', 0.8), L('block.sculk.break', 0.8, 0.6)],
    'death': [L('entity.creeper.death', 0.7), L('block.sculk_catalyst.bloom', 0.6, 1, 0.15)]},
  'sculk_enderman': {
    'ambient': [L('entity.enderman.ambient', 0.8), L(TC, 0.8, 0.4)],
    'scream': [L('entity.enderman.scream', 0.8), L('entity.warden.roar', 1.6, 0.4)],
    'alert': [L('entity.enderman.stare', 0.9), L(SC, 1.3, 0.5)],
    'listen': [L('entity.warden.listening', 1.1), L(SC, 0.8, 0.4)],
    'teleport': [L('entity.enderman.teleport', 0.8), L('block.sculk.spread', 1.4, 0.7)],
    'run': [L('entity.warden.step', 1.3), L('entity.enderman.ambient', 1.3, 0.3)],
    'stalk_wait': [L('entity.warden.heartbeat', 1.2, 0.6), L('entity.enderman.ambient', 0.6, 0.3)],
    'stalk_walk': [L('block.sculk.step', 0.9, 0.6), L('entity.warden.nearby_close', 1.4, 0.3)],
    'search': [L('entity.warden.sniff', 1.2), L('entity.enderman.ambient', 1.1, 0.4)],
    'rage': [L('entity.warden.angry', 1.3), L('entity.enderman.scream', 0.6, 0.6)],
    'attack': [L('entity.warden.attack_impact', 1.5), L('entity.enderman.hurt', 1.2, 0.5)],
    'sound_teleport': [L('entity.enderman.teleport', 1.3), L(SC, 1.6, 0.6)],
    'retreat': [L('entity.enderman.teleport', 0.6), L('entity.warden.agitated', 1.4, 0.5)],
    'spawn': [L('entity.warden.emerge', 1.5, 0.6), L('entity.enderman.stare', 0.7, 0.5)],
    'hurt': [L('entity.enderman.hurt', 0.8), L('block.sculk.break', 1.2, 0.5)],
    'death': [L('entity.enderman.death', 0.75), L('block.sculk_catalyst.bloom', 0.9)]},
  'sculk_conduit_spider': {
    'ambient': [L('entity.spider.ambient', 0.8), L('block.conduit.ambient', 1.2, 0.5)],
    'warn': [L('block.conduit.activate', 1.3), L('entity.spider.ambient', 1.2, 0.7)],
    'spring': [L('entity.spider.step', 0.7), L('block.conduit.attack.target', 1.0)],
    'hurt': [L('entity.spider.hurt', 0.8), L('block.conduit.deactivate', 1.5, 0.4)],
    'death': [L('entity.spider.death', 0.7), L('block.conduit.deactivate', 0.8)]},
  'sculk_piglin_brute': {
    'ambient': [L('entity.piglin_brute.ambient', 0.8), L(TC, 1.0, 0.4)],
    'attack': [L('entity.player.attack.strong', 0.7), L('entity.piglin_brute.angry', 0.9, 0.6)],
    'warcry': [L('entity.piglin_brute.angry', 0.7), L('entity.warden.roar', 1.4, 0.5)],
    'spawn': [L('entity.warden.emerge', 1.4, 0.5), L('entity.piglin_brute.ambient', 0.6)],
    'hurt': [L('entity.piglin_brute.hurt', 0.8), L('item.armor.equip_gold', 0.8, 0.6)],
    'death': [L('entity.piglin_brute.death', 0.7), L('item.armor.equip_gold', 0.6, 0.6, 0.3)]},
  'sculk_vex': {
    'ambient': [L('entity.vex.ambient', 0.8), L(SC, 1.5, 0.4)],
    'fly': [L('entity.phantom.flap', 1.6, 0.5), L('entity.vex.ambient', 1.2, 0.3)],
    'attack': [L('entity.vex.charge', 0.8), L('entity.warden.attack_impact', 1.8, 0.4)],
    'hurt': [L('entity.vex.hurt', 0.8), L('block.sculk.break', 1.6, 0.4)],
    'death': [L('entity.vex.death', 0.7), L('block.sculk_shrieker.shriek', 1.9, 0.3)]},
  'sculk_warden_sentinel': {
    'ambient': [L('entity.warden.ambient', 0.8), L('entity.warden.heartbeat', 0.9, 0.7)],
    'emerge': [L('entity.warden.emerge', 0.8), L('block.sculk_catalyst.bloom', 0.6, 0.8, 1.0)],
    'swipe': [L('entity.player.attack.sweep', 0.6), L('entity.warden.attack_impact', 0.8, 1, 0.2)],
    'slam': [L('item.mace.smash_ground_heavy', 0.7), L('entity.warden.attack_impact', 0.6)],
    'sonic': [L('entity.warden.sonic_charge', 0.85), L('entity.warden.sonic_boom', 0.8, 1, 1.6)],
    'exposed': [L('entity.warden.hurt', 1.2), L('entity.warden.heartbeat', 1.5)],
    'enrage': [L('entity.warden.roar', 0.75), L('entity.warden.angry', 0.8, 0.7)],
    'hurt': [L('entity.warden.hurt', 0.85), L(SC, 0.7, 0.4)],
    'death': [L('entity.warden.death', 0.8), L('block.sculk_shrieker.shriek', 0.6, 0.5, 0.4)]},
  'sculk_skeleton_general': {
    'ambient': [L('entity.skeleton.ambient', 0.6), L(SC, 0.9, 0.4)],
    'staff_strike': [L('item.crossbow.loading_end', 0.6), L('item.crossbow.shoot', 0.6, 1, 0.55), L('entity.skeleton.shoot', 0.7, 0.7, 0.6)],
    'banner_slam': [L('item.goat_horn.sound.0', 0.7, 0.5), L('item.mace.smash_ground_heavy', 0.8, 1, 1.25), L('entity.warden.sonic_boom', 1.2, 0.5, 1.25)],
    'jump': [L('item.armor.equip_iron', 0.8), L('block.bone_block.step', 0.7)],
    'hurt': [L('entity.skeleton.hurt', 0.6), L('item.armor.equip_chain', 0.8, 0.7)],
    'death': [L('entity.skeleton.death', 0.55), L('item.armor.equip_gold', 0.6, 0.8, 0.3), L('block.bone_block.fall', 0.6, 1, 0.5)]},
  'sculk_pillager': {
    'ambient': [L('entity.pillager.ambient', 0.8), L(TC, 1.1, 0.4)],
    'aim': [L('item.crossbow.loading_start', 0.8), L('item.crossbow.loading_middle', 0.8, 1, 0.3), L('item.crossbow.loading_end', 0.8, 1, 0.65)],
    'fire': [L('item.crossbow.shoot', 0.8), L('entity.arrow.shoot', 0.6, 0.5)],
    'hurt': [L('entity.pillager.hurt', 0.8), L('item.armor.equip_chain', 0.9, 0.5)],
    'death': [L('entity.pillager.death', 0.75), L('item.armor.equip_gold', 0.7, 0.7, 0.3)]},
  'sculk_vindicator': {
    'ambient': [L('entity.vindicator.ambient', 0.8), L('item.armor.equip_iron', 1.0, 0.3)],
    'charge': [L('entity.vindicator.celebrate', 0.7), L('item.armor.equip_iron', 0.7, 0.7)],
    'dash': [L('entity.warden.step', 1.5), L('item.armor.equip_chain', 0.6, 1, 0.15)],
    'attack': [L('item.axe.strip', 0.8), L('entity.player.attack.strong', 0.7, 1, 0.28), L('item.shield.block', 0.9, 0.5, 0.3)],
    'recover': [L('entity.vindicator.ambient', 1.1, 0.6), L('item.armor.equip_iron', 1.2, 0.4)],
    'hurt': [L('entity.vindicator.hurt', 0.8), L('entity.iron_golem.hurt', 1.6, 0.4)],
    'death': [L('entity.vindicator.death', 0.7), L('entity.iron_golem.death', 1.5, 0.4)]},
  'sculk_evoker': {
    'ambient': [L('entity.evoker.ambient', 0.8), L('block.sculk_catalyst.bloom', 1.4, 0.3)],
    'cast': [L('entity.evoker.prepare_attack', 0.75), L('entity.evoker.cast_spell', 0.7, 1, 1.1), L('entity.evoker_fangs.attack', 0.8, 0.8, 1.2)],
    'summon': [L('entity.evoker.prepare_summon', 0.8), L('entity.vex.charge', 0.9, 0.6, 0.3)],
    'blink': [L('entity.illusioner.mirror_move', 0.8), L('entity.enderman.teleport', 1.4, 0.4)],
    'hurt': [L('entity.evoker.hurt', 0.8), L('block.amethyst_block.hit', 1.2, 0.4)],
    'death': [L('entity.evoker.death', 0.7), L('block.bell.resonate', 0.6, 0.5)]},
  'sculk_ravager': {
    'ambient': [L('entity.ravager.ambient', 0.85), L('entity.warden.heartbeat', 0.8, 0.4)],
    'charge': [L('entity.ravager.roar', 0.8), L('entity.warden.roar', 1.4, 0.3)],
    'dash': [L('entity.ravager.step', 0.8), L('block.chain.fall', 0.8, 0.8, 0.2)],
    'attack': [L('entity.ravager.attack', 0.8), L('entity.player.attack.strong', 0.6, 1, 0.42)],
    'smash': [L('block.stone.break', 0.7), L('entity.generic.explode', 1.6, 0.3)],
    'recover': [L('entity.ravager.stunned', 0.9), L('block.chain.place', 0.9, 0.7)],
    'hurt': [L('entity.ravager.hurt', 0.8), L('item.armor.equip_iron', 0.7, 0.4)],
    'death': [L('entity.ravager.death', 0.75), L('block.anvil.land', 0.6, 0.4, 0.5)]},
  # зверь: та же таблица, что SculkBeastSounds.java плагина; шаги звучат на касании лапы (walk — step, run — run_front и run_rear)
  'sculk_beast': {
    'walk': [L('entity.warden.step', 0.7, 0.9, t) for t in (0, 0.4, 0.8, 1.2)] + [L('block.sculk.step', 0.6, 0.6, t + 0.05) for t in (0, 0.4, 0.8, 1.2)],
    **{n: [L('entity.warden.step', p, 0.9, t) for t in (0, 0.3, 0.6, 0.9)] + [L('block.sculk.step', 0.6, 0.6, t + 0.05) for t in (0, 0.3, 0.6, 0.9)] for n, p in (('turn_left', 0.72), ('turn_right', 0.68))},
    'run': [L('entity.warden.step', 0.55, 1.7, 0.3), L('block.deepslate.hit', 0.6, 0.7, 0.3), L('entity.warden.step', 0.55, 1.7, 0.4), L('block.deepslate.hit', 0.6, 0.7, 0.4),
            L('entity.ravager.step', 0.55, 1.5, 0.7), L('block.sculk.break', 0.6, 0.7, 0.75), L('entity.ravager.step', 0.55, 1.5, 0)],
    'listen': [L('entity.warden.listening', 0.7, 1.6), L('entity.warden.tendril_clicks', 0.6, 1.4, 0.4), L('block.sculk_sensor.clicking', 0.55, 0.8, 1.1)],
    'heard': [L('entity.warden.tendril_clicks', 0.8, 1.5), L('block.sculk_sensor.clicking', 0.75, 0.7, 0.1)],
    'search': [L('entity.warden.sniff', 0.6, 1.6), L('block.sculk_sensor.clicking_stop', 0.6, 0.8, 1.3)],
    'alert': [L('entity.warden.listening_angry', 0.6, 2), L('entity.ravager.ambient', 0.55, 0.8, 0.2)],
    'charge': [L('entity.warden.angry', 0.6, 2.4), L('entity.ravager.roar', 0.55, 0.7, 0.3)],
    'heartbeat': [L('entity.warden.heartbeat', 0.75, 1.5)],
    'roar': [L('entity.warden.agitated', 0.55, 1.6), L('entity.warden.roar', 0.6, 3, 0.7), L('entity.ravager.roar', 0.5, 1.2, 0.9)],
    'step': [L('entity.warden.step', 0.7, 0.9), L('block.sculk.step', 0.6, 0.6, 0.05)],
    'run_front': [L('entity.warden.step', 0.55, 1.7), L('block.deepslate.hit', 0.6, 0.7)],
    'run_rear': [L('entity.ravager.step', 0.55, 1.5), L('block.sculk.break', 0.6, 0.7, 0.05)],
    'run_breath': [L('entity.warden.agitated', 0.7, 1.1)],
    'attack': [L('entity.warden.agitated', 0.8, 1), L('entity.player.attack.sweep', 0.5, 1.5, 0.5), L('entity.warden.attack_impact', 0.6, 1.6, 0.6)],
    'tail_strike': [L('block.bone_block.step', 0.6, 1, 0.2), L('entity.player.attack.sweep', 0.6, 1.8, 0.7), L('entity.warden.attack_impact', 0.8, 1.2, 0.8)],
    'tail_stab': [L('block.bone_block.place', 0.6, 1, 0.3), L('item.trident.throw', 0.5, 1.6, 0.75), L('entity.player.attack.crit', 0.5, 1.4, 0.85)],
    'tail_slam': [L('entity.warden.tendril_clicks', 0.5, 1.2, 0.1), L('item.trident.riptide_1', 0.5, 0.7, 0.65), L('item.mace.smash_ground_heavy', 0.6, 2, 0.9)],
    'tail_spin': [L('entity.warden.agitated', 0.65, 1.4), L('item.trident.riptide_2', 0.55, 1.2, 0.45), L('entity.player.attack.sweep', 0.45, 1.8, 0.8)],
    'tail_rattle': [L('block.bone_block.hit', 1.5, 1.2, 0.5), L('block.bone_block.hit', 1.6, 1.2, 0.7), L('block.bone_block.hit', 1.5, 1.2, 0.9), L('block.bone_block.hit', 1.7, 1.2, 1.1), L('block.bone_block.hit', 1.5, 1.2, 1.3), L('entity.warden.agitated', 0.6, 1, 0.4)],
    'tail_flick': [L('entity.warden.ambient', 0.6, 1), L('block.sculk.step', 0.8, 0.7, 0.9)],
    'shrug': [L('entity.warden.hurt', 0.55, 1.2), L('block.sculk.hit', 0.6, 1, 0.05)],
    'spawn': [L('entity.warden.emerge', 0.65, 2), L('block.rooted_dirt.break', 0.5, 1.2, 0.3)],
    'burrow': [L('entity.warden.dig', 0.65, 2), L('block.sculk.spread', 0.5, 1, 1.2)]},
}
NAMES = {'sculk_zombie': 'Зомби', 'sculk_bombardier': 'Бомбардир', 'sculk_trapper': 'Ловец', 'sculk_resonator': 'Резонатор', 'sculk_alchemist': 'Алхимик',
  'sculk_skeleton': 'Скелет', 'sculk_creeper_ears': 'Крипер', 'sculk_enderman': 'Эндермен', 'sculk_conduit_spider': 'Паук-проводник', 'sculk_piglin_brute': 'Пиглин-громила',
  'sculk_pillager': 'Разбойник', 'sculk_vindicator': 'Поборник', 'sculk_evoker': 'Вызыватель', 'sculk_ravager': 'Разоритель', 'sculk_vex': 'Вредина',
  'sculk_warden_sentinel': 'Страж', 'sculk_skeleton_general': 'Скелет-генерал', 'sculk_beast': 'Варден-зверь'}

if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if len(sys.argv) > 1:   # проверка имён по sounds.json клиента
        events = json.load(open(sys.argv[1], encoding='utf-8'))
        bad = sorted({l['s'] for m in SOUNDS.values() for ls in m.values() for l in ls if l['s'] not in events})
        print('нет в игре:', bad or 'все события есть')
    dup = {}
    for mob, evs in SOUNDS.items():
        for ev, ls in evs.items():
            key = json.dumps(ls, sort_keys=True); dup.setdefault(key, []).append(f'{mob}/{ev}')
    print('повторы:', [v for v in dup.values() if len(v) > 1] or 'нет')
    out = {'about': 'Звуки мобов из Minecraft: события sounds.json игры с высотой p, громкостью v и задержкой d (с). Файлы игры не публикуются.', 'mobs': {m: {'name': NAMES.get(m, m), 'sounds': s} for m, s in SOUNDS.items()}}
    json.dump(out, open(os.path.join(root, 'sounds', 'vanilla.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('событий звуков:', sum(len(v) for v in SOUNDS.values()))
