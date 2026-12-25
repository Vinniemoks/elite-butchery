/* =============================================================
   Elite Butchery — DEFAULT DATA
   -------------------------------------------------------------
   Change prices, stock and settings in the admin panel, not here.
   This is the copy shoppers get when the shop database cannot be
   reached. tools/sync.js rewrites it every night from the database.
   ============================================================= */
window.BUTCHERY_DEFAULTS = {
  "business": {
    "name": "Elite Butchery",
    "tagline": "Premium cuts, cut to order — fresh meat delivered across Nairobi.",
    "location": "Uthiru, Nairobi",
    "address": "Uthiru, Nairobi, Kenya",
    "phone": "+254 724 093 238",
    "whatsapp": "254724093238",
    "mpesaTill": "4094694",
    "mpesaName": "Savvy Vendors",
    "email": "",
    "maps": "https://share.google/fJHupcYnzKP6Agm3y",
    "hours": "Open daily: 9:00am – 11:00pm",
    "wholesale": "Hotels, butcheries & events — carcass and bulk rates on request.",
    "deliveryNote": "Free delivery within 1 km of our Uthiru shop · beyond 1 km, delivery charges apply · Pay on delivery",
    "deliveryAreas": [
      {
        "fee": 0,
        "name": "Within 1 km of the shop"
      },
      {
        "fee": null,
        "name": "Further than 1 km",
        "perKm": 30
      }
    ],
    "freeDeliveryThreshold": 10000,
    "estYear": "2023",
    "givebackPercent": 0
  },
  "products": [
    {
      "id": "beef",
      "name": "Beef",
      "swahili": "Nyama ya ng'ombe",
      "category": "Beef",
      "art": "beef",
      "img": "assets/img/beef-bone-in.jpg",
      "unit": "kg",
      "price": 850,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "Popular",
      "desc": "Freshly cut quality beef — ideal for stews, wet fry and hearty family meals.",
      "prep": [
        [
          "Stew pieces",
          "Wet fry strips",
          "Choma pieces"
        ],
        [
          "Trim the fat"
        ]
      ]
    },
    {
      "id": "beef-mince",
      "name": "Minced Meat",
      "swahili": "Kima",
      "category": "Beef",
      "art": "mince",
      "img": "assets/img/beef-mince.jpg",
      "unit": "kg",
      "price": 900,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Freshly ground lean beef for keema, burgers, samosas, bolognese and more."
    },
    {
      "id": "soup-bones",
      "name": "Soup Bones",
      "swahili": "Mifupa",
      "category": "Beef",
      "art": "beef",
      "img": "assets/img/soup-bones.jpg",
      "unit": "kg",
      "price": 300,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Meaty beef bones for rich, nourishing soups and broths."
    },
    {
      "id": "beef-blade",
      "name": "Beef Blade",
      "swahili": "Gichiri",
      "category": "Beef",
      "art": "beef",
      "img": "assets/img/beef-blade.jpg",
      "unit": "kg",
      "price": 900,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Bone-in blade (gichiri) — richly flavoured shoulder cut, excellent for stews and wet fry.",
      "prep": [
        [
          "Stew pieces",
          "Wet fry strips",
          "Leave whole"
        ],
        [
          "Trim the fat"
        ]
      ]
    },
    {
      "id": "ossobuco",
      "name": "Ossobuco",
      "swahili": "",
      "category": "Beef",
      "art": "beef",
      "img": "assets/img/ossobuco.jpg",
      "unit": "kg",
      "price": 900,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Cross-cut beef shank with marrow bone — perfect for slow-braised ossobuco and rich stews."
    },
    {
      "id": "t-bone",
      "name": "T-Bone Steak",
      "swahili": "",
      "category": "Beef",
      "art": "steak",
      "img": "assets/img/t-bone.jpg",
      "unit": "kg",
      "price": 999,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "Steakhouse",
      "desc": "Classic bone-in steak — tenderloin one side, strip the other. Built for the grill.",
      "prep": [
        [
          "Thin steaks",
          "Thick steaks"
        ],
        [
          "Trim the fat"
        ]
      ]
    },
    {
      "id": "ribeye",
      "name": "Ribeye Steak",
      "swahili": "",
      "category": "Beef",
      "art": "steak",
      "img": "assets/img/ribeye.jpg",
      "unit": "kg",
      "price": 999,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "Steakhouse",
      "desc": "Beautifully marbled and full-flavoured — the classic steak for grilling or pan-searing.",
      "prep": [
        [
          "Thin steaks",
          "Thick steaks"
        ],
        [
          "Trim the fat"
        ]
      ]
    },
    {
      "id": "beef-fillet",
      "name": "Beef Fillet",
      "swahili": "",
      "category": "Beef",
      "art": "steak",
      "img": "assets/img/beef-fillet.jpg",
      "unit": "kg",
      "price": 1500,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "Premium",
      "desc": "The most tender cut of all — lean, boneless and buttery. Ideal for fillet steaks and roasts.",
      "prep": [
        [
          "Steaks",
          "Strips",
          "Leave whole"
        ]
      ]
    },
    {
      "id": "goat-leg",
      "name": "Goat Leg",
      "swahili": "Mbuzi — mguu",
      "category": "Goat",
      "art": "goat",
      "img": "assets/img/goat-leg.jpg",
      "unit": "kg",
      "price": 999,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Whole goat leg — lean and tender, perfect for roasting or slow-cooked stews.",
      "prep": [
        [
          "Leave whole",
          "Stew pieces",
          "Choma pieces"
        ]
      ]
    },
    {
      "id": "goat-shoulder",
      "name": "Goat Shoulder",
      "swahili": "Mbuzi — bega",
      "category": "Goat",
      "art": "goat",
      "img": "assets/img/goat-shoulder.jpg",
      "unit": "kg",
      "price": 999,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Rich, well-marbled shoulder — ideal for braising, curries and wet fry.",
      "prep": [
        [
          "Stew pieces",
          "Wet fry pieces",
          "Choma pieces"
        ]
      ]
    },
    {
      "id": "goat-ribs",
      "name": "Goat Ribs",
      "swahili": "Mbuzi — mbavu",
      "category": "Goat",
      "art": "goat",
      "img": "assets/img/goat-ribs.jpg",
      "unit": "kg",
      "price": 950,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "Choma favourite",
      "desc": "Meaty goat ribs — the choma classic, best over an open flame.",
      "prep": [
        [
          "Choma slab",
          "Stew pieces"
        ]
      ]
    },
    {
      "id": "chicken-kienyeji",
      "name": "Kuku Kienyeji",
      "swahili": "Indigenous chicken",
      "category": "Chicken",
      "art": "chicken",
      "img": "assets/img/chicken-kienyeji.jpg",
      "unit": "kg",
      "price": 980,
      "step": 0.5,
      "min": 1,
      "available": true,
      "tag": "Free-range",
      "desc": "Free-range indigenous chicken — leaner, richer flavour, traditionally raised.",
      "prep": [
        [
          "Leave whole",
          "Cut into pieces"
        ]
      ]
    },
    {
      "id": "capon",
      "name": "Capon",
      "swahili": "",
      "category": "Chicken",
      "art": "chicken",
      "img": "assets/img/chicken-broiler.jpg",
      "unit": "each",
      "price": 650,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Plump, tender whole capon — a richer, meatier bird. Sold whole (KSh 600) or half (KSh 300).",
      "start": 1,
      "priceNote": "KSh 300 per half",
      "prep": [
        [
          "Leave whole",
          "Cut into pieces"
        ]
      ]
    },
    {
      "id": "chicken-boneless",
      "name": "Boneless Chicken",
      "swahili": "",
      "category": "Chicken",
      "art": "chicken",
      "img": "assets/img/chicken-boneless.jpg",
      "unit": "kg",
      "price": 850,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Skinless, boneless chicken fillets — quick to cook and perfect for any recipe.",
      "prep": [
        [
          "Leave whole",
          "Strips",
          "Cubes"
        ]
      ]
    },
    {
      "id": "chicken-thighs",
      "name": "Chicken Thighs",
      "swahili": "",
      "category": "Chicken",
      "art": "chicken",
      "img": "assets/img/chicken-thighs.jpg",
      "unit": "kg",
      "price": 800,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Juicy bone-in thighs — full of flavour for frying, roasting and stews."
    },
    {
      "id": "drumsticks",
      "name": "Chicken Drumsticks",
      "swahili": "",
      "category": "Chicken",
      "art": "chicken",
      "img": "assets/img/drumsticks.jpg",
      "unit": "kg",
      "price": 780,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "A family favourite — bone-in drumsticks for frying, roasting and stews."
    },
    {
      "id": "chicken-wings",
      "name": "Chicken Wings",
      "swahili": "",
      "category": "Chicken",
      "art": "chicken",
      "img": "assets/img/chicken-wings.jpg",
      "unit": "kg",
      "price": 750,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Fresh chicken wings — perfect for grilling, frying and party platters."
    },
    {
      "id": "liver",
      "name": "Liver",
      "swahili": "Maini",
      "category": "Offal",
      "art": "offal",
      "img": "assets/img/liver.jpg",
      "unit": "kg",
      "price": 900,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Fresh, iron-rich liver — pan-fry with onions or add to a hearty stew.",
      "prep": [
        [
          "Thin slices",
          "Cubes"
        ]
      ]
    },
    {
      "id": "fish-fillet",
      "name": "Fish Fillet",
      "swahili": "",
      "category": "Fish",
      "art": "fish",
      "img": "assets/img/fish-fillet.jpg",
      "unit": "kg",
      "price": 1750,
      "step": 0.5,
      "min": 0.5,
      "available": true,
      "tag": "",
      "desc": "Fresh, boneless fish fillet — clean and firm, ready for frying, grilling or curries."
    },
    {
      "id": "tilapia",
      "name": "Fresh Tilapia",
      "swahili": "Ngege",
      "category": "Fish",
      "art": "fish",
      "img": "assets/img/tilapia.jpg",
      "unit": "each",
      "price": 250,
      "step": 1,
      "min": 1,
      "available": true,
      "tag": "",
      "desc": "Whole fresh tilapia — from KSh 200 per piece, priced by size. Cleaned on request.",
      "priceFrom": true,
      "priceNote": "priced by size",
      "prep": [
        [
          "Small",
          "Medium",
          "Large"
        ],
        [
          "Cleaned"
        ]
      ]
    }
  ]
};
