// Встроенный набор плагина MoggersNpc (MoggersNpc/src/main/resources/npc/defaults/bundles/templates.json):
// четыре персонажа-шаблона и их диалоги *_demo. Обновляйте копией из плагина, если там поменялись тексты.
export const PLUGIN_BUNDLE = {
 "characters": {
  "alchemist": {
   "name": {
    "ru": "Алхимик",
    "en": "Alchemist"
   },
   "color": "#c8bfe0",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/409f15dd6ef44380ad9a36c2e6332dd3",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.bit",
    "pitch": 1.45,
    "variance": 0.08,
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
   "dialogue": "alchemist_demo"
  },
  "trapper": {
   "name": {
    "ru": "Ловец",
    "en": "Trapper"
   },
   "color": "#29dfd6",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/84f3292c7b1b4ac8890d25c84cc9d356",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.hat",
    "pitch": 0.9,
    "variance": 0.05,
    "every": 2,
    "volume": 0.55
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "trapper_demo"
  },
  "evoker": {
   "name": {
    "ru": "Вызыватель",
    "en": "Evoker"
   },
   "color": "#5ff2e0",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/97bcae1023da477b8bba93a5036d5877",
   "slim": false,
   "voice": {
    "sound": "minecraft:block.note_block.xylophone",
    "pitch": 1.6,
    "variance": 0.1,
    "every": 3,
    "volume": 0.45
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "evoker_demo"
  },
  "resonator": {
   "name": {
    "ru": "Резонатор",
    "en": "Resonator"
   },
   "color": "#7fd1ff",
   "skin": "https://skinsmc.s3.us-east-2.amazonaws.com/8df283373ff24f3ab62c1e8d93fbced6",
   "slim": true,
   "voice": {
    "sound": "minecraft:block.note_block.bass",
    "pitch": 0.8,
    "variance": 0.05,
    "every": 2,
    "volume": 0.6
   },
   "interaction": {
    "width": 0.8,
    "height": 2.0
   },
   "dialogue": "resonator_demo"
  }
 },
 "dialogues": {
  "alchemist_demo": {
   "start": "hello",
   "nodes": {
    "hello": {
     "emotion": "happy",
     "pose": "wave",
     "text": {
      "ru": "О, {name}! Добро пожаловать в лабораторию.{p} Я — {c:#c8bfe0}Алхимик{/c}, и я покажу, как печатается текст.",
      "en": "Oh, {name}! Welcome to the laboratory.{p} I am the {c:#c8bfe0}Alchemist{/c}, and I will show you how text is typed."
     },
     "next": "speed"
    },
    "speed": {
     "emotion": "neutral",
     "text": {
      "ru": "Текст идёт по буквам.{p:20} Можно делать паузы…{p:25} вот такие.{speed:4} Можно говорить медленно.{speed:1} Или{speed:0} выпалить всё разом!",
      "en": "Text appears letter by letter.{p:20} There can be pauses…{p:25} like this.{speed:4} It can be slow.{speed:1} Or{speed:0} blurt everything at once!"
     },
     "next": "colors"
    },
    "colors": {
     "emotion": "thinking",
     "pose": "think",
     "text": {
      "ru": "{c:gold}Цвета{/c} выделяют {c:red}важное{/c}, а эмоции меняются прямо в строке:{p} {emotion:happy}радость,{p} {emotion:angry}злость,{p} {emotion:sad}грусть,{p} {emotion:surprised}удивление!",
      "en": "{c:gold}Colours{/c} mark what is {c:red}important{/c}, and emotions change mid-line:{p} {emotion:happy}joy,{p} {emotion:angry}anger,{p} {emotion:sad}sadness,{p} {emotion:surprised}surprise!"
     },
     "next": "pages"
    },
    "pages": {
     "emotion": "neutral",
     "pose": "point",
     "text": {
      "ru": "Длинные реплики сами делятся на страницы. Когда текст не влезает в окно, внизу мигает стрелка, и я жду, пока ты нажмёшь пробел или ЛКМ. Shift сразу показывает всю страницу целиком, если читать по буквам надоело. Жесты вроде этого указующего пальца можно ставить на любую реплику, а позы — менять {pose:shrug}прямо посреди текста.",
      "en": "Long lines split into pages by themselves. When the text does not fit, an arrow blinks at the bottom and I wait for space or left click. Shift shows the whole page at once if letter by letter gets boring. Gestures like this pointing finger can go on any line, and poses can change {pose:shrug}right in the middle of the text."
     },
     "next": "bye"
    },
    "bye": {
     "emotion": "happy",
     "pose": "bow",
     "text": {
      "ru": "Вот и всё. Загляни к остальным — у каждого свой фокус.",
      "en": "That is all. Visit the others — each one has a trick of their own."
     },
     "next": "end"
    }
   }
  },
  "trapper_demo": {
   "start": "check",
   "nodes": {
    "check": {
     "if": [
      "flag:trapper_met"
     ],
     "else": "first",
     "emotion": "thinking",
     "pose": "nod",
     "actions": [
      "counter:trapper_visits+1"
     ],
     "text": {
      "ru": "Снова ты.",
      "en": "You again."
     },
     "next": "veteran"
    },
    "first": {
     "pose": "cross",
     "actions": [
      "flag:trapper_met",
      "counter:trapper_visits=1"
     ],
     "text": {
      "ru": "Стой. Я — {c:#29dfd6}Ловец{/c}. Я помню каждого, кто попал в мои сети.{p} Теперь и тебя.",
      "en": "Stop. I am the {c:#29dfd6}Trapper{/c}. I remember everyone caught in my nets.{p} Now you too."
     },
     "next": "ask"
    },
    "veteran": {
     "if": [
      "counter:trapper_visits>=3"
     ],
     "else": "ask",
     "emotion": "surprised",
     "pose": "surprised",
     "text": {
      "ru": "Ты здесь уже не в первый раз.{p} Счётчик это запомнил: условие counter сработало.",
      "en": "This is not your first visit.{p} The counter remembered it: the counter condition fired."
     },
     "next": "ask"
    },
    "ask": {
     "emotion": "neutral",
     "text": {
      "ru": "Что тебе нужно?",
      "en": "What do you want?"
     },
     "choices": [
      {
       "text": {
        "ru": "Что ты умеешь?",
        "en": "What can you do?"
       },
       "next": "skills"
      },
      {
       "text": {
        "ru": "Запомни, что я друг.",
        "en": "Remember me as a friend."
       },
       "if": [
        "!flag:trapper_friend"
       ],
       "actions": [
        "flag:trapper_friend"
       ],
       "next": "friend"
      },
      {
       "text": {
        "ru": "Забудь меня.",
        "en": "Forget me."
       },
       "if": [
        "flag:trapper_friend"
       ],
       "actions": [
        "unflag:trapper_friend",
        "unflag:trapper_met",
        "counter:trapper_visits=0"
       ],
       "next": "forget"
      },
      {
       "text": {
        "ru": "Ничего, пока.",
        "en": "Nothing, bye."
       },
       "next": "bye"
      }
     ]
    },
    "skills": {
     "pose": "talk",
     "text": {
      "ru": "Выборы ведут в разные ветки. Флаги и счётчики хранят ответы между разговорами, а условия прячут лишние варианты.",
      "en": "Choices lead to different branches. Flags and counters keep answers between talks, and conditions hide options that do not apply."
     },
     "next": "ask"
    },
    "friend": {
     "emotion": "happy",
     "pose": "nod",
     "text": {
      "ru": "Запомнил. Этот вариант исчез, зато появился «Забудь меня».",
      "en": "Remembered. That option is gone, and \"Forget me\" appeared instead."
     },
     "next": "ask"
    },
    "forget": {
     "emotion": "sad",
     "pose": "shake",
     "text": {
      "ru": "Как скажешь. Мы снова незнакомы.",
      "en": "As you wish. We are strangers again."
     },
     "next": "end"
    },
    "bye": {
     "pose": "wave",
     "text": {
      "ru": "Сети не любят суеты.",
      "en": "Nets do not like a fuss."
     },
     "next": "end"
    }
   }
  },
  "evoker_demo": {
   "start": "listen",
   "nodes": {
    "listen": {
     "emotion": "thinking",
     "pose": "think",
     "text": {
      "ru": "Тише, {name}…{p:15} слышишь?",
      "en": "Hush, {name}…{p:15} do you hear it?"
     },
     "next": "click"
    },
    "click": {
     "speaker": "narrator",
     "actions": [
      "sound:minecraft:block.sculk_sensor.clicking/0.8"
     ],
     "text": {
      "ru": "Где-то в глубине скалка что-то щёлкнуло.",
      "en": "Somewhere deep in the sculk, something clicked."
     },
     "next": "scare"
    },
    "scare": {
     "emotion": "surprised",
     "pose": "surprised",
     "actions": [
      "sound:minecraft:entity.warden.heartbeat/1.0"
     ],
     "text": {
      "ru": "{shake}{c:#5ff2e0}ОНО ПРОСЫПАЕТСЯ!{/c}{/shake}{p:20} {emotion:happy}…Шучу. Так выглядит дрожащий текст.",
      "en": "{shake}{c:#5ff2e0}IT IS WAKING UP!{/c}{/shake}{p:20} {emotion:happy}…Kidding. This is what shaking text looks like."
     },
     "next": "player"
    },
    "player": {
     "speaker": "player",
     "text": {
      "ru": "Зачем ты меня пугаешь?",
      "en": "Why are you scaring me?"
     },
     "next": "explain"
    },
    "explain": {
     "emotion": "happy",
     "pose": "laugh",
     "text": {
      "ru": "Чтобы показать: говорить может и игрок, и рассказчик без портрета.{page}А тег page начинает новую страницу вручную, даже если место ещё есть.",
      "en": "To show that the player and a narrator without a portrait can speak too.{page}And the page tag starts a new page by hand, even when there is room left."
     },
     "next": "bye"
    },
    "bye": {
     "emotion": "neutral",
     "pose": "bow",
     "actions": [
      "sound:minecraft:entity.evoker.prepare_summon/1.4"
     ],
     "text": {
      "ru": "Звуки, позы и эмоции можно повесить на любую реплику. Ступай.",
      "en": "Sounds, poses and emotions can be attached to any line. Go now."
     },
     "next": "end"
    }
   }
  },
  "resonator_demo": {
   "start": "menu",
   "nodes": {
    "menu": {
     "pose": "nod",
     "text": {
      "ru": "Я — Резонатор. Что проверим?",
      "en": "I am the Resonator. What shall we test?"
     },
     "choices": [
      {
       "text": {
        "ru": "Дай осколок эха",
        "en": "Give me an echo shard"
       },
       "actions": [
        "give:ECHO_SHARD*1"
       ],
       "next": "given"
      },
      {
       "text": {
        "ru": "Забери осколок эха",
        "en": "Take an echo shard"
       },
       "if": [
        "item:ECHO_SHARD>=1"
       ],
       "actions": [
        "take:ECHO_SHARD*1"
       ],
       "next": "taken"
      },
      {
       "text": {
        "ru": "Покажи позы",
        "en": "Show the poses"
       },
       "next": "poses"
      },
      {
       "text": {
        "ru": "Пока",
        "en": "Bye"
       },
       "next": "bye"
      }
     ]
    },
    "given": {
     "emotion": "happy",
     "pose": "point",
     "text": {
      "ru": "Держи. Условие item увидело осколок, и появился вариант «Забери».",
      "en": "Here. The item condition sees the shard, so \"Take\" appeared."
     },
     "next": "menu"
    },
    "taken": {
     "emotion": "thinking",
     "pose": "think",
     "text": {
      "ru": "Спасибо. Действие take забирает предметы.",
      "en": "Thanks. The take action removes items."
     },
     "next": "menu"
    },
    "poses": {
     "text": {
      "ru": "Выбери позу.",
      "en": "Pick a pose."
     },
     "choices": [
      {
       "text": {
        "ru": "Поклон",
        "en": "Bow"
       },
       "actions": [
        "pose:bow"
       ],
       "next": "poses"
      },
      {
       "text": {
        "ru": "Пожать плечами",
        "en": "Shrug"
       },
       "actions": [
        "pose:shrug"
       ],
       "next": "poses"
      },
      {
       "text": {
        "ru": "Посмеяться",
        "en": "Laugh"
       },
       "actions": [
        "pose:laugh"
       ],
       "next": "poses"
      },
      {
       "text": {
        "ru": "Ещё…",
        "en": "More…"
       },
       "next": "poses2"
      }
     ]
    },
    "poses2": {
     "text": {
      "ru": "Ещё позы.",
      "en": "More poses."
     },
     "choices": [
      {
       "text": {
        "ru": "Сердитый",
        "en": "Angry"
       },
       "actions": [
        "pose:angry",
        "emotion:angry"
       ],
       "next": "poses2"
      },
      {
       "text": {
        "ru": "Грустный",
        "en": "Sad"
       },
       "actions": [
        "pose:sad",
        "emotion:sad"
       ],
       "next": "poses2"
      },
      {
       "text": {
        "ru": "Сесть",
        "en": "Sit"
       },
       "actions": [
        "pose:sit"
       ],
       "next": "poses2"
      },
      {
       "text": {
        "ru": "Назад",
        "en": "Back"
       },
       "actions": [
        "emotion:neutral"
       ],
       "next": "menu"
      }
     ]
    },
    "bye": {
     "pose": "wave",
     "text": {
      "ru": "Резонанс любит тишину.",
      "en": "Resonance loves silence."
     },
     "next": "end"
    }
   }
  }
 }
};
