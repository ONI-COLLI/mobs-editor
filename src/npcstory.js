// Сюжетные NPC MoggersAbyss — копия MoggersNpc/src/main/resources/npc/defaults/bundles/story.json (генерируются вместе).
// Маршрут: портал (Веста) → сохранившаяся деревня → заброшенная шахта → кладбище хранителей → Резонансный страж → станция «Узел» →
// Бирюзовый ключ Хранителей за 15 волн. В мир их ставит MoggersAbyss (AbyssStoryNpcs), каждого в своей постройке.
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
      "ru": "Иди по светлым камням. И возвращайся с новостями — я допишу карту.",
      "en": "Follow the light stones. And come back with news — I'll finish the map."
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
      "ru": "Пора на охоту. Иди в {c:#29dfd6}скалковые руины{/c} — заброшенную деревню. На площади стоит {c:#29dfd6}Резонансный крикун{/c}: потопчись рядом, не крадучись, — на четвёртый крик из земли поднимется {c:#29dfd6}Резонансный страж{/c}.{page}Его пластины и сердце неси кузнецу Бранну.",
      "en": "Time to hunt. Go to the {c:#29dfd6}sculk ruins{/c} — an abandoned village. On its square stands the {c:#29dfd6}Resonant Shrieker{/c}: walk near it without sneaking, and on the fourth shriek the {c:#29dfd6}Resonant Guardian{/c} rises from the ground.{page}Bring its plates and heart to Brann the smith."
     },
     "next": "ask",
     "actions": [
      "command:abyss guide {player} ruins"
     ],
     "pose": "point"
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
      "ru": "Дальше — на {c:#9fb8c8}кладбище хранителей{/c}, в пустоши. Спроси там Неллу: она знает, зачем всё это копают.{p:10} И не бери мою кирку.",
      "en": "Next — the {c:#9fb8c8}Keepers' Graveyard{/c} in the wastes. Ask Nella there: she knows why all this is being dug.{p:10} And leave my pick."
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
      "ru": "Ты не потревожил. Тут давно никто не шумит.",
      "en": "You didn't. Nobody has made noise here in a long time."
     },
     "next": "end"
    },
    "key": {
     "emotion": "thinking",
     "actions": [
      "flag:knows_node",
      "command:abyss guide {player} ruins"
     ],
     "text": {
      "ru": "Хранители спрятали его в {c:#29dfd6}Узле{/c}. Ядро отдаст ключ тому, кто его защитит, — это была их последняя воля.{page}Но сначала добудь броню {c:#29dfd6}Резонансного стража{/c}. Его зовёт крикун на площади {c:#29dfd6}скалковых руин{/c}. Без этой брони Узел тебя не выпустит.",
      "en": "The Keepers hid it in the {c:#29dfd6}Node{/c}. The core gives the key to whoever defends it — that was their last will.{page}But first get the armour of the {c:#29dfd6}Resonant Guardian{/c}. The shrieker on the square of the {c:#29dfd6}sculk ruins{/c} calls it. Without that armour the Node won't let you out."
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
      "ru": "Тишина — лучший помощник писца.",
      "en": "Silence is a scribe's best helper."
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
      "ru": "Уходи тихо.",
      "en": "Leave quietly."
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
      "ru": "1. {c:gold}Заброшенная шахта{/c} — в верхних пещерах. Там старатель {c:#d9a05b}Хорст{/c}: алмазы, осколки эха, обломки незерита.{page}2. {c:#9fb8c8}Кладбище хранителей{/c} в скалковых пустошах — сундук в склепе и ответы у {c:#9fb8c8}Неллы{/c}.{page}3. {c:#29dfd6}Резонансный страж{/c} бродит здесь, в Древних глубинах: его пластины и сердце — лучшая броня.{page}4. Узел в Эхо-пропасти. Дорогу знает картограф {c:#e0c48a}Веста{/c} — та, что встретила тебя у портала.",
      "en": "1. The {c:gold}Abandoned Mine{/c} — in the upper caves. Horst the prospector is there: diamonds, echo shards, netherite scrap.{page}2. The {c:#9fb8c8}Keepers' Graveyard{/c} in the sculk wastes — a chest in the crypt and answers from {c:#9fb8c8}Nella{/c}.{page}3. The {c:#29dfd6}Resonant Guardian{/c} roams here, in the Ancient Depths: its plates and heart make the best armour.{page}4. The Node in the Echo Chasm. Vesta the cartographer knows the way — the one who met you at the portal."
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
      "ru": "Возвращайся живым. И с ключом.",
      "en": "Come back alive. And with the key."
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
      "ru": "Пора на охоту. Иди в {c:#29dfd6}скалковые руины{/c} — заброшенную деревню. На площади стоит {c:#29dfd6}Резонансный крикун{/c}: потопчись рядом, не крадучись, — на четвёртый крик из земли поднимется {c:#29dfd6}Резонансный страж{/c}.{page}Его пластины и сердце неси кузнецу Бранну.",
      "en": "Time to hunt. Go to the {c:#29dfd6}sculk ruins{/c} — an abandoned village. On its square stands the {c:#29dfd6}Resonant Shrieker{/c}: walk near it without sneaking, and on the fourth shriek the {c:#29dfd6}Resonant Guardian{/c} rises from the ground.{page}Bring its plates and heart to Brann the smith."
     },
     "next": "ask",
     "actions": [
      "command:abyss guide {player} ruins"
     ],
     "pose": "point"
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
      "ru": "{c:#29dfd6}Эхо-руда{/c} лежит глубоко — от -55 до -20. Бери алмазной киркой, не хуже: выпадут {c:#29dfd6}самородки эха{/c}.{page}Восемь самородков вокруг компаса восстановления — {c:#29dfd6}заряженный осколок эха{/c}.{page}На кузнечном столе: шаблон улучшения незерита, незеритовая вещь и заряженный осколок. Получишь эхо-вещь.",
      "en": "{c:#29dfd6}Echo ore{/c} lies deep — from -55 to -20. Mine it with a diamond pick or better: it drops {c:#29dfd6}echo nuggets{/c}.{page}Eight nuggets around a recovery compass make a {c:#29dfd6}charged echo shard{/c}.{page}At the smithing table: netherite upgrade template, a netherite item and a charged shard. You get an echo item."
     },
     "next": "netherite"
    },
    "guardian": {
     "emotion": "surprised",
     "text": {
      "ru": "Броня стража — из того, что носил {c:#29dfd6}Резонансный страж{/c}. Его зовёт {c:#29dfd6}Резонансный крикун{/c} на площади скалковых руин — четыре крика, и он здесь. Крикуну потом надо отдохнуть.{page}Со стража — 4–6 {c:#29dfd6}пластин резонансного панциря{/c} и {c:#29dfd6}сердце резонанса{/c}. Четыре пластины крестом вокруг сердца — {c:gold}слиток стража{/c}.{page}Слиток и четыре заряженных осколка — {c:gold}катализатор резонанса{/c}. Эхо-вещь плюс катализатор на кузнечном столе — и вот она, вещь стража.",
      "en": "Guardian armour is made from what the {c:#29dfd6}Resonant Guardian{/c} wore. The {c:#29dfd6}Resonant Shrieker{/c} on the square of the sculk ruins calls it — four shrieks and it's here. The shrieker needs rest afterwards.{page}It drops 4–6 {c:#29dfd6}resonant carapace plates{/c} and a {c:#29dfd6}resonance heart{/c}. Four plates in a cross around the heart make a {c:gold}guardian ingot{/c}.{page}The ingot and four charged shards make a {c:gold}resonance catalyst{/c}. An echo item plus the catalyst at the smithing table — and there it is, guardian gear."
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
      "ru": "Не благодари. Принеси пластины.",
      "en": "Don't thank me. Bring plates."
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
      "ru": "Пора на охоту. Иди в {c:#29dfd6}скалковые руины{/c} — заброшенную деревню. На площади стоит {c:#29dfd6}Резонансный крикун{/c}: потопчись рядом, не крадучись, — на четвёртый крик из земли поднимется {c:#29dfd6}Резонансный страж{/c}.{page}Его пластины и сердце неси кузнецу Бранну.",
      "en": "Time to hunt. Go to the {c:#29dfd6}sculk ruins{/c} — an abandoned village. On its square stands the {c:#29dfd6}Resonant Shrieker{/c}: walk near it without sneaking, and on the fourth shriek the {c:#29dfd6}Resonant Guardian{/c} rises from the ground.{page}Bring its plates and heart to Brann the smith."
     },
     "next": "hello",
     "actions": [
      "command:abyss guide {player} ruins"
     ],
     "pose": "point"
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
      "ru": "Гермодверь не закрывай.",
      "en": "Leave the blast door open."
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
      "ru": "Стой. В такой броне ты не дотянешь и до пятой волны.{page}Сначала — {c:#29dfd6}Резонансный страж{/c}: его зовёт крикун в скалковых руинах. Из его пластин кузнец Бранн сделает броню. Потом приходи.",
      "en": "Stop. In that armour you won't last to the fifth wave.{page}First — the {c:#29dfd6}Resonant Guardian{/c}: the shrieker in the sculk ruins calls it. Brann the smith makes armour from its plates. Then come back."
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
      "ru": "В {c:#29dfd6}скалковых руинах{/c}. На площади — крикун не такой, как все: чёрный, с костяной пастью и светом внутри. Разбудишь его — придёт страж. Не дерись с ним в первой броне.",
      "en": "In the {c:#29dfd6}sculk ruins{/c}. On the square there's a shrieker unlike the others: black, with a bone maw and light inside. Wake it and the guardian comes. Don't fight it in your first armour."
     },
     "next": "hello",
     "actions": [
      "command:abyss guide {player} ruins"
     ]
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
    }
   }
  }
 }
};

/** Где появляется каждый NPC и его роль в сюжете: [место, роль]. */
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
 ]
};
