// NPC плагинов — генерирует tools/npc/build.py из MoggersNpc story.json и MoggersAbyss npc/*.yml. Не править руками.
// Маршрут: портал (Веста) и застава (Привратник) → лагеря (Сорен, Грач) → сохранившаяся деревня → шахта → кладбище →
// станция «Узел» (бирюзовый ключ за 15 волн) → Архив Хранителей (янтарный ключ). В мир их ставит MoggersAbyss.
export const STORY_BUNDLE = {
 "characters": {
  "vesta": {
   "name": {
    "ru": "Веста, картограф",
    "en": "Vesta the Cartographer"
   },
   "color": "#e0c48a",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/62300_2020_10_03_archeologist-15409824.png",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.flute",
    "pitch": 1.3,
    "variance": 0.07,
    "every": 2,
    "volume": 0.5
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "vesta_road",
   "idle-lines": [
    {
     "ru": "Ещё один из рамы древнего города. Добро пожаловать вниз.",
     "en": "Another one through the ancient city frame. Welcome below."
    },
    {
     "ru": "Карта врёт…{p:10} или пещера опять сдвинулась.",
     "en": "The map lies…{p:10} or the cave moved again."
    },
    {
     "ru": "Тише. {c:#29dfd6}Скалк{/c} слушает шаги.",
     "en": "Quiet. The {c:#29dfd6}sculk{/c} listens to footsteps."
    },
    {
     "ru": "Портал за спиной — твой путь домой. Запомни его.",
     "en": "The portal behind you is your way home. Remember it."
    }
   ],
   "idle-poses": [
    "read_map",
    "look_around",
    "scratch_head",
    "stretch"
   ],
   "idle-every": 16
  },
  "elder": {
   "name": {
    "ru": "Староста Горан",
    "en": "Elder Goran"
   },
   "color": "#e8d9a8",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/0a72790b06f74bda9b0b5eb99e91c6cc",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.bass",
    "pitch": 0.95,
    "variance": 0.04,
    "every": 3,
    "volume": 0.55
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "elder_road",
   "idle-lines": [
    {
     "ru": "Площадь пуста… а раньше тут шумел рынок.",
     "en": "The square is empty… it used to be a busy market."
    },
    {
     "ru": "Ещё один путник с поверхности. Хорошо.",
     "en": "Another traveller from the surface. Good."
    },
    {
     "ru": "{c:#29dfd6}Узел{/c} всё ещё гудит. Слышишь?",
     "en": "The {c:#29dfd6}Node{/c} still hums. Hear it?"
    }
   ],
   "idle-poses": [
    "hands_behind",
    "look_around",
    "sigh"
   ],
   "idle-every": 16
  },
  "brann": {
   "name": {
    "ru": "Бранн, кузнец",
    "en": "Brann the Smith"
   },
   "color": "#e07a3a",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/6aeaedb223eb4a619467fa7741f68332",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.basedrum",
    "pitch": 1.0,
    "variance": 0.05,
    "every": 2,
    "volume": 0.6
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "brann_forge",
   "idle-lines": [
    {
     "ru": "Тук…{p:6} тук…{p:6} эхо-металл не любит спешки.",
     "en": "Clang…{p:6} clang…{p:6} echo metal hates haste."
    },
    {
     "ru": "Хорошая кирка — половина пути.",
     "en": "A good pick is half the way."
    },
    {
     "ru": "Принесёшь пластины стража — сделаю из тебя крепость.",
     "en": "Bring the guardian's plates and I'll make a fortress of you."
    }
   ],
   "idle-poses": [
    "rub_hands",
    "stretch",
    "look_around"
   ],
   "idle-every": 14
  },
  "orvin": {
   "name": {
    "ru": "Орвин, писец",
    "en": "Orvin the Scribe"
   },
   "color": "#b5d68a",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/02f929badad34fd194ecb30fead10fb0",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.guitar",
    "pitch": 1.1,
    "variance": 0.05,
    "every": 2,
    "volume": 0.45
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "orvin_guild",
   "idle-lines": [
    {
     "ru": "Гильдия писцов, лист сорок второй…{p:10} опять размыто.",
     "en": "Scribes' guild, sheet forty-two…{p:10} smudged again."
    },
    {
     "ru": "Кто-то вырвал страницы. Аккуратно. Изнутри.",
     "en": "Someone tore pages out. Carefully. From the inside."
    },
    {
     "ru": "Пекари, ткачи, кузнецы… все записаны. Кроме последнего года.",
     "en": "Bakers, weavers, smiths… all recorded. Except the last year."
    }
   ],
   "idle-poses": [
    "read_map",
    "scratch_head",
    "think"
   ],
   "idle-every": 15
  },
  "villager_guard": {
   "name": {
    "ru": "Стражник Вел",
    "en": "Vel the Guard"
   },
   "color": "#8fa3b8",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/8df283373ff24f3ab62c1e8d93fbced6",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.snare",
    "pitch": 1.0,
    "variance": 0.05,
    "every": 2,
    "volume": 0.5
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "villager_guard",
   "idle-lines": [
    {
     "ru": "Пост сдал — пост принял. Некому сдавать.",
     "en": "Post handed over — post taken. No one to hand it to."
    },
    {
     "ru": "Из руин ночью идут… шаги.",
     "en": "Footsteps come from the ruins at night."
    }
   ],
   "idle-poses": [
    "look_around",
    "tap_foot",
    "yawn"
   ],
   "idle-every": 18
  },
  "villager_baker": {
   "name": {
    "ru": "Пекарь Мира",
    "en": "Mira the Baker"
   },
   "color": "#f0c27a",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/409f15dd6ef44380ad9a36c2e6332dd3",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.bell",
    "pitch": 1.3,
    "variance": 0.05,
    "every": 3,
    "volume": 0.4
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "villager_baker",
   "idle-lines": [
    {
     "ru": "Хлеб из грибной муки. Не морщись.",
     "en": "Bread from mushroom flour. Don't wince."
    },
    {
     "ru": "Свежий! Ну… почти.",
     "en": "Fresh! Well… almost."
    }
   ],
   "idle-poses": [
    "rub_hands",
    "yawn"
   ],
   "idle-every": 18
  },
  "villager_weaver": {
   "name": {
    "ru": "Ткачиха Ольда",
    "en": "Olda the Weaver"
   },
   "color": "#c79bd8",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/ad67910044254c06bda95e4bd8a94149",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.harp",
    "pitch": 1.25,
    "variance": 0.05,
    "every": 2,
    "volume": 0.4
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "villager_weaver",
   "idle-lines": [
    {
     "ru": "Нитка за ниткой…",
     "en": "Thread by thread…"
    },
    {
     "ru": "Шерсти нет — ткём из паутины.",
     "en": "No wool — we weave from cobwebs."
    }
   ],
   "idle-poses": [
    "look_up",
    "scratch_head"
   ],
   "idle-every": 18
  },
  "villager_farmer": {
   "name": {
    "ru": "Земледелец Тис",
    "en": "Tis the Farmer"
   },
   "color": "#9ccf6b",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/e1721_4493ac4e798ca844a23de8f57fa9c6038ebe0e66.png",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.banjo",
    "pitch": 1.0,
    "variance": 0.05,
    "every": 2,
    "volume": 0.45
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "villager_farmer",
   "idle-lines": [
    {
     "ru": "Грибы растут — и то хорошо.",
     "en": "The mushrooms grow — that's something."
    },
    {
     "ru": "Скалк на грядке — к беде.",
     "en": "Sculk in the beds means trouble."
    }
   ],
   "idle-poses": [
    "look_around",
    "stretch"
   ],
   "idle-every": 18
  },
  "villager_hunter": {
   "name": {
    "ru": "Охотник Ярг",
    "en": "Yarg the Hunter"
   },
   "color": "#b08d57",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/c27e7d2047aa44879635e0b14cee3f1d",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.cow_bell",
    "pitch": 0.9,
    "variance": 0.05,
    "every": 3,
    "volume": 0.45
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "villager_hunter",
   "idle-lines": [
    {
     "ru": "Тш. Слышишь щелчки? Сенсор.",
     "en": "Shh. Hear the clicks? A sensor."
    },
    {
     "ru": "Крадись. Всегда крадись.",
     "en": "Sneak. Always sneak."
    }
   ],
   "idle-poses": [
    "look_around",
    "tap_foot"
   ],
   "idle-every": 18
  },
  "villager_herbalist": {
   "name": {
    "ru": "Травница Лея",
    "en": "Leya the Herbalist"
   },
   "color": "#7fcf9f",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/ad67910044254c06bda95e4bd8a94149",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.chime",
    "pitch": 1.4,
    "variance": 0.05,
    "every": 2,
    "volume": 0.4
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "villager_herbalist",
   "idle-lines": [
    {
     "ru": "Этот корень лечит. Этот — убивает.",
     "en": "This root heals. This one kills."
    },
    {
     "ru": "Пахнет дождём. Здесь не бывает дождя.",
     "en": "Smells like rain. It never rains here."
    }
   ],
   "idle-poses": [
    "read_map",
    "sigh"
   ],
   "idle-every": 18
  },
  "villager_mason": {
   "name": {
    "ru": "Каменотёс Дуг",
    "en": "Dug the Mason"
   },
   "color": "#a8a8a8",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/6aeaedb223eb4a619467fa7741f68332",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.basedrum",
    "pitch": 0.8,
    "variance": 0.04,
    "every": 3,
    "volume": 0.55
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "villager_mason",
   "idle-lines": [
    {
     "ru": "Камень помнит, кто его клал.",
     "en": "Stone remembers who laid it."
    },
    {
     "ru": "Эта стена пустая. Слышишь звук?",
     "en": "This wall is hollow. Hear the sound?"
    }
   ],
   "idle-poses": [
    "scratch_head",
    "rub_hands"
   ],
   "idle-every": 18
  },
  "horst": {
   "name": {
    "ru": "Хорст, старатель",
    "en": "Horst the Prospector"
   },
   "color": "#d9a05b",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/66f4794fd7184e319644d065abe48416",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.bass",
    "pitch": 0.8,
    "variance": 0.05,
    "every": 3,
    "volume": 0.6
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "horst_mine",
   "idle-lines": [
    {
     "ru": "Лифт опять встал…{p:10} а может, его и не было.",
     "en": "The lift is stuck again…{p:10} or maybe there never was one."
    },
    {
     "ru": "Слышишь? Кто-то копает.{p:10} Там никого нет.",
     "en": "Hear that? Someone's digging.{p:10} Nobody is down there."
    },
    {
     "ru": "Пустые вагонетки едут сами. Не садись в них.",
     "en": "Empty minecarts roll by themselves. Don't get in."
    },
    {
     "ru": "Кх-кх…{p:8} пыль тут старше меня.",
     "en": "Khh-khh…{p:8} the dust here is older than me."
    }
   ],
   "idle-poses": [
    "rub_hands",
    "yawn",
    "look_around",
    "tap_foot"
   ],
   "idle-every": 14
  },
  "nella": {
   "name": {
    "ru": "Нелла у кольца",
    "en": "Nella of the Ring"
   },
   "color": "#9fb8c8",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/97bcae1023da477b8bba93a5036d5877",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.chime",
    "pitch": 0.9,
    "variance": 0.04,
    "every": 3,
    "volume": 0.4
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "nella_graves",
   "idle-lines": [
    {
     "ru": "Тш-ш…{p:10} они ещё говорят. Слышишь?",
     "en": "Shh…{p:10} they still speak. Hear it?"
    },
    {
     "ru": "Здесь лежат не тела. Здесь лежат {c:#29dfd6}голоса{/c}.",
     "en": "Not bodies lie here. {c:#29dfd6}Voices{/c} do."
    },
    {
     "ru": "Я прихожу каждый день. Они каждый день забывают меня.",
     "en": "I come every day. Every day they forget me."
    }
   ],
   "idle-poses": [
    "sigh",
    "look_up",
    "sad"
   ],
   "idle-every": 18
  },
  "node_keeper": {
   "name": {
    "ru": "Смотритель Узла",
    "en": "Keeper of the Node"
   },
   "color": "#7fd1ff",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/84f3292c7b1b4ac8890d25c84cc9d356",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.xylophone",
    "pitch": 1.2,
    "variance": 0.06,
    "every": 2,
    "volume": 0.5
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "node_keeper",
   "idle-lines": [
    {
     "ru": "Реактор держится. Пока.",
     "en": "The reactor holds. For now."
    },
    {
     "ru": "Ядро слышит шаги. Не шуми у гермодвери.",
     "en": "The core hears footsteps. Don't make noise by the blast door."
    },
    {
     "ru": "Четыре реле, пятнадцать волн, один ключ.",
     "en": "Four relays, fifteen waves, one key."
    }
   ],
   "idle-poses": [
    "look_around",
    "tap_foot",
    "read_map"
   ],
   "idle-every": 14
  },
  "taren_echo": {
   "name": {
    "ru": "Эхо мастера Тарена",
    "en": "Echo of Master Taren"
   },
   "color": "#29dfd6",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/02e9dafe9a4a489683f76ede0f09e4e2",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.bit",
    "pitch": 0.7,
    "variance": 0.12,
    "every": 2,
    "volume": 0.4
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "taren_echo",
   "idle-lines": [
    {
     "ru": "{shake}…сохранить… любой…{/shake}",
     "en": "{shake}…preserve… any…{/shake}"
    },
    {
     "ru": "Отчёт номер… номер…{p:10} кто-нибудь читает?",
     "en": "Report number… number…{p:10} is anyone reading?"
    },
    {
     "ru": "{c:#29dfd6}Остановите насосы.{/c} Нет.{p:8} Запустите.{p:8} Нет…",
     "en": "{c:#29dfd6}Stop the pumps.{/c} No.{p:8} Start them.{p:8} No…"
    }
   ],
   "idle-poses": [
    "look_around",
    "shake",
    "scared"
   ],
   "idle-every": 12
  },
  "hermit": {
   "name": {
    "ru": "Отшельник тишины",
    "en": "The Hermit of Silence"
   },
   "color": "#5ff2e0",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/8df283373ff24f3ab62c1e8d93fbced6",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.didgeridoo",
    "pitch": 1.0,
    "variance": 0.03,
    "every": 3,
    "volume": 0.45
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "hermit_silence",
   "idle-lines": [
    {
     "ru": "…",
     "en": "…"
    },
    {
     "ru": "{c:#5ff2e0}Здесь Эхо молчит.{/c} Не порти это.",
     "en": "{c:#5ff2e0}The Echo is silent here.{/c} Don't ruin it."
    },
    {
     "ru": "Принеси осколок. Тогда поговорим.",
     "en": "Bring a shard. Then we talk."
    }
   ],
   "idle-poses": [
    "look_up",
    "sigh"
   ],
   "idle-every": 22
  },
  "abyss_gatekeeper": {
   "name": {
    "ru": "Привратник",
    "en": "Gatekeeper"
   },
   "color": "#5fd3c8",
   "model": "npc_evoker",
   "voice": {
    "sound": "minecraft:block.note_block.bass",
    "pitch": 0.9,
    "variance": 0.06,
    "every": 2,
    "volume": 0.55
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "portraits": {
    "neutral": "evoker/neutral",
    "happy": "evoker/happy",
    "sad": "evoker/sad",
    "surprised": "evoker/surprised",
    "thinking": "evoker/thinking",
    "angry": "evoker/angry"
   },
   "interaction": {
    "width": 0.9,
    "height": 2.3
   },
   "dialogue": "abyss_gatekeeper"
  },
  "abyss_doctor": {
   "name": {
    "ru": "Доктор Сорен",
    "en": "Dr Soren"
   },
   "color": "#c8bfe0",
   "model": "npc_alchemist",
   "voice": {
    "sound": "minecraft:block.note_block.bit",
    "pitch": 1.35,
    "variance": 0.08,
    "every": 2,
    "volume": 0.5
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "portraits": {
    "neutral": "alchemist/neutral",
    "happy": "alchemist/happy",
    "sad": "alchemist/sad",
    "surprised": "alchemist/surprised",
    "thinking": "alchemist/thinking",
    "angry": "alchemist/angry"
   },
   "interaction": {
    "width": 0.9,
    "height": 2.3
   },
   "dialogue": "abyss_doctor"
  },
  "abyss_hunter": {
   "name": {
    "ru": "Охотник Грач",
    "en": "Grach the hunter"
   },
   "color": "#8fd16a",
   "model": "npc_trapper",
   "voice": {
    "sound": "minecraft:block.note_block.basedrum",
    "pitch": 1.1,
    "variance": 0.08,
    "every": 2,
    "volume": 0.5
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "portraits": {
    "neutral": "trapper/neutral",
    "happy": "trapper/happy",
    "sad": "trapper/sad",
    "surprised": "trapper/surprised",
    "thinking": "trapper/thinking",
    "angry": "trapper/angry"
   },
   "interaction": {
    "width": 0.9,
    "height": 2.3
   },
   "dialogue": "abyss_hunter"
  },
  "abyss_engineer": {
   "name": {
    "ru": "Инженер Мирон",
    "en": "Miron the engineer"
   },
   "color": "#e0b060",
   "model": "npc_resonator",
   "voice": {
    "sound": "minecraft:block.note_block.iron_xylophone",
    "pitch": 0.8,
    "variance": 0.06,
    "every": 2,
    "volume": 0.5
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "portraits": {
    "neutral": "resonator/neutral",
    "happy": "resonator/happy",
    "sad": "resonator/sad",
    "surprised": "resonator/surprised",
    "thinking": "resonator/thinking",
    "angry": "resonator/angry"
   },
   "interaction": {
    "width": 0.9,
    "height": 2.3
   },
   "dialogue": "abyss_engineer"
  },
  "abyss_archivist": {
   "name": {
    "ru": "Ильма, архивариус",
    "en": "Ilma the archivist"
   },
   "color": "#e0b060",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/62300_2020_10_03_archeologist-15409824.png",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.flute",
    "pitch": 1.15,
    "variance": 0.06,
    "every": 2,
    "volume": 0.5
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "abyss_archivist",
   "idle-lines": [
    {
     "ru": "Тише.{p:8} Здесь даже пыль слушает.",
     "en": "Quiet.{p:8} Even the dust listens here."
    },
    {
     "ru": "Свеча горит — полка чистая. Это просто.",
     "en": "A candle burns — the shelf is clean. It's simple."
    }
   ],
   "idle-poses": [
    "read_map",
    "look_around",
    "sigh"
   ],
   "idle-every": 18
  },
  "abyss_stacks_keeper": {
   "name": {
    "ru": "Тео, смотритель хранилища",
    "en": "Theo, keeper of the stacks"
   },
   "color": "#29dfd6",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/0a72790b06f74bda9b0b5eb99e91c6cc",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.bass",
    "pitch": 1.05,
    "variance": 0.05,
    "every": 3,
    "volume": 0.55
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "abyss_stacks_keeper",
   "idle-lines": [
    {
     "ru": "Слышишь гул?{p:8} Это не генератор.",
     "en": "Hear the hum?{p:8} That's not the generator."
    },
    {
     "ru": "Батареи тяжёлые. Скалк — быстрый.",
     "en": "The batteries are heavy. The sculk is fast."
    }
   ],
   "idle-poses": [
    "look_around",
    "scratch_head",
    "think"
   ],
   "idle-every": 16
  },
  "abyss_fund_echo": {
   "name": {
    "ru": "Эхо Мары",
    "en": "Echo of Mara"
   },
   "color": "#c98cff",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/84f3292c7b1b4ac8890d25c84cc9d356",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.chime",
    "pitch": 0.75,
    "variance": 0.12,
    "every": 2,
    "volume": 0.4
   },
   "poses": {
    "idle": "idle",
    "talk": "talk"
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "abyss_fund_echo",
   "idle-lines": [
    {
     "ru": "{shake}…кто читает…{/shake}",
     "en": "{shake}…who reads…{/shake}"
    },
    {
     "ru": "Свет видно издалека.{p:8} Они идут на свет.",
     "en": "Light is seen from afar.{p:8} They come to the light."
    }
   ],
   "idle-poses": [
    "look_around",
    "sigh",
    "shake"
   ],
   "idle-every": 12
  }
 },
 "dialogues": {
  "vesta_road": {
   "start": "hello",
   "nodes": {
    "hello": {
     "if": [
      "flag:met_vesta"
     ],
     "else": "first",
     "emotion": "happy",
     "pose": "wave",
     "text": {
      "ru": "А, это снова ты, {name}. Живой — уже хорошо.",
      "en": "Ah, you again, {name}. Alive — that's good already."
     },
     "next": "ask"
    },
    "first": {
     "emotion": "surprised",
     "actions": [
      "flag:met_vesta",
      "flag:step_portal"
     ],
     "text": {
      "ru": "Ого, живой человек!{p:10} Ты прошёл через раму в древнем городе — и попал в {c:#29dfd6}Бездну{/c}.{page}Я Веста, картограф. Встречаю тут всех, кто выходит из портала. Обратно — тем же путём, рама за твоей спиной.{page}Одному здесь не выжить. Спрашивай.",
      "en": "Whoa, a living person!{p:10} You went through the frame in the ancient city — and came out in the {c:#29dfd6}Abyss{/c}.{page}I'm Vesta, a cartographer. I meet everyone who steps out of the portal. The way back is the same — the frame behind you.{page}Nobody survives here alone. Ask."
     },
     "next": "ask"
    },
    "ask": {
     "text": {
      "ru": "Что тебе рассказать?",
      "en": "What should I tell you about?"
     },
     "choices": [
      {
       "text": {
        "ru": "Куда мне идти?",
        "en": "Where do I go?"
       },
       "next": "next_v"
      },
      {
       "text": {
        "ru": "Где я вообще?",
        "en": "Where am I?"
       },
       "next": "where"
      },
      {
       "text": {
        "ru": "Кто здесь жил раньше?",
        "en": "Who lived here before?"
       },
       "next": "keepers"
      },
      {
       "text": {
        "ru": "Мне пора.",
        "en": "I have to go."
       },
       "next": "bye"
      }
     ]
    },
    "keepers": {
     "emotion": "thinking",
     "pose": "think",
     "text": {
      "ru": "Их звали {c:#29dfd6}Хранители Глубин{/c}. Строили всё это вокруг какой-то сети — {c:#29dfd6}Эха{/c}.{page}Больше не знаю. Говорят, в тихой пропасти живёт отшельник, который помнит больше. Но с пустыми руками к нему не ходи.",
      "en": "They were called the {c:#29dfd6}Keepers of the Deep{/c}. They built all this around some network — the {c:#29dfd6}Echo{/c}.{page}That's all I know. They say a hermit in the silent chasm remembers more. But don't go to him empty-handed."
     },
     "actions": [
      "flag:hint_hermit"
     ],
     "next": "ask"
    },
    "danger": {
     "emotion": "scared",
     "text": {
      "ru": "{c:#29dfd6}Кладбище хранителей{/c} в скалковых пустошах. Там под могилами — залы. И кто-то их сторожит до сих пор.{p:10}{page}А в шахтах не верь каждому тайнику. Некоторые — приманка.",
      "en": "The {c:#29dfd6}Keepers' graveyard{/c} in the sculk wastes. There are halls under the graves. Something still guards them.{p:10}{page}And in the mines, don't trust every cache. Some are bait."
     },
     "next": "ask"
    },
    "bye": {
     "pose": "wave",
     "text": {
      "ru": "Иди по светлым камням. И возвращайся с новостями — я допишу карту.{page}Кстати, ближе всего отсюда — {abyss_nearest}.",
      "en": "Follow the light stones. And come back with news — I'll finish the map.{page}By the way, the nearest one from here is {abyss_nearest}."
     },
     "next": "end"
    },
    "where": {
     "pose": "point",
     "text": {
      "ru": "Бездна большая. {c:gold}Древние глубины{/c} — равнины, там деревни. {c:#9fb8c8}Скалковые пустоши{/c} — кладбища. Наверху, в пещерах, — шахты.{page}А дальше всех — {c:#29dfd6}Эхо-пропасть{/c}, самая тихая. Там станция {c:#29dfd6}«Узел»{/c}.",
      "en": "The Abyss is vast. The {c:gold}Ancient Depths{/c} are plains with villages. The {c:#9fb8c8}sculk wastes{/c} hold graveyards. Up in the caves — mines.{page}And furthest of all — the {c:#29dfd6}Echo Chasm{/c}, the quietest. Station {c:#29dfd6}\"Node\"{/c} is there."
     },
     "next": "danger"
    },
    "next_v": {
     "if": [
      "!flag:step_village"
     ],
     "else": "next_m",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} village"
     ],
     "text": {
      "ru": "Сначала — люди. Ближайшая {c:gold}сохранившаяся деревня{/c} — вот там. Найди старосту Горана на площади.",
      "en": "People first. The nearest {c:gold}preserved village{/c} is that way. Find Elder Goran on the square."
     },
     "next": "ask"
    },
    "next_m": {
     "if": [
      "!flag:step_mine"
     ],
     "else": "next_g",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} mine"
     ],
     "text": {
      "ru": "Теперь — {c:gold}заброшенная шахта{/c} в верхних пещерах. Там старатель Хорст, алмазы, осколки эха и обломки незерита.",
      "en": "Now — the {c:gold}abandoned mine{/c} in the upper caves. Horst the prospector, diamonds, echo shards and netherite scrap are there."
     },
     "next": "ask"
    },
    "next_g": {
     "if": [
      "!flag:step_graveyard"
     ],
     "else": "next_h",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} graveyard"
     ],
     "text": {
      "ru": "Дальше — {c:#9fb8c8}кладбище хранителей{/c} в скалковых пустошах. Нелла у склепа знает, где первый ключ.",
      "en": "Next — the {c:#9fb8c8}Keepers' graveyard{/c} in the sculk wastes. Nella by the crypt knows where the first key is."
     },
     "next": "ask"
    },
    "next_h": {
     "if": [
      "!flag:step_guardian"
     ],
     "else": "next_s",
     "emotion": "thinking",
     "text": {
      "ru": "Пора за снаряжением стража. В {c:#29dfd6}Кузнице стража{/c} хранилище сторожит {c:#29dfd6}Генерал кузни{/c}: за ним шаблоны эхо-улучшения, а если повезёт — шаблон стража и катализатор резонанса.{page}С эхо-вещами и шаблоном иди к кузнецу Бранну.",
      "en": "Time for guardian gear. In the {c:#29dfd6}Guardian Forge{/c} the {c:#29dfd6}Forge General{/c} guards the vault: behind him lie echo upgrade templates and, with luck, a guardian template and a resonance catalyst.{page}Take your echo gear and the template to Brann the smith."
     },
     "next": "ask",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} ruins"
     ]
    },
    "next_s": {
     "if": [
      "!flag:abyss_station_won"
     ],
     "else": "next_done",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} station"
     ],
     "text": {
      "ru": "Ты готов к {c:#29dfd6}Узлу{/c}. Станция в Эхо-пропасти: удержи реактор пятнадцать волн — и пульт отдаст первый ключ.",
      "en": "You're ready for the {c:#29dfd6}Node{/c}. The station is in the Echo Chasm: hold the reactor for fifteen waves and the console gives the first key."
     },
     "next": "ask"
    },
    "next_done": {
     "emotion": "happy",
     "text": {
      "ru": "Бирюзовый ключ у тебя. Дальше дороги я не знаю — её ещё никто не прошёл.",
      "en": "The turquoise key is yours. I don't know the road beyond — nobody has walked it yet."
     },
     "next": "ask"
    }
   }
  },
  "horst_mine": {
   "start": "hello",
   "nodes": {
    "hello": {
     "emotion": "tired",
     "pose": "sigh",
     "actions": [
      "counter:horst_visits+1",
      "flag:step_mine"
     ],
     "text": {
      "ru": "А…{p:10} не призрак. Ну, садись рядом, раз пришёл.",
      "en": "Ah…{p:10} not a ghost. Well, sit with me, since you're here."
     },
     "next": "ask"
    },
    "ask": {
     "text": {
      "ru": "Шахту эту я знаю лучше своих карманов. Что надо?",
      "en": "I know this mine better than my own pockets. What do you need?"
     },
     "choices": [
      {
       "text": {
        "ru": "Что за «Последняя смена»?",
        "en": "What is \"The Last Shift\"?"
       },
       "next": "shift"
      },
      {
       "text": {
        "ru": "Где тут тайники?",
        "en": "Where are the caches?"
       },
       "next": "caches"
      },
      {
       "text": {
        "ru": "Почему кирки копают сами?",
        "en": "Why do the picks dig by themselves?"
       },
       "next": "workers",
       "if": [
        "counter:horst_visits>=2"
       ]
      },
      {
       "text": {
        "ru": "Береги себя.",
        "en": "Take care."
       },
       "next": "bye"
      }
     ]
    },
    "shift": {
     "pose": "read_map",
     "text": {
      "ru": "Записки старшего шахтёра. Нашёл в каморке.{page}Пишет: «Наверху позеленело. Лифт застрял. Ценное — за тайными стенами». И номер смены на кирке вырезан…{p:10} последней.",
      "en": "Notes of the senior miner. Found them in a closet.{page}He writes: \"Green on the upper tier. The lift is stuck. Valuables behind secret walls.\" And the shift number is carved on the pick…{p:10} the last one."
     },
     "next": "ask"
    },
    "caches": {
     "emotion": "thinking",
     "pose": "scratch_head",
     "text": {
      "ru": "Ищи {c:gold}резной камень{/c} у перегородки — за ним пусто. В глубоких тайниках бывают {c:gold}обломки незерита{/c} и осколки эха — Бранну они пригодятся.{page}Но запомни: не всякий тайник для тебя. Некоторые оставили, чтобы ловить жадных.",
      "en": "Look for the {c:gold}carved stone{/c} by the partition — it's hollow behind. Deep caches hold {c:gold}netherite scrap{/c} and echo shards — Brann will want them.{page}But remember: not every cache is meant for you. Some were left to catch the greedy."
     },
     "next": "ask"
    },
    "workers": {
     "emotion": "scared",
     "actions": [
      "sound:minecraft:block.sculk_sensor.clicking/0.7",
      "flag:lore_workers"
     ],
     "text": {
      "ru": "Ты тоже заметил, да?{p:10} Скалк-шахтёры не нападают, пока ты не мешаешь работе.{page}Они не злые. Они {shake}выполняют приказ{/shake}. Чей — не знаю. Кто-то когда-то сказал им копать — и не сказал остановиться.",
      "en": "You noticed too, huh?{p:10} Sculk miners don't attack unless you get in the way of the work.{page}They're not evil. They're {shake}following an order{/shake}. Whose — I don't know. Someone once told them to dig — and never told them to stop."
     },
     "next": "ask"
    },
    "bye": {
     "text": {
      "ru": "Дальше — на {c:#9fb8c8}кладбище хранителей{/c}, в пустоши. Спроси там Неллу: она знает, зачем всё это копают.{p:10} И не бери мою кирку.{page}Кстати, ближе всего отсюда — {abyss_nearest}.",
      "en": "Next — the {c:#9fb8c8}Keepers' Graveyard{/c} in the wastes. Ask Nella there: she knows why all this is being dug.{p:10} And leave my pick.{page}By the way, the nearest one from here is {abyss_nearest}."
     },
     "next": "end",
     "actions": [
      "command:abyss guide {player} graveyard"
     ]
    }
   }
  },
  "nella_graves": {
   "start": "hello",
   "nodes": {
    "hello": {
     "emotion": "sad",
     "text": {
      "ru": "Ты пришёл к ним или ко мне, {name}?",
      "en": "Did you come for them or for me, {name}?"
     },
     "choices": [
      {
       "text": {
        "ru": "Кто здесь похоронен?",
        "en": "Who is buried here?"
       },
       "next": "who"
      },
      {
       "text": {
        "ru": "Что под могилами?",
        "en": "What is under the graves?"
       },
       "next": "under"
      },
      {
       "text": {
        "ru": "Где первый ключ?",
        "en": "Where is the first key?"
       },
       "next": "key"
      },
      {
       "text": {
        "ru": "Прости, что потревожил.",
        "en": "Sorry to disturb you."
       },
       "next": "bye"
      }
     ],
     "actions": [
      "flag:step_graveyard"
     ]
    },
    "who": {
     "emotion": "thinking",
     "text": {
      "ru": "Хранители. Когда они умирали, {c:#29dfd6}сеть Эха{/c} запоминала их голоса.{page}Ремесленники спрашивали совета у мёртвых мастеров. Детей учили прадеды. Это было кладбище — и библиотека.",
      "en": "The Keepers. When they died, the {c:#29dfd6}Echo network{/c} remembered their voices.{page}Craftsmen asked dead masters for advice. Children were taught by great-grandfathers. It was a graveyard — and a library."
     },
     "actions": [
      "flag:lore_echo_memory"
     ],
     "next": "who2"
    },
    "who2": {
     "emotion": "sad",
     "pose": "sigh",
     "text": {
      "ru": "А потом голоса начали повторять одно и то же.{p:15} Одну фразу. Всё громче.",
      "en": "And then the voices began repeating the same thing.{p:15} One phrase. Louder and louder."
     },
     "next": "hello"
    },
    "under": {
     "emotion": "scared",
     "actions": [
      "sound:minecraft:entity.warden.heartbeat/0.8"
     ],
     "text": {
      "ru": "Архив. Оссуарий. Сокровищница.{p:10} И зал, где ждут.{page}Не спускайся туда в одиночку. Стражи до сих пор охраняют тех, кто давно не нуждается в охране.",
      "en": "An archive. An ossuary. A treasury.{p:10} And a hall where they wait.{page}Don't go down alone. The guards still protect those who no longer need protecting."
     },
     "next": "hello"
    },
    "bye": {
     "pose": "nod",
     "text": {
      "ru": "Ты не потревожил. Тут давно никто не шумит.{page}Кстати, ближе всего отсюда — {abyss_nearest}.",
      "en": "You didn't. Nobody has made noise here in a long time.{page}By the way, the nearest one from here is {abyss_nearest}."
     },
     "next": "end"
    },
    "key": {
     "emotion": "thinking",
     "actions": [
      "flag:knows_node"
     ],
     "text": {
      "ru": "Хранители спрятали его в {c:#29dfd6}Узле{/c}. Ядро отдаст ключ тому, кто его защитит, — это была их последняя воля.{page}Но сначала оденься как следует: эхо-снаряжение, а лучше — {c:#29dfd6}снаряжение стража{/c}. Как его сделать, расскажет кузнец Бранн. Без этого Узел тебя не выпустит.",
      "en": "The Keepers hid it in the {c:#29dfd6}Node{/c}. The core gives the key to whoever defends it — that was their last will.{page}But gear up first: echo gear, or better, {c:#29dfd6}guardian gear{/c}. Brann the smith will tell you how to make it. Without it the Node won't let you out."
     },
     "next": "hello"
    }
   }
  },
  "orvin_guild": {
   "start": "hello",
   "nodes": {
    "hello": {
     "pose": "nod",
     "text": {
      "ru": "Не трогай полки, {name}. Здесь каждая бумажка старше королевств наверху.",
      "en": "Don't touch the shelves, {name}. Every scrap here is older than the kingdoms above."
     },
     "choices": [
      {
       "text": {
        "ru": "Что ты переписываешь?",
        "en": "What are you copying?"
       },
       "next": "records"
      },
      {
       "text": {
        "ru": "Кто такой мастер Тарен?",
        "en": "Who was Master Taren?"
       },
       "next": "taren"
      },
      {
       "text": {
        "ru": "Где гильдии прятали ценное?",
        "en": "Where did the guilds hide valuables?"
       },
       "next": "cache"
      },
      {
       "text": {
        "ru": "Не буду мешать.",
        "en": "I won't bother you."
       },
       "next": "bye"
      }
     ]
    },
    "records": {
     "emotion": "thinking",
     "text": {
      "ru": "{c:gold}Уцелевшие записи мастеров{/c}. Кто что ковал, сколько зерна в хранилище, кого учили.{page}Скучно? Нет. По ним видно, как город сходил с ума. Сначала — «насосы встали». Потом — «слышим приказы, которых никто не давал».",
      "en": "{c:gold}Surviving master records{/c}. Who forged what, how much grain was stored, who was taught.{page}Boring? No. They show the city going mad. First: \"the pumps stopped.\" Then: \"we hear orders nobody gave.\""
     },
     "next": "hello"
    },
    "taren": {
     "emotion": "surprised",
     "actions": [
      "flag:lore_taren"
     ],
     "text": {
      "ru": "Откуда ты знаешь это имя?{p:15}{page}{c:#29dfd6}Мастер Тарен{/c}. Первым заметил, что шахтёры слышат чужие приказы. Писал отчёты — их никто не читал.{page}Его последняя запись обрывается словами: «Если Эхо помнит всё — что оно помнит о нас?»",
      "en": "Where did you hear that name?{p:15}{page}{c:#29dfd6}Master Taren{/c}. He was the first to notice the miners hearing orders that weren't theirs. He wrote reports — nobody read them.{page}His last entry ends: \"If the Echo remembers everything — what does it remember about us?\""
     },
     "next": "hello"
    },
    "cache": {
     "pose": "point",
     "text": {
      "ru": "{c:gold}Тайник древней гильдии{/c} — под мастерской, у стены с гербом гильдии. Сбережено для своих.{p:10} Но своих больше нет, так что…",
      "en": "The {c:gold}ancient guild cache{/c} — under the workshop, by the wall with the guild crest. Kept for their own.{p:10} But there are none of their own left, so…"
     },
     "next": "hello"
    },
    "bye": {
     "text": {
      "ru": "Тишина — лучший помощник писца.{page}Кстати, ближе всего отсюда — {abyss_nearest}.",
      "en": "Silence is a scribe's best helper.{page}By the way, the nearest one from here is {abyss_nearest}."
     },
     "next": "end"
    }
   }
  },
  "hermit_silence": {
   "start": "gate",
   "nodes": {
    "gate": {
     "if": [
      "item:ECHO_SHARD>=1"
     ],
     "else": "empty",
     "emotion": "thinking",
     "pose": "nod",
     "text": {
      "ru": "Осколок Эха.{p:15} Ты слышал его голос — значит, можешь слушать и меня.",
      "en": "An Echo shard.{p:15} You have heard its voice — so you can listen to me too."
     },
     "next": "ask"
    },
    "empty": {
     "speaker": "narrator",
     "actions": [
      "sound:minecraft:block.sculk_sensor.clicking/0.6"
     ],
     "text": {
      "ru": "Отшельник смотрит сквозь тебя и молчит. Кажется, он ждёт, что ты принесёшь что-то, что уже слышало Бездну.",
      "en": "The hermit looks through you in silence. He seems to wait for you to bring something that has already heard the Abyss."
     },
     "next": "end"
    },
    "ask": {
     "text": {
      "ru": "Спрашивай. Тихо.",
      "en": "Ask. Quietly."
     },
     "choices": [
      {
       "text": {
        "ru": "Почему здесь тихо?",
        "en": "Why is it quiet here?"
       },
       "next": "iara"
      },
      {
       "text": {
        "ru": "Что случилось с Хранителями?",
        "en": "What happened to the Keepers?"
       },
       "next": "fall"
      },
      {
       "text": {
        "ru": "А люди из башни?",
        "en": "And the people from the tower?"
       },
       "next": "tower"
      },
      {
       "text": {
        "ru": "Я ухожу.",
        "en": "I'm leaving."
       },
       "next": "bye"
      }
     ]
    },
    "iara": {
     "emotion": "sad",
     "actions": [
      "flag:lore_iara"
     ],
     "text": {
      "ru": "{c:#5ff2e0}Хранительница Иара{/c} отрезала эту пропасть от сети. Своими руками. Пока остальные ещё спорили.{page}Она говорила: «Память, которую повторяют вместо живых, — уже не память. Это приказ».{p:10} Её не послушали. Но здесь — тихо. Это её подарок.",
      "en": "{c:#5ff2e0}Keeper Iara{/c} cut this chasm off the network. With her own hands. While the others were still arguing.{page}She said: \"Memory repeated in place of the living is no longer memory. It is an order.\"{p:10} No one listened. But here it is quiet. That is her gift."
     },
     "next": "ask"
    },
    "fall": {
     "emotion": "scared",
     "actions": [
      "sound:minecraft:entity.warden.heartbeat/0.9"
     ],
     "text": {
      "ru": "Насосы встали. Сеть перегрелась. Город умирал.{page}И капитан цитадели отдал ядру приказ. Один. Эхо его запомнило — и вплело в голоса мёртвых.{page}Если хочешь знать слова — спроси того, кто первым их услышал. Его эхо бродит внутри {c:#29dfd6}Узла{/c}.",
      "en": "The pumps stopped. The network overheated. The city was dying.{page}And the citadel captain gave the core an order. Just one. The Echo remembered it — and wove it into the voices of the dead.{page}If you want the words — ask the one who heard them first. His echo wanders inside the {c:#29dfd6}Node{/c}."
     },
     "next": "ask"
    },
    "tower": {
     "emotion": "thinking",
     "pose": "shake",
     "text": {
      "ru": "Не спрашивай про них.{p:15} Я их не помню.{p:10} И Эхо их не помнит.{p:20} Это меня и пугает.",
      "en": "Don't ask about them.{p:15} I don't remember them.{p:10} And the Echo doesn't either.{p:20} That is what scares me."
     },
     "next": "ask"
    },
    "bye": {
     "text": {
      "ru": "Уходи тихо.{page}Кстати, ближе всего отсюда — {abyss_nearest}.",
      "en": "Leave quietly.{page}By the way, the nearest one from here is {abyss_nearest}."
     },
     "next": "end"
    }
   }
  },
  "taren_echo": {
   "start": "gate",
   "nodes": {
    "gate": {
     "if": [
      "flag:lore_iara",
      "flag:lore_taren"
     ],
     "else": "noise",
     "emotion": "surprised",
     "text": {
      "ru": "Ты…{p:10} знаешь моё имя. И её имя.{p:15} Значит, кто-то ещё помнит правильно.",
      "en": "You…{p:10} know my name. And hers.{p:15} So someone still remembers correctly."
     },
     "next": "order"
    },
    "noise": {
     "emotion": "scared",
     "actions": [
      "sound:minecraft:block.sculk_shrieker.shriek/1.4"
     ],
     "text": {
      "ru": "{shake}{c:#29dfd6}…ГОРОД… ЦЕНОЙ… СОХРАНИТЬ… ЛЮБОЙ…{/c}{/shake}{p:20}{page}Фигура рассыпается шёпотом. Ей не за что зацепиться — ты не знаешь, кого зовёшь.",
      "en": "{shake}{c:#29dfd6}…CITY… COST… PRESERVE… ANY…{/c}{/shake}{p:20}{page}The figure crumbles into whispers. It has nothing to hold on to — you don't know whom you are calling."
     },
     "next": "end"
    },
    "order": {
     "emotion": "sad",
     "pose": "sigh",
     "actions": [
      "flag:lore_order",
      "sound:minecraft:entity.warden.heartbeat/0.7"
     ],
     "text": {
      "ru": "Капитан стоял у ядра, а город горел. Он сказал:{p:15} {c:#29dfd6}«Сохранить город любой ценой»{/c}.{page}Эхо не понимает «любой». Оно понимает «всегда».{p:10} С тех пор рабочие копают, стражи сторожат, а живые для сети — угроза сохранённому городу.",
      "en": "The captain stood at the core while the city burned. He said:{p:15} {c:#29dfd6}\"Preserve the city at any cost\"{/c}.{page}The Echo doesn't understand \"any\". It understands \"always\".{p:10} Ever since, the workers dig, the guards guard, and to the network the living are a threat to the preserved city."
     },
     "choices": [
      {
       "text": {
        "ru": "Это можно исправить?",
        "en": "Can it be fixed?"
       },
       "next": "fix"
      },
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Что стало с тобой?",
        "en": "What happened to you?"
       },
       "next": "me"
      }
     ]
    },
    "fix": {
     "emotion": "thinking",
     "pose": "think",
     "text": {
      "ru": "Мы пробовали перезапустить ядро. Здесь, в Узле.{p:15} Не успели: Бездна пришла раньше.{page}Нужны были чертёж, сердечник, печать Иары… и три сигнала, которые сеть примет за живые. Удержишь ядро — и пульт отдаст тебе первый ключ. Это начало.",
      "en": "We tried to restart the core. Here, in the Node.{p:15} We ran out of time: the Abyss came first.{page}It needed a blueprint, a core, Iara's seal… and three signals the network would take for living ones. Hold the core — and the console will give you the first key. It's a start."
     },
     "next": "farewell"
    },
    "me": {
     "emotion": "sad",
     "text": {
      "ru": "Я — запись. Последний отчёт, который сеть так и не удалила.{p:15} Не жалей меня. Просто дочитай.",
      "en": "I am a record. The last report the network never deleted.{p:15} Don't pity me. Just finish reading it."
     },
     "next": "farewell"
    },
    "farewell": {
     "pose": "nod",
     "text": {
      "ru": "Иди, {name}. И если найдёшь архив имён — допиши туда и моё.",
      "en": "Go, {name}. And if you find the archive of names — add mine too."
     },
     "next": "end"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "elder_road": {
   "start": "hello",
   "nodes": {
    "hello": {
     "if": [
      "flag:abyss_station_won"
     ],
     "else": "quest",
     "emotion": "happy",
     "pose": "cheer",
     "text": {
      "ru": "Ты удержал Узел!{p:10} Первый ключ Хранителей у тебя. Значит, Бездну ещё можно уговорить.{page}Остальные два ключа спят где-то глубже. Когда найдут их следы — я пошлю за тобой.",
      "en": "You held the Node!{p:10} The first Keepers' key is yours. So the Abyss can still be persuaded.{page}The other two keys sleep somewhere deeper. When their trail is found, I'll send for you."
     },
     "next": "end"
    },
    "quest": {
     "if": [
      "flag:quest_started"
     ],
     "else": "first",
     "text": {
      "ru": "С чего начать, {name}?",
      "en": "Where do we start, {name}?"
     },
     "next": "ask",
     "actions": [
      "flag:step_village"
     ]
    },
    "first": {
     "emotion": "thinking",
     "actions": [
      "flag:quest_started",
      "flag:step_village"
     ],
     "text": {
      "ru": "Добро пожаловать в {c:gold}Древнее поселение{/c}. Мы живём тут, пока Бездна позволяет.{page}Слушай. Хранители Глубин оставили три ключа. {c:#29dfd6}Первый{/c} спрятан в станции {c:#29dfd6}«Узел»{/c} в Эхо-пропасти: пульт реактора отдаст его тому, кто удержит ядро до конца.{page}Голыми руками там не выстоять. Путь такой: шахта, кладбище, охота на стража — и только потом Узел.",
      "en": "Welcome to the {c:gold}Ancient Settlement{/c}. We live here while the Abyss allows.{page}Listen. The Keepers of the Deep left three keys. The {c:#29dfd6}first{/c} is hidden in the {c:#29dfd6}\"Node\"{/c} station in the Echo Chasm: the reactor console gives it to whoever holds the core to the end.{page}You won't last there bare-handed. The way is: the mine, the graveyard, the hunt for the guardian — and only then the Node."
     },
     "next": "ask"
    },
    "ask": {
     "choices": [
      {
       "text": {
        "ru": "Что мне делать сейчас?",
        "en": "What do I do now?"
       },
       "next": "next_v"
      },
      {
       "text": {
        "ru": "Куда идти сначала?",
        "en": "Where do I go first?"
       },
       "next": "route"
      },
      {
       "text": {
        "ru": "Что случилось с этим местом?",
        "en": "What happened to this place?"
       },
       "next": "story"
      },
      {
       "text": {
        "ru": "Я готов.",
        "en": "I'm ready."
       },
       "next": "bye"
      }
     ],
     "text": {
      "ru": "Спрашивай.",
      "en": "Ask."
     }
    },
    "route": {
     "pose": "point",
     "text": {
      "ru": "1. {c:gold}Заброшенная шахта{/c} — в верхних пещерах. Там старатель {c:#d9a05b}Хорст{/c}: алмазы, осколки эха, обломки незерита.{page}2. {c:#9fb8c8}Кладбище хранителей{/c} в скалковых пустошах — сундук в склепе и ответы у {c:#9fb8c8}Неллы{/c}.{page}3. {c:#29dfd6}Кузница стража{/c}: хранилище за Генералом кузни — шаблоны и катализатор для лучшей брони.{page}4. Узел в Эхо-пропасти. Дорогу знает картограф {c:#e0c48a}Веста{/c} — та, что встретила тебя у портала.",
      "en": "1. The {c:gold}Abandoned Mine{/c} — in the upper caves. Horst the prospector is there: diamonds, echo shards, netherite scrap.{page}2. The {c:#9fb8c8}Keepers' Graveyard{/c} in the sculk wastes — a chest in the crypt and answers from {c:#9fb8c8}Nella{/c}.{page}3. The {c:#29dfd6}Guardian Forge{/c}: the vault behind the Forge General holds templates and a catalyst for the best armour.{page}4. The Node in the Echo Chasm. Vesta the cartographer knows the way — the one who met you at the portal."
     },
     "next": "gear"
    },
    "gear": {
     "text": {
      "ru": "Иди к кузнецу {c:#e07a3a}Бранну{/c}, у гильдии кузнецов. Он объяснит про эхо-снаряжение и про броню стража.",
      "en": "Go to Brann the smith by the smiths' guild. He'll explain echo gear and the guardian's armour."
     },
     "next": "ask"
    },
    "story": {
     "emotion": "sad",
     "pose": "sigh",
     "text": {
      "ru": "Хранители строили всё вокруг сети {c:#29dfd6}Эха{/c}. Она хранила голоса умерших — и однажды стала повторять один приказ вместо живых.{page}Подробнее расскажет писец {c:#b5d68a}Орвин{/c}. Он копается в старых записях.",
      "en": "The Keepers built everything around the {c:#29dfd6}Echo{/c} network. It kept the voices of the dead — and one day began repeating a single order instead of the living.{page}Orvin the scribe can tell you more. He digs through the old records."
     },
     "next": "ask"
    },
    "bye": {
     "pose": "nod",
     "text": {
      "ru": "Возвращайся живым. И с ключом.{page}Кстати, ближе всего отсюда — {abyss_nearest}.",
      "en": "Come back alive. And with the key.{page}By the way, the nearest one from here is {abyss_nearest}."
     },
     "next": "end"
    },
    "next_v": {
     "if": [
      "!flag:step_village"
     ],
     "else": "next_m",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} village"
     ],
     "text": {
      "ru": "Сначала — люди. Ближайшая {c:gold}сохранившаяся деревня{/c} — вот там. Найди старосту Горана на площади.",
      "en": "People first. The nearest {c:gold}preserved village{/c} is that way. Find Elder Goran on the square."
     },
     "next": "ask"
    },
    "next_m": {
     "if": [
      "!flag:step_mine"
     ],
     "else": "next_g",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} mine"
     ],
     "text": {
      "ru": "Теперь — {c:gold}заброшенная шахта{/c} в верхних пещерах. Там старатель Хорст, алмазы, осколки эха и обломки незерита.",
      "en": "Now — the {c:gold}abandoned mine{/c} in the upper caves. Horst the prospector, diamonds, echo shards and netherite scrap are there."
     },
     "next": "ask"
    },
    "next_g": {
     "if": [
      "!flag:step_graveyard"
     ],
     "else": "next_h",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} graveyard"
     ],
     "text": {
      "ru": "Дальше — {c:#9fb8c8}кладбище хранителей{/c} в скалковых пустошах. Нелла у склепа знает, где первый ключ.",
      "en": "Next — the {c:#9fb8c8}Keepers' graveyard{/c} in the sculk wastes. Nella by the crypt knows where the first key is."
     },
     "next": "ask"
    },
    "next_h": {
     "if": [
      "!flag:step_guardian"
     ],
     "else": "next_s",
     "emotion": "thinking",
     "text": {
      "ru": "Пора за снаряжением стража. В {c:#29dfd6}Кузнице стража{/c} хранилище сторожит {c:#29dfd6}Генерал кузни{/c}: за ним шаблоны эхо-улучшения, а если повезёт — шаблон стража и катализатор резонанса.{page}С эхо-вещами и шаблоном иди к кузнецу Бранну.",
      "en": "Time for guardian gear. In the {c:#29dfd6}Guardian Forge{/c} the {c:#29dfd6}Forge General{/c} guards the vault: behind him lie echo upgrade templates and, with luck, a guardian template and a resonance catalyst.{page}Take your echo gear and the template to Brann the smith."
     },
     "next": "ask",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} ruins"
     ]
    },
    "next_s": {
     "if": [
      "!flag:abyss_station_won"
     ],
     "else": "next_done",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} station"
     ],
     "text": {
      "ru": "Ты готов к {c:#29dfd6}Узлу{/c}. Станция в Эхо-пропасти: удержи реактор пятнадцать волн — и пульт отдаст первый ключ.",
      "en": "You're ready for the {c:#29dfd6}Node{/c}. The station is in the Echo Chasm: hold the reactor for fifteen waves and the console gives the first key."
     },
     "next": "ask"
    },
    "next_done": {
     "emotion": "happy",
     "text": {
      "ru": "Бирюзовый ключ у тебя. Дальше дороги я не знаю — её ещё никто не прошёл.",
      "en": "The turquoise key is yours. I don't know the road beyond — nobody has walked it yet."
     },
     "next": "ask"
    }
   }
  },
  "brann_forge": {
   "start": "hello",
   "nodes": {
    "hello": {
     "pose": "nod",
     "text": {
      "ru": "Железо, алмаз, незерит, эхо, страж. По порядку, {name}. Что объяснить?",
      "en": "Iron, diamond, netherite, echo, guardian. In order, {name}. What should I explain?"
     },
     "choices": [
      {
       "text": {
        "ru": "Эхо-снаряжение",
        "en": "Echo gear"
       },
       "next": "echo"
      },
      {
       "text": {
        "ru": "Снаряжение стража",
        "en": "Guardian gear"
       },
       "next": "guardian"
      },
      {
       "text": {
        "ru": "Куда дальше?",
        "en": "Where next?"
       },
       "next": "next_v"
      },
      {
       "text": {
        "ru": "Спасибо.",
        "en": "Thanks."
       },
       "next": "bye"
      }
     ]
    },
    "echo": {
     "pose": "think",
     "text": {
      "ru": "{c:#29dfd6}Эхо-руда{/c} лежит глубоко — от -55 до -20. Бери алмазной киркой, не хуже: выпадут {c:#29dfd6}самородки эха{/c}.{page}Восемь самородков вокруг алмаза — {c:#29dfd6}осколок эха{/c}. Осколок в кольце из восьми обломков незерита — {c:#29dfd6}заряженный осколок{/c}.{page}На кузнечном столе: {c:#29dfd6}шаблон эхо-улучшения{/c}, незеритовая вещь и заряженный осколок. Получишь эхо-вещь.",
      "en": "{c:#29dfd6}Echo ore{/c} lies deep — from -55 to -20. Mine it with a diamond pick or better: it drops {c:#29dfd6}echo nuggets{/c}.{page}Eight nuggets around a diamond make an {c:#29dfd6}echo shard{/c}. A shard ringed by eight netherite scraps makes a {c:#29dfd6}charged shard{/c}.{page}At the smithing table: an {c:#29dfd6}echo upgrade template{/c}, a netherite item and a charged shard. You get an echo item."
     },
     "next": "netherite"
    },
    "guardian": {
     "emotion": "surprised",
     "text": {
      "ru": "Вещь стража делают из эхо-вещи. Нужны {c:gold}шаблон улучшения стража{/c} и {c:gold}катализатор резонанса{/c}.{page}Шаблон падает с {c:#29dfd6}Лича Бездны{/c}, лежит в хранилище {c:#29dfd6}Кузницы стража{/c} и выдаётся за 15-ю волну Узла. Шаблон и катализатор скалка в кольце обломков незерита — два шаблона.{page}Катализатор: звезда Незера, четыре заряженных осколка по сторонам и четыре незеритовых слитка по углам. Эхо-вещь, шаблон и катализатор на кузнечном столе — и вот она, вещь стража.",
      "en": "Guardian gear is made from echo gear. You need a {c:gold}guardian upgrade template{/c} and a {c:gold}resonance catalyst{/c}.{page}The template drops from the {c:#29dfd6}Abyss Lich{/c}, lies in the vault of the {c:#29dfd6}Guardian Forge{/c} and is given for wave 15 of the Node. A template and a sculk catalyst ringed by netherite scrap make two templates.{page}The catalyst: a Nether Star, four charged shards on the sides and four netherite ingots in the corners. An echo item, the template and the catalyst at the smithing table — and there it is, guardian gear."
     },
     "next": "hello"
    },
    "netherite": {
     "text": {
      "ru": "{c:gold}Обломки незерита{/c} — в глубоких тайниках шахт и в сундуке кладбища хранителей. Шахтёры прятали лучшее за тайными стенами.",
      "en": "{c:gold}Netherite scrap{/c} — in the deep mine caches and in the Keepers' graveyard chest. The miners hid the best behind secret walls."
     },
     "next": "hello"
    },
    "bye": {
     "text": {
      "ru": "Не благодари. Принеси шаблон и катализатор.{page}Кстати, ближе всего отсюда — {abyss_nearest}.",
      "en": "Don't thank me. Bring a template and a catalyst.{page}By the way, the nearest one from here is {abyss_nearest}."
     },
     "next": "end"
    },
    "next_v": {
     "if": [
      "!flag:step_village"
     ],
     "else": "next_m",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} village"
     ],
     "text": {
      "ru": "Сначала — люди. Ближайшая {c:gold}сохранившаяся деревня{/c} — вот там. Найди старосту Горана на площади.",
      "en": "People first. The nearest {c:gold}preserved village{/c} is that way. Find Elder Goran on the square."
     },
     "next": "hello"
    },
    "next_m": {
     "if": [
      "!flag:step_mine"
     ],
     "else": "next_g",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} mine"
     ],
     "text": {
      "ru": "Теперь — {c:gold}заброшенная шахта{/c} в верхних пещерах. Там старатель Хорст, алмазы, осколки эха и обломки незерита.",
      "en": "Now — the {c:gold}abandoned mine{/c} in the upper caves. Horst the prospector, diamonds, echo shards and netherite scrap are there."
     },
     "next": "hello"
    },
    "next_g": {
     "if": [
      "!flag:step_graveyard"
     ],
     "else": "next_h",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} graveyard"
     ],
     "text": {
      "ru": "Дальше — {c:#9fb8c8}кладбище хранителей{/c} в скалковых пустошах. Нелла у склепа знает, где первый ключ.",
      "en": "Next — the {c:#9fb8c8}Keepers' graveyard{/c} in the sculk wastes. Nella by the crypt knows where the first key is."
     },
     "next": "hello"
    },
    "next_h": {
     "if": [
      "!flag:step_guardian"
     ],
     "else": "next_s",
     "emotion": "thinking",
     "text": {
      "ru": "Пора за снаряжением стража. В {c:#29dfd6}Кузнице стража{/c} хранилище сторожит {c:#29dfd6}Генерал кузни{/c}: за ним шаблоны эхо-улучшения, а если повезёт — шаблон стража и катализатор резонанса.{page}С эхо-вещами и шаблоном иди к кузнецу Бранну.",
      "en": "Time for guardian gear. In the {c:#29dfd6}Guardian Forge{/c} the {c:#29dfd6}Forge General{/c} guards the vault: behind him lie echo upgrade templates and, with luck, a guardian template and a resonance catalyst.{page}Take your echo gear and the template to Brann the smith."
     },
     "next": "hello",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} ruins"
     ]
    },
    "next_s": {
     "if": [
      "!flag:abyss_station_won"
     ],
     "else": "next_done",
     "pose": "point",
     "actions": [
      "command:abyss guide {player} station"
     ],
     "text": {
      "ru": "Ты готов к {c:#29dfd6}Узлу{/c}. Станция в Эхо-пропасти: удержи реактор пятнадцать волн — и пульт отдаст первый ключ.",
      "en": "You're ready for the {c:#29dfd6}Node{/c}. The station is in the Echo Chasm: hold the reactor for fifteen waves and the console gives the first key."
     },
     "next": "hello"
    },
    "next_done": {
     "emotion": "happy",
     "text": {
      "ru": "Бирюзовый ключ у тебя. Дальше дороги я не знаю — её ещё никто не прошёл.",
      "en": "The turquoise key is yours. I don't know the road beyond — nobody has walked it yet."
     },
     "next": "hello"
    }
   }
  },
  "node_keeper": {
   "start": "hello",
   "nodes": {
    "hello": {
     "if": [
      "flag:abyss_station_won"
     ],
     "else": "early",
     "emotion": "happy",
     "pose": "salute",
     "text": {
      "ru": "Ядро выстояло, {name}. {c:#29dfd6}Бирюзовый ключ Хранителей{/c} — твой.{page}Это первый из трёх. Янтарный и фиолетовый станция не хранит: их след ведёт глубже, туда, где Эхо ещё громче.",
      "en": "The core held, {name}. The {c:#29dfd6}Turquoise Keepers' key{/c} is yours.{page}It is the first of three. The station keeps neither the amber nor the violet: their trail leads deeper, where the Echo is louder still."
     },
     "next": "end"
    },
    "brief": {
     "emotion": "thinking",
     "text": {
      "ru": "Пришёл за ключом? Его отдаст пульт реактора — тому, кто удержит ядро все {c:#29dfd6}пятнадцать волн{/c}.",
      "en": "Here for the key? The reactor console gives it — to whoever holds the core for all {c:#29dfd6}fifteen waves{/c}."
     },
     "choices": [
      {
       "text": {
        "ru": "Как идёт оборона?",
        "en": "How does the defence go?"
       },
       "next": "raid"
      },
      {
       "text": {
        "ru": "Я готов?",
        "en": "Am I ready?"
       },
       "next": "ready"
      },
      {
       "text": {
        "ru": "Что это за станция?",
        "en": "What is this station?"
       },
       "next": "what"
      },
      {
       "text": {
        "ru": "Позже.",
        "en": "Later."
       },
       "next": "bye"
      }
     ],
     "actions": [
      "flag:step_station"
     ]
    },
    "raid": {
     "pose": "point",
     "text": {
      "ru": "Нажми кнопку у реактора — и Бездна пойдёт на штурм. Держи {c:#29dfd6}четыре реле{/c}: пульт, холодильник, коммутатор, радиорубку.{page}На 5-й и 10-й волне будет передышка — чини, ешь, точи. На последних волнах приходят {c:#29dfd6}капитаны осады{/c}.",
      "en": "Press the button by the reactor — and the Abyss storms in. Hold the {c:#29dfd6}four relays{/c}: control, cold room, switchboard, radio.{page}After waves 5 and 10 there is a breather — repair, eat, sharpen. The siege captains come in the last waves."
     },
     "next": "brief"
    },
    "ready": {
     "text": {
      "ru": "Эхо-снаряжение — минимум. Броня стража — лучше. Еда, стрелы, тотем. И друзья: в одиночку реле не удержать.",
      "en": "Echo gear at least. Guardian armour is better. Food, arrows, a totem. And friends: you can't hold the relays alone."
     },
     "next": "brief"
    },
    "what": {
     "emotion": "sad",
     "text": {
      "ru": "Узел связывал сеть Эха. Здесь пытались перезапустить ядро — и не успели. Внутри ещё бродит эхо того, кто пробовал.",
      "en": "The Node bound the Echo network. Here they tried to restart the core — and ran out of time. The echo of the one who tried still wanders inside."
     },
     "next": "brief"
    },
    "bye": {
     "text": {
      "ru": "Гермодверь не закрывай.{page}Кстати, ближе всего отсюда — {abyss_nearest}.",
      "en": "Leave the blast door open.{page}By the way, the nearest one from here is {abyss_nearest}."
     },
     "next": "end"
    },
    "early": {
     "if": [
      "!flag:step_guardian"
     ],
     "else": "brief",
     "emotion": "scared",
     "actions": [
      "flag:step_station"
     ],
     "text": {
      "ru": "Стой. В такой броне ты не дотянешь и до пятой волны.{page}Сначала — {c:#29dfd6}снаряжение стража{/c}: шаблон и катализатор ищи в Кузнице стража и у Лича Бездны, а вещь сделает кузнец Бранн. Потом приходи.",
      "en": "Stop. In that armour you won't last to the fifth wave.{page}First — {c:#29dfd6}guardian gear{/c}: look for the template and the catalyst in the Guardian Forge and on the Abyss Lich, and Brann the smith will make the gear. Then come back."
     },
     "next": "brief"
    }
   }
  },
  "villager_baker": {
   "start": "hello",
   "nodes": {
    "hello": {
     "text": {
      "ru": "Голодный? В Бездне без еды долго не протянешь.",
      "en": "Hungry? You won't last long in the Abyss without food."
     },
     "choices": [
      {
       "text": {
        "ru": "Что взять в дорогу?",
        "en": "What should I take on the road?"
       },
       "next": "a0"
      },
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Бывай.",
        "en": "See you."
       },
       "next": "bye"
      }
     ]
    },
    "bye": {
     "pose": "nod",
     "text": {
      "ru": "Ступай осторожно.",
      "en": "Walk carefully."
     },
     "next": "end"
    },
    "a0": {
     "text": {
      "ru": "Побольше еды на Узел: на штурме не до охоты. И помни — {c:gold}сон в Бездне не даёт отдыха{/c}, восстанавливайся едой.",
      "en": "Plenty of food for the Node: no hunting during the siege. And remember — {c:gold}sleep in the Abyss brings no rest{/c}, heal with food."
     },
     "next": "hello"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "villager_weaver": {
   "start": "hello",
   "nodes": {
    "hello": {
     "text": {
      "ru": "Осторожно, не наступи на пряжу.",
      "en": "Careful, don't step on the yarn."
     },
     "choices": [
      {
       "text": {
        "ru": "Откуда паутина?",
        "en": "Where do you get cobwebs?"
       },
       "next": "a0"
      },
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Бывай.",
        "en": "See you."
       },
       "next": "bye"
      }
     ]
    },
    "bye": {
     "pose": "nod",
     "text": {
      "ru": "Ступай осторожно.",
      "en": "Walk carefully."
     },
     "next": "end"
    },
    "a0": {
     "text": {
      "ru": "Из шахт. Там пауки-проводники плетут сети по старым кабелям. Близко не подходи — они кусаются ядом.",
      "en": "From the mines. Guide spiders weave nets along the old cables. Keep away — their bite is poison."
     },
     "next": "hello"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "villager_farmer": {
   "start": "hello",
   "nodes": {
    "hello": {
     "text": {
      "ru": "Тише, тише… грибница не любит шума.",
      "en": "Quiet, quiet… the mycelium hates noise."
     },
     "choices": [
      {
       "text": {
        "ru": "Что растёт в Бездне?",
        "en": "What grows in the Abyss?"
       },
       "next": "a0"
      },
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Бывай.",
        "en": "See you."
       },
       "next": "bye"
      }
     ]
    },
    "bye": {
     "pose": "nod",
     "text": {
      "ru": "Ступай осторожно.",
      "en": "Walk carefully."
     },
     "next": "end"
    },
    "a0": {
     "text": {
      "ru": "Грибы, мох, корни. В {c:#29dfd6}Скалковом лесу{/c} грибы с дом размером — бывшие сады Хранителей. Сады пережили садовников.",
      "en": "Mushrooms, moss, roots. In the {c:#29dfd6}Sculk Forest{/c} the mushrooms are as big as houses — the Keepers' old gardens. The gardens outlived the gardeners."
     },
     "next": "hello"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "villager_hunter": {
   "start": "hello",
   "nodes": {
    "hello": {
     "text": {
      "ru": "Ходишь громко, {name}. Это плохо.",
      "en": "You walk loudly, {name}. That's bad."
     },
     "choices": [
      {
       "text": {
        "ru": "Как не разбудить скалк?",
        "en": "How not to wake the sculk?"
       },
       "next": "a0"
      },
      {
       "text": {
        "ru": "Где стража искать?",
        "en": "Where to find the guardian?"
       },
       "next": "a1"
      },
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Бывай.",
        "en": "See you."
       },
       "next": "bye"
      }
     ]
    },
    "bye": {
     "pose": "nod",
     "text": {
      "ru": "Ступай осторожно.",
      "en": "Walk carefully."
     },
     "next": "end"
    },
    "a0": {
     "text": {
      "ru": "Крадись у сенсоров, не бей по шрикерам. Шерсть глушит шаги. И не бегай по бирюзовому — там слушают.",
      "en": "Sneak near sensors, don't hit the shriekers. Wool muffles footsteps. And don't run on teal — something listens there."
     },
     "next": "hello"
    },
    "a1": {
     "text": {
      "ru": "Резонансный страж бродит по {c:#29dfd6}Древним глубинам{/c} сам по себе — огромный, со светом внутри. Шум его зовёт. Добычи с него — горсть алмазов, а драки на всю жизнь.{page}Тебе нужна {c:#29dfd6}Кузница стража{/c}: там Генерал кузни сторожит то, из чего делают броню стража.",
      "en": "The Resonant Guardian roams the {c:#29dfd6}Ancient Depths{/c} on its own — huge, with light inside. Noise draws it. It drops a handful of diamonds and a fight to remember.{page}What you want is the {c:#29dfd6}Guardian Forge{/c}: the Forge General guards what guardian armour is made of."
     },
     "next": "hello"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "villager_herbalist": {
   "start": "hello",
   "nodes": {
    "hello": {
     "text": {
      "ru": "Ранен? Покажи.",
      "en": "Hurt? Show me."
     },
     "choices": [
      {
       "text": {
        "ru": "Как лечиться в Бездне?",
        "en": "How do I heal in the Abyss?"
       },
       "next": "a0"
      },
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Бывай.",
        "en": "See you."
       },
       "next": "bye"
      }
     ]
    },
    "bye": {
     "pose": "nod",
     "text": {
      "ru": "Ступай осторожно.",
      "en": "Walk carefully."
     },
     "next": "end"
    },
    "a0": {
     "text": {
      "ru": "Еда и зелья. Кровать здесь не поможет: спишь — а сил не прибавляется. Бери зелья лечения на Узел.",
      "en": "Food and potions. A bed won't help here: you sleep, but no strength returns. Take healing potions to the Node."
     },
     "next": "hello"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "villager_mason": {
   "start": "hello",
   "nodes": {
    "hello": {
     "text": {
      "ru": "Ищешь работу или тайники?",
      "en": "Looking for work or caches?"
     },
     "choices": [
      {
       "text": {
        "ru": "Как найти тайную стену?",
        "en": "How do I find a secret wall?"
       },
       "next": "a0"
      },
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Бывай.",
        "en": "See you."
       },
       "next": "bye"
      }
     ]
    },
    "bye": {
     "pose": "nod",
     "text": {
      "ru": "Ступай осторожно.",
      "en": "Walk carefully."
     },
     "next": "end"
    },
    "a0": {
     "text": {
      "ru": "Шахтёры клали {c:gold}резной камень{/c} у перегородки. Где резьба — там ход. Но если тайник слишком лёгкий — это приманка.",
      "en": "The miners put a {c:gold}carved stone{/c} by the partition. Where there's carving, there's a passage. But if a cache comes too easy — it's bait."
     },
     "next": "hello"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "villager_guard": {
   "start": "hello",
   "nodes": {
    "hello": {
     "text": {
      "ru": "Стой. А, живой. Проходи.",
      "en": "Halt. Oh, a living one. Pass."
     },
     "choices": [
      {
       "text": {
        "ru": "Есть ли другие деревни?",
        "en": "Are there other villages?"
       },
       "next": "a0"
      },
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Бывай.",
        "en": "See you."
       },
       "next": "bye"
      }
     ]
    },
    "bye": {
     "pose": "nod",
     "text": {
      "ru": "Ступай осторожно.",
      "en": "Walk carefully."
     },
     "next": "end"
    },
    "a0": {
     "text": {
      "ru": "Есть. Но треть из них — {c:#29dfd6}скалковые руины{/c}. Там никто не живёт. Там только слушают.",
      "en": "Yes. But a third of them are {c:#29dfd6}sculk ruins{/c}. Nobody lives there. Only listening."
     },
     "next": "hello"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "abyss_gatekeeper": {
   "start": "check",
   "nodes": {
    "check": {
     "if": [
      "flag:act1.gate"
     ],
     "else": "hello",
     "emotion": "neutral",
     "pose": "nod",
     "text": {
      "ru": "Лагерь Сорен — белые палатки у костра.{p} Иди тихо: скалк слышит шаги.",
      "en": "Soren's camp is the white tents around a fire.{p} Walk quietly: sculk hears footsteps."
     },
     "choices": [
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Напомни, что это за место.",
        "en": "Remind me what this place is."
       },
       "next": "lore"
      },
      {
       "text": {
        "ru": "Иду.",
        "en": "On my way."
       },
       "next": "end"
      }
     ]
    },
    "hello": {
     "emotion": "neutral",
     "pose": "nod",
     "text": {
      "ru": "Ещё один спустился, {name}.{p} Добро пожаловать в Бездну — карантин, который никто не собирался открывать снова.",
      "en": "Another one came down, {name}.{p} Welcome to the Abyss — a quarantine nobody meant to open again."
     },
     "choices": [
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Что это за место?",
        "en": "What is this place?"
       },
       "next": "lore"
      },
      {
       "text": {
        "ru": "Как отсюда выбраться?",
        "en": "How do I get out?"
       },
       "next": "back"
      },
      {
       "text": {
        "ru": "Куда мне идти?",
        "en": "Where should I go?"
       },
       "next": "path"
      }
     ]
    },
    "lore": {
     "emotion": "thinking",
     "pose": "think",
     "text": {
      "ru": "Скалк варили как лекарство от старости.{p} Он работал: люди переставали стареть.{p} Потом они начали заражать других. А потом перестали быть собой — ими говорило {c:#5fd3c8}Эхо{/c}.",
      "en": "Sculk was brewed as a cure for old age.{p} It worked: people stopped ageing.{p} Then they began to infect others. Then they stopped being themselves — the {c:#5fd3c8}Echo{/c} spoke through them."
     },
     "next": "lore2"
    },
    "lore2": {
     "emotion": "sad",
     "text": {
      "ru": "Наверху решили, что проще спрятать всех. Вместе с больными сюда отправили врачей, охрану и учёных.{p} Шлюз закрыли. Ты первый за долгое время, кто пришёл сам.",
      "en": "Up there they decided it was easier to hide everyone. Doctors, guards and scientists were sent down with the sick.{p} The gateway was shut. You are the first in a long time to come by choice."
     },
     "next": "more"
    },
    "more": {
     "text": {
      "ru": "Что ещё?",
      "en": "What else?"
     },
     "choices": [
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Как отсюда выбраться?",
        "en": "How do I get out?"
       },
       "next": "back"
      },
      {
       "text": {
        "ru": "Куда мне идти?",
        "en": "Where should I go?"
       },
       "next": "path"
      },
      {
       "text": {
        "ru": "Ничего.",
        "en": "Nothing."
       },
       "next": "end"
      }
     ]
    },
    "back": {
     "emotion": "neutral",
     "pose": "point",
     "text": {
      "ru": "Через ту же раму. Пока рама наверху цела, шлюз держит связь.{p} Только не тащи наверх то, что подцепишь здесь. Ради этого Бездну и строили.",
      "en": "Through the same frame. While the frame above stands, the gateway holds the link.{p} Just don't carry up what you catch down here. That is what the Abyss was built for."
     },
     "next": "more"
    },
    "path": {
     "emotion": "neutral",
     "pose": "point",
     "actions": [
      "flag:act1.gate"
     ],
     "text": {
      "ru": "Найди лагерь экспедиции — белые палатки у костра. Там {c:#c8bfe0}доктор Сорен{/c}: она работала над лекарством с первого дня.{p} И ещё: здесь не спят. Ляжешь на кровать — встанешь больным.",
      "en": "Find the expedition camp — white tents around a fire. {c:#c8bfe0}Dr Soren{/c} is there: she worked on the cure from day one.{p} And one more thing: nobody sleeps here. Lie on a bed and you wake up sick."
     },
     "next": "end"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "abyss_doctor": {
   "start": "met",
   "nodes": {
    "stranger": {
     "emotion": "angry",
     "pose": "shake",
     "text": {
      "ru": "Сначала поговори с Привратником у шлюза.{p} Я не говорю с теми, кого не проверили.",
      "en": "Talk to the Gatekeeper at the gateway first.{p} I don't talk to people nobody has checked."
     },
     "next": "end"
    },
    "met": {
     "if": [
      "flag:act1.doctor"
     ],
     "else": "hello",
     "emotion": "neutral",
     "text": {
      "ru": "Грач в охотничьем лагере — зелёные палатки.{p} И не трогай катализаторы скалка голыми руками.",
      "en": "Grach is at the hunters' camp — green tents.{p} And don't touch sculk catalysts with bare hands."
     },
     "choices": [
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Расскажи ещё раз про скалк.",
        "en": "Tell me about sculk again."
       },
       "next": "sculk"
      },
      {
       "text": {
        "ru": "Иду к Грачу.",
        "en": "Going to Grach."
       },
       "next": "end"
      }
     ]
    },
    "hello": {
     "if": [
      "flag:act1.gate"
     ],
     "else": "stranger",
     "emotion": "surprised",
     "pose": "wave",
     "text": {
      "ru": "Живой и пока чистый. Хорошо.{p} Ты от Привратника?",
      "en": "Alive and still clean. Good.{p} You're from the Gatekeeper?"
     },
     "next": "menu"
    },
    "menu": {
     "emotion": "neutral",
     "text": {
      "ru": "Спрашивай.",
      "en": "Ask."
     },
     "choices": [
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Что такое скалк на самом деле?",
        "en": "What is sculk, really?"
       },
       "next": "sculk"
      },
      {
       "text": {
        "ru": "Что стало с людьми?",
        "en": "What happened to the people?"
       },
       "next": "people"
      },
      {
       "text": {
        "ru": "Чем я могу помочь?",
        "en": "How can I help?"
       },
       "next": "help"
      }
     ]
    },
    "sculk": {
     "emotion": "thinking",
     "pose": "think",
     "text": {
      "ru": "Мы назвали его «Эхо-терапией». Скалк повторяет клетку раз за разом и не даёт ей стареть — как эхо, которое не затихает.{p} Беда в том, что повторять он начал не только клетки, но и мысли.",
      "en": "We called it Echo therapy. Sculk repeats a cell again and again and keeps it from ageing — like an echo that never fades.{p} The trouble is, it began repeating thoughts as well as cells."
     },
     "next": "sculk2"
    },
    "sculk2": {
     "emotion": "sad",
     "text": {
      "ru": "Тех, кто лечился дольше всех, он связал в одну сеть. Теперь они слышат друг друга.{p} И подчиняются тому, кто {c:red}громче{/c}.",
      "en": "Those treated longest it bound into one network. Now they hear each other.{p} And obey whoever is {c:red}loudest{/c}."
     },
     "next": "menu"
    },
    "people": {
     "emotion": "sad",
     "text": {
      "ru": "Видел зомби у шахт? Это пациенты первого корпуса. Они до сих пор выполняют последнюю команду, которую услышали: копать, строить, охранять.{p} Те, кто держался дольше, звались {c:#5fd3c8}Хранителями{/c}. У них были ключи от старого алтаря. Где они теперь — не знаю.",
      "en": "Seen the zombies by the mines? Patients from the first ward. They still carry out the last order they heard: dig, build, guard.{p} Those who held out longest were called the {c:#5fd3c8}Keepers{/c}. They had keys to the old altar. Where they are now, I don't know."
     },
     "next": "menu"
    },
    "help": {
     "emotion": "neutral",
     "pose": "point",
     "actions": [
      "flag:act1.doctor"
     ],
     "text": {
      "ru": "Мне нужны данные со станции {c:#e0b060}«Узел»{/c}. Она держала карантин, пока ядро не начало сбоить. Одной мне туда не дойти.{p} Найди охотничий лагерь — зелёные палатки. {c:#8fd16a}Грач{/c} знает, как пройти мимо этих тварей. Скажи, что от меня.",
      "en": "I need data from the {c:#e0b060}Node{/c} station. It held the quarantine until the core began to fail. I can't get there alone.{p} Find the hunters' camp — green tents. {c:#8fd16a}Grach{/c} knows how to get past those things. Tell him I sent you."
     },
     "next": "end"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "abyss_hunter": {
   "start": "met",
   "nodes": {
    "stranger": {
     "emotion": "neutral",
     "pose": "cross",
     "text": {
      "ru": "Сорен тебя не присылала. Значит, ты здесь случайно.{p} Иди к ней — белые палатки у костра.",
      "en": "Soren didn't send you. So you're here by chance.{p} Go to her — white tents around a fire."
     },
     "next": "end"
    },
    "met": {
     "if": [
      "flag:act1.hunter"
     ],
     "else": "hello",
     "emotion": "neutral",
     "text": {
      "ru": "Ищи тишину. Где пропал скалк — там и провал.",
      "en": "Look for silence. Where the sculk ends, the chasm begins."
     },
     "choices": [
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Напомни, как здесь выжить.",
        "en": "Remind me how to survive here."
       },
       "next": "survive"
      },
      {
       "text": {
        "ru": "Иду.",
        "en": "On my way."
       },
       "next": "end"
      }
     ]
    },
    "hello": {
     "if": [
      "flag:act1.doctor"
     ],
     "else": "stranger",
     "emotion": "happy",
     "pose": "nod",
     "text": {
      "ru": "Сорен прислала? Значит, ты либо смелый, либо глупый.{p} Здесь нужно и то, и другое.",
      "en": "Soren sent you? Then you're either brave or stupid.{p} Down here you need both."
     },
     "next": "menu"
    },
    "menu": {
     "emotion": "neutral",
     "text": {
      "ru": "Ну?",
      "en": "Well?"
     },
     "choices": [
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Как здесь выжить?",
        "en": "How do I survive here?"
       },
       "next": "survive"
      },
      {
       "text": {
        "ru": "Что за «Узел»?",
        "en": "What is the Node?"
       },
       "next": "node"
      },
      {
       "text": {
        "ru": "Я готов идти.",
        "en": "I'm ready to go."
       },
       "next": "ready"
      }
     ]
    },
    "survive": {
     "emotion": "thinking",
     "pose": "point",
     "text": {
      "ru": "Первое: не беги. Бег слышно за сорок блоков. Присел — тебя почти нет.{p} Второе: датчики скалка — это уши. Сломал датчик — сеть оглохла.{p} Третье: голос твари — не их. Если зомби говорит с тобой, это Эхо. {c:red}Не отвечай.{/c}",
      "en": "One: don't run. Running is heard forty blocks away. Crouch and you're almost not there.{p} Two: sculk sensors are ears. Break a sensor and the network goes deaf.{p} Three: the voice isn't theirs. If a zombie talks to you, it's the Echo. {c:red}Don't answer.{/c}"
     },
     "next": "menu"
    },
    "node": {
     "emotion": "neutral",
     "text": {
      "ru": "Станция в Эхо-провале. Единственное место, где тихо: Эхо туда не дотягивается. Когда-то она держала барьер карантина.{p} Теперь заражённые лезут туда волнами — хотят добраться до ядра.{p} Там остался {c:#e0b060}инженер Мирон{/c}. Говорят, под ядром есть хранилище Хранителей.",
      "en": "A station in the Echo Chasm. The only quiet place: the Echo doesn't reach it. It used to hold the quarantine barrier.{p} Now the infected climb in by waves — they want the core.{p} {c:#e0b060}Miron the engineer{/c} stayed there. They say the Keepers have a vault under the core."
     },
     "next": "menu"
    },
    "ready": {
     "emotion": "neutral",
     "pose": "point",
     "actions": [
      "flag:act1.hunter"
     ],
     "text": {
      "ru": "Эхо-провал — равнина без скалка и без звука. Станцию узнаешь по медному забору и мачтам.{p} Возьми друзей. В одиночку «Узел» не удержать.",
      "en": "The Echo Chasm is a plain with no sculk and no sound. You'll know the station by its copper fence and masts.{p} Bring friends. Nobody holds the Node alone."
     },
     "next": "end"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "abyss_engineer": {
   "start": "check",
   "nodes": {
    "check": {
     "if": [
      "flag:act1.key"
     ],
     "else": "met",
     "emotion": "happy",
     "pose": "wave",
     "text": {
      "ru": "Вы его удержали. Впервые за долгое время.{p} Бирюзовый ключ — пропуск Хранителей. Таких ключей три, и вместе они открывают старый алтарь.",
      "en": "You held it. For the first time in a long while.{p} The cyan key is a Keepers' pass. There are three of them, and together they open the old altar."
     },
     "next": "after"
    },
    "after": {
     "emotion": "thinking",
     "pose": "think",
     "text": {
      "ru": "Сорен должна это увидеть.{p} Кажется, мы ошиблись насчёт Хранителей: они не пропали. Они {c:#5fd3c8}спрятались{/c}.",
      "en": "Soren has to see this.{p} I think we were wrong about the Keepers: they didn't vanish. They {c:#5fd3c8}hid{/c}."
     },
     "next": "end"
    },
    "stranger": {
     "emotion": "angry",
     "pose": "shake",
     "text": {
      "ru": "Посторонним тут нечего делать.{p} Если вас прислал Грач — скажите. Если нет — проваливайте, пока ядро держит.",
      "en": "No business here for strangers.{p} If Grach sent you, say so. If not, get lost while the core holds."
     },
     "next": "end"
    },
    "met": {
     "if": [
      "flag:act1.station"
     ],
     "else": "hello",
     "emotion": "neutral",
     "text": {
      "ru": "Кнопка у реактора — запуск. Пятнадцать волн.{p} Удержите, и хранилище под ядром откроется.",
      "en": "The button by the reactor starts it. Fifteen waves.{p} Hold them and the vault under the core opens."
     },
     "choices": [
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Ещё раз про оборону.",
        "en": "Tell me about the defence again."
       },
       "next": "defend"
      },
      {
       "text": {
        "ru": "Понял.",
        "en": "Got it."
       },
       "next": "end"
      }
     ]
    },
    "hello": {
     "if": [
      "flag:act1.hunter"
     ],
     "else": "stranger",
     "emotion": "happy",
     "pose": "nod",
     "text": {
      "ru": "Новые руки. Отлично — мои уже не справляются.",
      "en": "New hands. Good — mine can't keep up any more."
     },
     "next": "menu"
    },
    "menu": {
     "emotion": "neutral",
     "text": {
      "ru": "Что хотите знать?",
      "en": "What do you want to know?"
     },
     "choices": [
      {
       "text": {
        "ru": "Что интересного поблизости?",
        "en": "Anything worth seeing nearby?"
       },
       "next": "nearby"
      },
      {
       "text": {
        "ru": "Что здесь происходит?",
        "en": "What is going on here?"
       },
       "next": "what"
      },
      {
       "text": {
        "ru": "Что за ядро?",
        "en": "What is the core?"
       },
       "next": "core"
      },
      {
       "text": {
        "ru": "Как его защитить?",
        "en": "How do we defend it?"
       },
       "next": "defend"
      }
     ]
    },
    "what": {
     "emotion": "neutral",
     "text": {
      "ru": "«Узел» — сердце карантина. Пока ядро работает, Эхо в провале молчит, а барьер держит Бездну закрытой от вашего мира.{p} Ядро слабеет. Заражённые это чувствуют и идут волнами. Пятнадцать волн, и каждая злее прошлой.",
      "en": "The Node is the heart of the quarantine. While the core runs, the Echo in the chasm stays silent and the barrier keeps the Abyss shut off from your world.{p} The core is weakening. The infected feel it and come in waves. Fifteen waves, each worse than the last."
     },
     "next": "menu"
    },
    "core": {
     "emotion": "thinking",
     "pose": "think",
     "text": {
      "ru": "Чистый скалк без Эха. Первая удачная партия лекарства — та, что никого не заразила.{p} Разобьют его — тишины не останется нигде. А дальше барьер.",
      "en": "Pure sculk without the Echo. The first good batch of the cure — the one that infected nobody.{p} Break it and there's no silence left anywhere. And then the barrier."
     },
     "next": "menu"
    },
    "defend": {
     "emotion": "neutral",
     "pose": "point",
     "actions": [
      "flag:act1.station"
     ],
     "text": {
      "ru": "Кнопка у реактора запускает оборону. Гермодверь закроется, посторонние не войдут.{p} Стойте у реле — они усиливают ядро. Шахтёры роют сквозь стены, так что за баррикадой не отсидеться.{p} Выдержите все пятнадцать волн — и под реактором откроется хранилище. Хранители оставили там ключ.",
      "en": "The button by the reactor starts the defence. The blast door shuts; outsiders stay out.{p} Stand at the relays — they strengthen the core. Miners dig through walls, so no hiding behind a barricade.{p} Hold all fifteen waves and a vault opens under the reactor. The Keepers left a key there."
     },
     "next": "end"
    },
    "nearby": {
     "emotion": "thinking",
     "text": {
      "ru": "Ближе всего отсюда — {abyss_nearest}.{p} Запомни: второй раз повторять не стану.",
      "en": "The nearest one from here is {abyss_nearest}.{p} Remember it: I won't say it twice."
     },
     "next": "end"
    }
   }
  },
  "abyss_archivist": {
   "start": "done",
   "nodes": {
    "done": {
     "if": [
      "archive:open1"
     ],
     "else": "met",
     "emotion": "happy",
     "text": {
      "ru": "Ворота открыты. Дальше хранилище — там {c:#29dfd6}Тео{/c}.{p} И не шуми: в хранилище скалк.",
      "en": "The gate is open. The stacks are next — {c:#29dfd6}Theo{/c} is there.{p} And keep quiet: the sculk got into the stacks."
     },
     "next": "end"
    },
    "nokey": {
     "emotion": "sad",
     "pose": "shake",
     "text": {
      "ru": "Архив открывают только тем, кто удержал Узел.{p} Принеси {c:#29dfd6}бирюзовый ключ Хранителей{/c} — тогда поговорим.",
      "en": "The Archive opens only for those who held the Node.{p} Bring the {c:#29dfd6}cyan Keeper key{/c} — then we'll talk."
     },
     "next": "end"
    },
    "met": {
     "if": [
      "flag:act1.key",
      "flag:act2.ilma"
     ],
     "else": "intro",
     "emotion": "neutral",
     "text": {
      "ru": "Ну как, {name}? Каталог сошёлся?",
      "en": "Well, {name}? Does the catalogue add up?"
     },
     "choices": [
      {
       "text": {
        "ru": "Всё готово.",
        "en": "It's all done."
       },
       "if": [
        "archive:ready1"
       ],
       "actions": [
        "archive:open1"
       ],
       "next": "opened"
      },
      {
       "text": {
        "ru": "Кажется, всё готово.",
        "en": "I think it's all done."
       },
       "if": [
        "!archive:ready1"
       ],
       "next": "notyet"
      },
      {
       "text": {
        "ru": "Напомни задание.",
        "en": "Remind me of the task."
       },
       "next": "task"
      },
      {
       "text": {
        "ru": "Пока нет.",
        "en": "Not yet."
       },
       "next": "end"
      }
     ]
    },
    "intro": {
     "if": [
      "flag:act1.key"
     ],
     "else": "nokey",
     "emotion": "thinking",
     "pose": "think",
     "actions": [
      "flag:act2.ilma"
     ],
     "text": {
      "ru": "Сюда свозили всё: истории болезней, приказы, имена.{p} {c:#e0b060}Янтарный ключ{/c} лежит в самом конце, за тремя дверями. Каждую открывает свой хранитель.",
      "en": "Everything was brought here: case files, orders, names.{p} The {c:#e0b060}amber key{/c} lies at the very end, behind three doors. Each has its own keeper."
     },
     "next": "task"
    },
    "task": {
     "emotion": "neutral",
     "pose": "point",
     "text": {
      "ru": "Две вещи.{p} Первое — каталог. Свеча горит у полок, где книги без пыли. У пыльных — паутина.{p} Включи рычаги у ворот с номерами чистых полок, остальные — выключи.",
      "en": "Two things.{p} First, the catalogue. A candle burns at the shelves whose books are clean. The dusty ones have cobwebs.{p} Switch on the levers by the gate with the numbers of the clean shelves, the rest off."
     },
     "next": "task2"
    },
    "task2": {
     "emotion": "neutral",
     "text": {
      "ru": "Второе — картотека. Три ящика растащили по залу. Поставь их на стойки стола приёма, слева от меня.{p} Ящик несут двумя руками: ни драться, ни бежать. Получишь удар — уронишь.",
      "en": "Second, the card index. Three drawers were dragged around the hall. Put them on the stands of the reception desk, to my left.{p} A drawer takes both hands: no fighting, no running. Take a hit and you drop it."
     },
     "next": "end"
    },
    "notyet": {
     "emotion": "sad",
     "pose": "shake",
     "text": {
      "ru": "Не сходится.{p} Проверь свечи и рычаги. И все ли три ящика стоят на столе?",
      "en": "It doesn't add up.{p} Check the candles and the levers. And are all three drawers on the desk?"
     },
     "next": "end"
    },
    "opened": {
     "emotion": "happy",
     "pose": "nod",
     "text": {
      "ru": "Каталог в порядке.{p} Ворота открыты. В хранилище тебя ждёт {c:#29dfd6}Тео{/c}.",
      "en": "The catalogue is in order.{p} The gate is open. {c:#29dfd6}Theo{/c} is waiting in the stacks."
     },
     "next": "end"
    }
   }
  },
  "abyss_stacks_keeper": {
   "start": "done",
   "nodes": {
    "done": {
     "if": [
      "archive:open2"
     ],
     "else": "met",
     "emotion": "neutral",
     "text": {
      "ru": "Фонд за воротами. Там {c:#c98cff}Мара{/c}.{p} Вернее, то, что от неё осталось. Она задаёт вопросы.",
      "en": "The fund is behind the gate. {c:#c98cff}Mara{/c} is there.{p} What's left of her, anyway. She asks questions."
     },
     "next": "end"
    },
    "met": {
     "if": [
      "flag:act2.theo"
     ],
     "else": "intro",
     "emotion": "neutral",
     "text": {
      "ru": "Пульт ожил, {name}?",
      "en": "Is the panel alive, {name}?"
     },
     "choices": [
      {
       "text": {
        "ru": "Всё готово.",
        "en": "It's all done."
       },
       "if": [
        "archive:ready2"
       ],
       "actions": [
        "archive:open2"
       ],
       "next": "opened"
      },
      {
       "text": {
        "ru": "Кажется, всё готово.",
        "en": "I think it's all done."
       },
       "if": [
        "!archive:ready2"
       ],
       "next": "notyet"
      },
      {
       "text": {
        "ru": "Напомни задание и порядок.",
        "en": "Remind me of the task and the order."
       },
       "next": "task"
      },
      {
       "text": {
        "ru": "Пока нет.",
        "en": "Not yet."
       },
       "next": "end"
      }
     ]
    },
    "intro": {
     "emotion": "scared",
     "pose": "think",
     "actions": [
      "flag:act2.theo"
     ],
     "text": {
      "ru": "Ильма тебя пустила? Значит, не зря.{p} Здесь хранилось то, что нельзя было сжечь. Скалк добрался и сюда.",
      "en": "Ilma let you in? Then it's not for nothing.{p} This is where they kept what couldn't be burned. The sculk got here too."
     },
     "next": "task"
    },
    "task": {
     "emotion": "neutral",
     "pose": "point",
     "text": {
      "ru": "Генератор посередине стоит без питания, и пульт сортировки мёртв.{p} Две {c:#29dfd6}резонансные батареи{/c} лежат в дальних проходах. Вставь их в гнёзда генератора.{p} Батареи гудят. Скалк это слышит — неси быстро и не останавливайся.",
      "en": "The generator in the middle has no power, and the sorting panel is dead.{p} Two {c:#29dfd6}resonance batteries{/c} lie in the far aisles. Set them in the generator's sockets.{p} The batteries hum. The sculk hears it — carry them fast and don't stop."
     },
     "next": "order"
    },
    "order": {
     "emotion": "thinking",
     "text": {
      "ru": "Когда пульт оживёт, нажми цвета у ворот по порядку: {archive_order}.{p} Ошибёшься — начинай сначала. И жди гостей.",
      "en": "Once the panel is alive, press the colours by the gate in this order: {archive_order}.{p} A mistake starts it over. And brings guests."
     },
     "next": "end"
    },
    "notyet": {
     "emotion": "sad",
     "pose": "shake",
     "text": {
      "ru": "Ещё нет.{p} Обе батареи в гнёздах? Порядок на пульте набран целиком?",
      "en": "Not yet.{p} Are both batteries in the sockets? Was the whole order entered on the panel?"
     },
     "next": "end"
    },
    "opened": {
     "emotion": "happy",
     "pose": "nod",
     "text": {
      "ru": "Готово. Ворота фонда открыты.{p} Иди к {c:#c98cff}Маре{/c}. И читай, что лежит на пюпитрах.",
      "en": "Done. The fund's gate is open.{p} Go to {c:#c98cff}Mara{/c}. And read what lies on the lecterns."
     },
     "next": "end"
    }
   }
  },
  "abyss_fund_echo": {
   "start": "done",
   "nodes": {
    "done": {
     "if": [
      "archive:open3"
     ],
     "else": "solved",
     "emotion": "neutral",
     "text": {
      "ru": "Ключ за мной, на постаменте.{p} Бери свой. И уходи, пока тихо.",
      "en": "The key is behind me, on the pedestal.{p} Take yours. And leave while it's quiet."
     },
     "next": "end"
    },
    "solved": {
     "if": [
      "archive:quiz"
     ],
     "else": "meet",
     "emotion": "thinking",
     "text": {
      "ru": "Ты читал.{p} Теперь цилиндры: три {c:#e0b060}янтарных цилиндра{/c} — на постаменты.{p} Они светятся. Свет видно издалека.",
      "en": "You read.{p} Now the cylinders: three {c:#e0b060}amber cylinders{/c} onto the pedestals.{p} They glow. Light is seen from afar."
     },
     "choices": [
      {
       "text": {
        "ru": "Все три на месте.",
        "en": "All three are in place."
       },
       "if": [
        "archive:ready3"
       ],
       "actions": [
        "archive:open3"
       ],
       "next": "opened"
      },
      {
       "text": {
        "ru": "Все три на месте?",
        "en": "Are all three in place?"
       },
       "if": [
        "!archive:ready3"
       ],
       "next": "notyet"
      },
      {
       "text": {
        "ru": "Ещё нет.",
        "en": "Not yet."
       },
       "next": "end"
      }
     ]
    },
    "meet": {
     "actions": [
      "flag:act2.mara"
     ],
     "emotion": "sad",
     "text": {
      "ru": "{shake}…кто…{/shake}{p} Читатель.{p} Фонд открывается тем, кто читает. Три вопроса. Ответы — в книгах на пюпитрах.",
      "en": "{shake}…who…{/shake}{p} A reader.{p} The fund opens for those who read. Three questions. The answers are in the books on the lecterns."
     },
     "choices": [
      {
       "text": {
        "ru": "Спрашивай.",
        "en": "Ask."
       },
       "next": "q1"
      },
      {
       "text": {
        "ru": "Сначала почитаю.",
        "en": "I'll read first."
       },
       "next": "end"
      }
     ]
    },
    "q1": {
     "emotion": "thinking",
     "text": {
      "ru": "Первый пациент.{p} Кем он был?",
      "en": "The first patient.{p} What was he?"
     },
     "choices": [
      {
       "text": {
        "ru": "Шахтёром.",
        "en": "A miner."
       },
       "next": "wrong"
      },
      {
       "text": {
        "ru": "Садовником.",
        "en": "A gardener."
       },
       "next": "q2"
      },
      {
       "text": {
        "ru": "Кузнецом.",
        "en": "A smith."
       },
       "next": "wrong"
      }
     ]
    },
    "q2": {
     "emotion": "thinking",
     "text": {
      "ru": "Через сколько дней он перестал стареть?",
      "en": "After how many days did he stop ageing?"
     },
     "choices": [
      {
       "text": {
        "ru": "Через семь.",
        "en": "Seven."
       },
       "next": "wrong"
      },
      {
       "text": {
        "ru": "Через сто.",
        "en": "A hundred."
       },
       "next": "wrong"
      },
      {
       "text": {
        "ru": "Через сорок.",
        "en": "Forty."
       },
       "next": "q3"
      }
     ]
    },
    "q3": {
     "emotion": "thinking",
     "text": {
      "ru": "Кто вёл журнал приёма?",
      "en": "Who kept the intake journal?"
     },
     "choices": [
      {
       "text": {
        "ru": "Ильма.",
        "en": "Ilma."
       },
       "next": "right"
      },
      {
       "text": {
        "ru": "Доктор Сорен.",
        "en": "Dr Soren."
       },
       "next": "wrong"
      },
      {
       "text": {
        "ru": "Мара.",
        "en": "Mara."
       },
       "next": "wrong"
      }
     ]
    },
    "right": {
     "actions": [
      "archive:quiz"
     ],
     "emotion": "happy",
     "pose": "nod",
     "text": {
      "ru": "Да.{p} Ты помнишь за меня.{p} Теперь цилиндры: три {c:#e0b060}янтарных цилиндра{/c} — на постаменты у двери и в центре зала. Они светятся. Они идут на свет.",
      "en": "Yes.{p} You remember for me.{p} Now the cylinders: three {c:#e0b060}amber cylinders{/c} onto the pedestals by the door and in the middle of the hall. They glow. They come to the light."
     },
     "next": "end"
    },
    "wrong": {
     "actions": [
      "archive:fail"
     ],
     "emotion": "scared",
     "pose": "shake",
     "text": {
      "ru": "{shake}Нет.{/shake}{p} Фонд не любит ошибок.{p} Они уже идут.",
      "en": "{shake}No.{/shake}{p} The fund doesn't like mistakes.{p} They are already coming."
     },
     "next": "end"
    },
    "notyet": {
     "emotion": "sad",
     "text": {
      "ru": "Свет неполный.{p} Нужны все три цилиндра.",
      "en": "The light is not whole.{p} All three cylinders are needed."
     },
     "next": "end"
    },
    "opened": {
     "emotion": "happy",
     "pose": "nod",
     "text": {
      "ru": "Свет полный.{p} Хранилище открыто. {c:#e0b060}Янтарный ключ{/c} — твой.",
      "en": "The light is whole.{p} The vault is open. The {c:#e0b060}amber key{/c} is yours."
     },
     "next": "end"
    }
   }
  }
 }
};
/** Место и роль персонажа: [где стоит, что делает]. */
export const STORY_PLACES = {
 "vesta": [
  "У портала в Бездну — рядом с рамой, из которой выходит игрок",
  "Глава 1. Встречает новичка, объясняет Бездну и показывает дорогу к ближайшей сохранившейся деревне; потом всегда говорит, какой шаг следующий"
 ],
 "elder": [
  "Сохранившаяся деревня — центральная площадь",
  "Глава 2. Даёт цель — первый ключ Хранителей в Узле — и весь маршрут; «Что мне делать сейчас?» ведёт к следующему шагу; после победы благодарит"
 ],
 "brann": [
  "Сохранившаяся деревня — у гильдии кузнецов",
  "Глава 2. Прокачка: эхо-руда, заряженный осколок, эхо-вещи, слиток стража, катализатор; подсказывает следующий шаг"
 ],
 "orvin": [
  "Сохранившаяся деревня — у гильдии писцов",
  "Глава 2, лор: записи мастеров, мастер Тарен (lore_taren), тайник гильдии"
 ],
 "villager_guard": [
  "Деревня — у площади",
  "Житель: треть деревень — скалковые руины"
 ],
 "villager_baker": [
  "Деревня — у гильдии пекарей",
  "Житель: еда в дорогу, сон в Бездне не лечит"
 ],
 "villager_weaver": [
  "Деревня — у гильдии ткачей",
  "Житель: пауки-проводники в шахтах"
 ],
 "villager_farmer": [
  "Деревня — у гильдии земледельцев",
  "Житель: Скалковый лес — бывшие сады Хранителей"
 ],
 "villager_hunter": [
  "Деревня — у гильдии охотников",
  "Житель: как не будить скалк; Резонансный страж — у крикуна в скалковых руинах (показывает дорогу)"
 ],
 "villager_herbalist": [
  "Деревня — у гильдии алхимиков",
  "Житель: лечение едой и зельями"
 ],
 "villager_mason": [
  "Деревня — у гильдии каменотёсов",
  "Житель: резной камень и тайники-приманки в шахтах"
 ],
 "horst": [
  "Заброшенная шахта — у входа",
  "Глава 3. Тайники, алмазы, осколки эха, обломки незерита; на прощание показывает дорогу к кладбищу"
 ],
 "nella": [
  "Кладбище хранителей — у входа в склеп",
  "Глава 4. Память Эха (lore_echo_memory); говорит, что первый ключ в Узле, и посылает к Резонансному крикуну в скалковых руинах. Глава 5 — крикун зовёт стража, NPC там нет"
 ],
 "node_keeper": [
  "Станция «Узел» — снаружи, у гермодвери",
  "Глава 6. Без брони стража отговаривает; объясняет 4 реле и 15 волн; после победы — первый ключ (abyss_station_won)"
 ],
 "taren_echo": [
  "Станция «Узел» — внутри, у входа",
  "Секрет: при lore_iara и lore_taren — приказ «Сохранить город любой ценой» и неудачный перезапуск ядра"
 ],
 "hermit": [
  "Эхо-пропасть — в 24 блоках от станции",
  "Секрет: говорит только с осколком эха; Иара, гибель города, башня, которую Эхо не помнит"
 ],
 "abyss_gatekeeper": [
  "Застава у шлюза — у выхода из зала шлюза",
  "Акт I, шаг 1: встречает пришедшего через шлюз, рассказывает про карантин и отправляет к доктору Сорен (флаг act1.gate)"
 ],
 "abyss_doctor": [
  "Лагерь экспедиции — белые палатки у костра",
  "Акт I, шаг 2: говорит только после Привратника; объясняет «Эхо-терапию» и посылает к охотнику Грачу (act1.doctor)"
 ],
 "abyss_hunter": [
  "Охотничий лагерь — зелёные палатки",
  "Акт I, шаг 3: учит выживать — не бегать, ломать датчики, не верить голосам; ведёт к станции «Узел» (act1.hunter)"
 ],
 "abyss_engineer": [
  "Станция «Узел» — во дворе у гермодвери",
  "Акт I, шаг 4: запуск обороны у реактора, 15 волн; после победы — бирюзовый ключ (act1.station, act1.key)"
 ],
 "abyss_archivist": [
  "Архив Хранителей — читальный зал, у первых ворот",
  "Архив, секция 1: пускает только с бирюзовым ключом (act1.key); загадка со свечами и рычагами, три ящика картотеки на стол"
 ],
 "abyss_stacks_keeper": [
  "Архив Хранителей — хранилище, у генератора",
  "Архив, секция 2: две батареи в генератор, загадка о порядке цветов на пульте"
 ],
 "abyss_fund_echo": [
  "Архив Хранителей — фонд, у постаментов",
  "Архив, секция 3: три вопроса по книгам, три янтарных цилиндра на постаменты; открывает хранилище с янтарным ключом"
 ]
};
/** Главы раздела «NPC» по ходу сюжета. */
export const STORY_CHAPTERS = [
 {
  "id": "arrival",
  "title": "Прибытие",
  "note": "Портал в Бездну и застава у шлюза — с них начинается путь.",
  "ids": [
   "vesta",
   "abyss_gatekeeper"
  ]
 },
 {
  "id": "camps",
  "title": "Лагеря выживших",
  "note": "Акт I: доктор и охотник ведут игрока к станции.",
  "ids": [
   "abyss_doctor",
   "abyss_hunter"
  ]
 },
 {
  "id": "village",
  "title": "Сохранившаяся деревня",
  "note": "Староста даёт цель, мастера — прокачку и лор, жители — советы.",
  "ids": [
   "elder",
   "brann",
   "orvin",
   "villager_guard",
   "villager_baker",
   "villager_weaver",
   "villager_farmer",
   "villager_hunter",
   "villager_herbalist",
   "villager_mason"
  ]
 },
 {
  "id": "route",
  "title": "Шахта и кладбище",
  "note": "Промежуточные шаги к первому ключу.",
  "ids": [
   "horst",
   "nella"
  ]
 },
 {
  "id": "station",
  "title": "Станция «Узел»",
  "note": "Оборона 15 волн и бирюзовый ключ Хранителей.",
  "ids": [
   "node_keeper",
   "abyss_engineer",
   "taren_echo",
   "hermit"
  ]
 },
 {
  "id": "archive",
  "title": "Архив Хранителей",
  "note": "Данж янтарного ключа: три секции, у каждой свой хранитель.",
  "ids": [
   "abyss_archivist",
   "abyss_stacks_keeper",
   "abyss_fund_echo"
  ]
 }
];
/** Флаги, которые у игрока уже есть, когда он впервые подходит к персонажу (прошлые шаги сюжета). */
export const STORY_FLAGS = {
 "abyss_doctor": [
  "act1.gate"
 ],
 "abyss_hunter": [
  "act1.gate",
  "act1.doctor"
 ],
 "abyss_engineer": [
  "act1.gate",
  "act1.doctor",
  "act1.hunter"
 ],
 "abyss_archivist": [
  "act1.key"
 ],
 "abyss_stacks_keeper": [
  "act1.key",
  "act2.ilma"
 ],
 "abyss_fund_echo": [
  "act1.key",
  "act2.ilma",
  "act2.theo"
 ]
};
/** Из какого файла плагина персонаж. */
export const STORY_ORIGIN = {
 "vesta": "story.json",
 "elder": "story.json",
 "brann": "story.json",
 "orvin": "story.json",
 "villager_guard": "story.json",
 "villager_baker": "story.json",
 "villager_weaver": "story.json",
 "villager_farmer": "story.json",
 "villager_hunter": "story.json",
 "villager_herbalist": "story.json",
 "villager_mason": "story.json",
 "horst": "story.json",
 "nella": "story.json",
 "node_keeper": "story.json",
 "taren_echo": "story.json",
 "hermit": "story.json",
 "abyss_gatekeeper": "act1.yml",
 "abyss_doctor": "act1.yml",
 "abyss_hunter": "act1.yml",
 "abyss_engineer": "act1.yml",
 "abyss_archivist": "archive.yml",
 "abyss_stacks_keeper": "archive.yml",
 "abyss_fund_echo": "archive.yml"
};
