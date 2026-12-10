// Сюжетные NPC MoggersAbyss — копия MoggersNpc/src/main/resources/npc/defaults/bundles/story.json:
// путники, проводники по подземельям и секретные NPC, которые по цепочке флагов раскрывают лор
// (Хранители Глубин, сеть Эха, мастер Тарен, Иара, приказ капитана). Ставятся в мир через /npc spawn <id>.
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
     "ru": "Карта врёт…{p:10} или пещера опять сдвинулась.",
     "en": "The map lies…{p:10} or the cave moved again."
    },
    {
     "ru": "Третий раз здесь прохожу. Каждый раз — другой поворот.",
     "en": "Third time past here. A different turn every time."
    },
    {
     "ru": "Тише. {c:#29dfd6}Скалк{/c} слушает шаги.",
     "en": "Quiet. The {c:#29dfd6}sculk{/c} listens to footsteps."
    },
    {
     "ru": "Эй, {name}! Не наступай на бирюзовое.",
     "en": "Hey, {name}! Don't step on the teal stuff."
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
      "flag:met_vesta"
     ],
     "text": {
      "ru": "Ого, живой человек!{p:10} Я Веста. Рисую карты Бездны — правда, Бездна их не любит.{page}Спрашивай, пока я добрая.",
      "en": "Whoa, a living person!{p:10} I'm Vesta. I map the Abyss — though the Abyss hates maps.{page}Ask while I'm in a good mood."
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
        "ru": "Что за деревни под землёй?",
        "en": "What are the villages down here?"
       },
       "next": "village"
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
        "ru": "Где опаснее всего?",
        "en": "Where is it most dangerous?"
       },
       "next": "danger"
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
    "village": {
     "pose": "point",
     "text": {
      "ru": "{c:gold}Древние поселения{/c}. На каждом доме табличка: «ГИЛЬДИЯ» — кузнецы, ткачи, писцы, травники…{page}Гильдии прятали лучшее в тайниках. Ищи там, где пол звучит пусто.",
      "en": "{c:gold}Ancient settlements{/c}. Every house has a sign: \"GUILD\" — smiths, weavers, scribes, herbalists…{page}The guilds hid their best in caches. Look where the floor sounds hollow."
     },
     "next": "ask"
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
      "counter:horst_visits+1"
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
      "ru": "Ищи {c:gold}резной камень{/c} у перегородки — за ним пусто.{page}Но запомни: не всякий тайник для тебя. Некоторые оставили, чтобы ловить жадных.",
      "en": "Look for the {c:gold}carved stone{/c} by the partition — it's hollow behind.{page}But remember: not every cache is meant for you. Some were left to catch the greedy."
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
      "ru": "И ты. Если увидишь мою кирку — не бери. Она ещё работает.",
      "en": "You too. If you see my pick — leave it. It's still working."
     },
     "next": "end"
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
        "ru": "Прости, что потревожил.",
        "en": "Sorry to disturb you."
       },
       "next": "bye"
      }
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
       "next": "taren",
       "if": [
        "flag:lore_echo_memory"
       ]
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
      "ru": "Насосы встали. Сеть перегрелась. Город умирал.{page}И капитан цитадели отдал ядру приказ. Один. Эхо его запомнило — и вплело в голоса мёртвых.{page}Если хочешь знать слова — спроси того, кто первым их услышал. Его эхо бродит у сгоревшей станции.",
      "en": "The pumps stopped. The network overheated. The city was dying.{page}And the citadel captain gave the core an order. Just one. The Echo remembered it — and wove it into the voices of the dead.{page}If you want the words — ask the one who heard them first. His echo wanders near the burnt station."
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
      "ru": "Мы пробовали перезапустить ядро. Здесь.{p:15} Видишь, что осталось от станции?{page}Нужен был чертёж, сердечник, печать Иары… и три сигнала, которые сеть примет за живые. У нас не хватило времени.{p:10} У тебя — может быть.",
      "en": "We tried to restart the core. Here.{p:15} See what is left of the station?{page}It needed a blueprint, a core, Iara's seal… and three signals the network would take for living ones. We ran out of time.{p:10} You might not."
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
  }
 }
};

/** Где ставить каждого (подсказка во вкладке NPC). */
export const STORY_PLACES = {
 "vesta": "путница: у входа в Бездну, на дорогах между биомами",
 "horst": "подземелье: заброшенная шахта (каморка у лифта)",
 "nella": "подземелье: кладбище хранителей, у центрального кольца",
 "orvin": "древнее поселение: гильдия писцов, сидит (sit_block)",
 "hermit": "секрет: Эхо-пропасть; говорит, только если у игрока есть осколок эха",
 "taren_echo": "секрет: у сгоревшей станции в Void Deltas; полный разговор — после флагов lore_iara и lore_taren"
};
