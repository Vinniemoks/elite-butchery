-- Generated from assets/js/data.js by tools/seed-sql.js. Run after schema.sql.
insert into public.shop_products (id, name, swahili, category, description, art, img, unit, price, price_from, price_note, step, min, start_qty, available, tag, prep, sort)
select id, name, swahili, category, description, art, img, unit, price, price_from, price_note, step, min, start_qty, available, tag, prep, sort from jsonb_populate_recordset(null::public.shop_products, $seed$[
  {"id":"beef","name":"Beef","swahili":"Nyama ya ng'ombe","category":"Beef","description":"Freshly cut quality beef — ideal for stews, wet fry and hearty family meals.","art":"beef","img":"assets/img/beef-bone-in.jpg","unit":"kg","price":850,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"Popular","prep":[["Stew pieces","Wet fry strips","Choma pieces"],["Trim the fat"]],"sort":0},
  {"id":"beef-mince","name":"Minced Meat","swahili":"Kima","category":"Beef","description":"Freshly ground lean beef for keema, burgers, samosas, bolognese and more.","art":"mince","img":"assets/img/beef-mince.jpg","unit":"kg","price":900,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[],"sort":1},
  {"id":"soup-bones","name":"Soup Bones","swahili":"Mifupa","category":"Beef","description":"Meaty beef bones for rich, nourishing soups and broths.","art":"beef","img":"assets/img/soup-bones.jpg","unit":"kg","price":300,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[],"sort":2},
  {"id":"beef-blade","name":"Beef Blade","swahili":"Gichiri","category":"Beef","description":"Bone-in blade (gichiri) — richly flavoured shoulder cut, excellent for stews and wet fry.","art":"beef","img":"assets/img/beef-blade.jpg","unit":"kg","price":900,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[["Stew pieces","Wet fry strips","Leave whole"],["Trim the fat"]],"sort":3},
  {"id":"ossobuco","name":"Ossobuco","swahili":"","category":"Beef","description":"Cross-cut beef shank with marrow bone — perfect for slow-braised ossobuco and rich stews.","art":"beef","img":"assets/img/ossobuco.jpg","unit":"kg","price":900,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[],"sort":4},
  {"id":"t-bone","name":"T-Bone Steak","swahili":"","category":"Beef","description":"Classic bone-in steak — tenderloin one side, strip the other. Built for the grill.","art":"steak","img":"assets/img/t-bone.jpg","unit":"kg","price":999,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"Steakhouse","prep":[["Thin steaks","Thick steaks"],["Trim the fat"]],"sort":5},
  {"id":"ribeye","name":"Ribeye Steak","swahili":"","category":"Beef","description":"Beautifully marbled and full-flavoured — the classic steak for grilling or pan-searing.","art":"steak","img":"assets/img/ribeye.jpg","unit":"kg","price":999,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"Steakhouse","prep":[["Thin steaks","Thick steaks"],["Trim the fat"]],"sort":6},
  {"id":"beef-fillet","name":"Beef Fillet","swahili":"","category":"Beef","description":"The most tender cut of all — lean, boneless and buttery. Ideal for fillet steaks and roasts.","art":"steak","img":"assets/img/beef-fillet.jpg","unit":"kg","price":1500,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"Premium","prep":[["Steaks","Strips","Leave whole"]],"sort":7},
  {"id":"goat-leg","name":"Goat Leg","swahili":"Mbuzi — mguu","category":"Goat","description":"Whole goat leg — lean and tender, perfect for roasting or slow-cooked stews.","art":"goat","img":"assets/img/goat-leg.jpg","unit":"kg","price":999,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[["Leave whole","Stew pieces","Choma pieces"]],"sort":8},
  {"id":"goat-shoulder","name":"Goat Shoulder","swahili":"Mbuzi — bega","category":"Goat","description":"Rich, well-marbled shoulder — ideal for braising, curries and wet fry.","art":"goat","img":"assets/img/goat-shoulder.jpg","unit":"kg","price":999,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[["Stew pieces","Wet fry pieces","Choma pieces"]],"sort":9},
  {"id":"goat-ribs","name":"Goat Ribs","swahili":"Mbuzi — mbavu","category":"Goat","description":"Meaty goat ribs — the choma classic, best over an open flame.","art":"goat","img":"assets/img/goat-ribs.jpg","unit":"kg","price":950,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"Choma favourite","prep":[["Choma slab","Stew pieces"]],"sort":10},
  {"id":"chicken-kienyeji","name":"Kuku Kienyeji","swahili":"Indigenous chicken","category":"Chicken","description":"Free-range indigenous chicken — leaner, richer flavour, traditionally raised.","art":"chicken","img":"assets/img/chicken-kienyeji.jpg","unit":"kg","price":980,"price_from":false,"price_note":"","step":0.5,"min":1,"start_qty":null,"available":true,"tag":"Free-range","prep":[["Leave whole","Cut into pieces"]],"sort":11},
  {"id":"capon","name":"Capon","swahili":"","category":"Chicken","description":"Plump, tender whole capon — a richer, meatier bird. Sold whole (KSh 600) or half (KSh 300).","art":"chicken","img":"assets/img/chicken-broiler.jpg","unit":"each","price":650,"price_from":false,"price_note":"KSh 300 per half","step":0.5,"min":0.5,"start_qty":1,"available":true,"tag":"","prep":[["Leave whole","Cut into pieces"]],"sort":12},
  {"id":"chicken-boneless","name":"Boneless Chicken","swahili":"","category":"Chicken","description":"Skinless, boneless chicken fillets — quick to cook and perfect for any recipe.","art":"chicken","img":"assets/img/chicken-boneless.jpg","unit":"kg","price":850,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[["Leave whole","Strips","Cubes"]],"sort":13},
  {"id":"chicken-thighs","name":"Chicken Thighs","swahili":"","category":"Chicken","description":"Juicy bone-in thighs — full of flavour for frying, roasting and stews.","art":"chicken","img":"assets/img/chicken-thighs.jpg","unit":"kg","price":800,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[],"sort":14},
  {"id":"drumsticks","name":"Chicken Drumsticks","swahili":"","category":"Chicken","description":"A family favourite — bone-in drumsticks for frying, roasting and stews.","art":"chicken","img":"assets/img/drumsticks.jpg","unit":"kg","price":780,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[],"sort":15},
  {"id":"chicken-wings","name":"Chicken Wings","swahili":"","category":"Chicken","description":"Fresh chicken wings — perfect for grilling, frying and party platters.","art":"chicken","img":"assets/img/chicken-wings.jpg","unit":"kg","price":750,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[],"sort":16},
  {"id":"liver","name":"Liver","swahili":"Maini","category":"Offal","description":"Fresh, iron-rich liver — pan-fry with onions or add to a hearty stew.","art":"offal","img":"assets/img/liver.jpg","unit":"kg","price":900,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[["Thin slices","Cubes"]],"sort":17},
  {"id":"fish-fillet","name":"Fish Fillet","swahili":"","category":"Fish","description":"Fresh, boneless fish fillet — clean and firm, ready for frying, grilling or curries.","art":"fish","img":"assets/img/fish-fillet.jpg","unit":"kg","price":1750,"price_from":false,"price_note":"","step":0.5,"min":0.5,"start_qty":null,"available":true,"tag":"","prep":[],"sort":18},
  {"id":"tilapia","name":"Fresh Tilapia","swahili":"Ngege","category":"Fish","description":"Whole fresh tilapia — from KSh 200 per piece, priced by size. Cleaned on request.","art":"fish","img":"assets/img/tilapia.jpg","unit":"each","price":250,"price_from":true,"price_note":"priced by size","step":1,"min":1,"start_qty":null,"available":true,"tag":"","prep":[["Small","Medium","Large"],["Cleaned"]],"sort":19}
]$seed$::jsonb)
on conflict (id) do nothing;

insert into public.shop_settings (id, data) values (1, $seed${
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
}$seed$::jsonb)
on conflict (id) do nothing;
