import type { Scenario } from "@/pack/types";

// docs/02_ASSAM_PACK.md section 6, generated from the doc's tables (not typed by hand) so the text is copied exactly.
// J1 (road) is the scored scenario and mirrors the RUDAS judgment question. J2 to J8 are practice scenarios.
export const judgmentScenarios: Scenario[] = [
  {
    "id": "J1",
    "photo": "highway",
    "scored": true,
    "question": {
      "as": "এই ডাঙৰ ৰাস্তাটো পাৰ হ'ব লাগে। আপুনি কি কৰিব?",
      "en": "You need to cross this busy road. What will you do?"
    },
    "options": [
      {
        "label": {
          "as": "দুয়োফালে গাড়ী চাম",
          "en": "Look both ways for vehicles"
        },
        "kind": "key",
        "icon": "Eye"
      },
      {
        "label": {
          "as": "গাড়ী নথকালৈ ৰ'ম",
          "en": "Wait until there are no vehicles"
        },
        "kind": "extra",
        "icon": "Hourglass"
      },
      {
        "label": {
          "as": "কাৰোবাৰ সহায় ল'ম",
          "en": "Ask someone to help me"
        },
        "kind": "extra",
        "icon": "Users"
      },
      {
        "label": {
          "as": "দৌৰি পাৰ হ'ম",
          "en": "Run across"
        },
        "kind": "unsafe",
        "icon": "Zap"
      }
    ]
  },
  {
    "id": "J2",
    "photo": "elephants_crossing",
    "scored": false,
    "question": {
      "as": "ৰাস্তাত বনৰীয়া হাতী ওলাইছে। আপুনি কি কৰিব?",
      "en": "Wild elephants are on the road. What will you do?"
    },
    "options": [
      {
        "label": {
          "as": "দূৰত ৰৈ থাকিম",
          "en": "Stay far away and wait"
        },
        "kind": "key",
        "icon": "Hand"
      },
      {
        "label": {
          "as": "আন মানুহক জনাম",
          "en": "Tell other people"
        },
        "kind": "extra",
        "icon": "Megaphone"
      },
      {
        "label": {
          "as": "ওচৰলৈ গৈ চাম",
          "en": "Go closer to look"
        },
        "kind": "unsafe",
        "icon": "Footprints"
      },
      {
        "label": {
          "as": "শিল দলিয়াম",
          "en": "Throw stones"
        },
        "kind": "unsafe",
        "icon": "Mountain"
      }
    ]
  },
  {
    "id": "J3",
    "photo": "bamboo_bridge",
    "scored": false,
    "question": {
      "as": "এই বাঁহৰ সাঁকোখন পাৰ হ'ব লাগে। আপুনি কি কৰিব?",
      "en": "You need to cross this bamboo bridge. What will you do?"
    },
    "options": [
      {
        "label": {
          "as": "লাহে লাহে খোজ দিম",
          "en": "Walk slowly"
        },
        "kind": "key",
        "icon": "Footprints"
      },
      {
        "label": {
          "as": "বাঁহত ধৰি যাম",
          "en": "Hold the rail"
        },
        "kind": "extra",
        "icon": "Grab"
      },
      {
        "label": {
          "as": "দৌৰি যাম",
          "en": "Run"
        },
        "kind": "unsafe",
        "icon": "Zap"
      },
      {
        "label": {
          "as": "গধুৰ বোজা লৈ অকলে যাম",
          "en": "Go alone with a heavy load"
        },
        "kind": "unsafe",
        "icon": "Package"
      }
    ]
  },
  {
    "id": "J4",
    "photo": "flood_home",
    "scored": false,
    "question": {
      "as": "ঘৰৰ চাৰিওফালে বানপানী। আপুনি কি কৰিব?",
      "en": "There is flood water all around the house. What will you do?"
    },
    "options": [
      {
        "label": {
          "as": "ওখ ঠাইত থাকিম",
          "en": "Stay on high ground"
        },
        "kind": "key",
        "icon": "ArrowUpFromLine"
      },
      {
        "label": {
          "as": "পৰিয়ালক মাতিম",
          "en": "Call my family"
        },
        "kind": "extra",
        "icon": "Phone"
      },
      {
        "label": {
          "as": "পানীত নামি খোজ কাঢ়ি যাম",
          "en": "Walk through the water"
        },
        "kind": "unsafe",
        "icon": "Waves"
      },
      {
        "label": {
          "as": "বানপানী খাম",
          "en": "Drink the flood water"
        },
        "kind": "unsafe",
        "icon": "GlassWater"
      }
    ]
  },
  {
    "id": "J5",
    "photo": "hearth",
    "scored": false,
    "question": {
      "as": "চৌকাত জুই জ্বলি আছে, আপুনি বাহিৰলৈ যাব। কি কৰিব?",
      "en": "The hearth is burning and you are going out. What will you do?"
    },
    "options": [
      {
        "label": {
          "as": "জুই নুমাই যাম",
          "en": "Put the fire out first"
        },
        "kind": "key",
        "icon": "FlameKindling"
      },
      {
        "label": {
          "as": "কাৰোবাক চাবলৈ ক'ম",
          "en": "Ask someone to watch it"
        },
        "kind": "extra",
        "icon": "Users"
      },
      {
        "label": {
          "as": "এনেয়ে এৰি যাম",
          "en": "Just leave it"
        },
        "kind": "unsafe",
        "icon": "DoorOpen"
      },
      {
        "label": {
          "as": "জুইৰ ওচৰত কাপোৰ থৈ যাম",
          "en": "Leave cloth near the fire"
        },
        "kind": "unsafe",
        "icon": "Shirt"
      }
    ]
  },
  {
    "id": "J6",
    "photo": "lantern",
    "scored": false,
    "question": {
      "as": "ৰাতি লেমটো জ্বলি আছে, শুবৰ সময় হ'ল। কি কৰিব?",
      "en": "The lantern is lit and it is time to sleep. What will you do?"
    },
    "options": [
      {
        "label": {
          "as": "লেম নুমাই শুম",
          "en": "Put it out before sleeping"
        },
        "kind": "key",
        "icon": "Moon"
      },
      {
        "label": {
          "as": "আঠুৱাৰ পৰা আঁতৰাই থম",
          "en": "Keep it away from the mosquito net"
        },
        "kind": "extra",
        "icon": "MoveHorizontal"
      },
      {
        "label": {
          "as": "বিচনাৰ ওচৰত জ্বলাই থম",
          "en": "Leave it burning next to the bed"
        },
        "kind": "unsafe",
        "icon": "BedDouble"
      }
    ]
  },
  {
    "id": "J7",
    "photo": "level_crossing",
    "scored": false,
    "question": {
      "as": "ৰেল গেট বন্ধ হৈ আছে। আপুনি কি কৰিব?",
      "en": "The railway gate is closed. What will you do?"
    },
    "options": [
      {
        "label": {
          "as": "গেট খোলালৈ ৰ'ম",
          "en": "Wait until the gate opens"
        },
        "kind": "key",
        "icon": "Hourglass"
      },
      {
        "label": {
          "as": "ৰেল আহিছে নে নাই চাম",
          "en": "Look for the train"
        },
        "kind": "extra",
        "icon": "Eye"
      },
      {
        "label": {
          "as": "গেটৰ তলেদি পাৰ হ'ম",
          "en": "Go under the gate"
        },
        "kind": "unsafe",
        "icon": "ArrowDownToLine"
      }
    ]
  },
  {
    "id": "J8",
    "photo": "pond",
    "scored": false,
    "question": {
      "as": "পিয়াহ লাগিছে। ওচৰত পুখুৰী আছে। কি কৰিব?",
      "en": "You are thirsty and there is a pond nearby. What will you do?"
    },
    "options": [
      {
        "label": {
          "as": "পানী উতলাই খাম",
          "en": "Boil the water first"
        },
        "kind": "key",
        "icon": "CookingPot"
      },
      {
        "label": {
          "as": "দমকলৰ পানী খাম",
          "en": "Drink from the hand pump instead"
        },
        "kind": "extra",
        "icon": "Droplets"
      },
      {
        "label": {
          "as": "পুখুৰীৰ পানী পোনে পোনে খাম",
          "en": "Drink straight from the pond"
        },
        "kind": "unsafe",
        "icon": "GlassWater"
      }
    ]
  }
];
