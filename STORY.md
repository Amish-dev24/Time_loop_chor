# Time Loop Chor — Area wali Story ka Plan

Maqsad: har player ko lage ke kahani *us ke apne ilaqe* mein chal rahi hai. Hum consent ke
baad sirf **area ka naam + motay coordinates** (~1km) rakhte hain — ghar ka theek pata kabhi nahi.
Is thodi maloomat se hum scenes aur kahani ko player ke area ke mutabiq dikha sakte hain.

## 1. Idea (ek line)
Ek chor jo "time loop" mein phansa hai, apne he sheher/ilaqe ki mash-hoor jagahon se
khazana churaता hai — har level ek nayi jagah, player ke apne area ke rang/naam ke saath.

## 2. Data jo hamare paas hai
- `area` — misal "Johar Town, Punjab, Pakistan" (locality, subdivision, country)
- `lat,lng` — motay (2 decimal, ~1km) — sirf andaza, naqshe/hisaab ke liye
- Ye admin page par nazar aata hai; players ko sirf apna area-flavour dikhta hai.

## 3. Area → Story, teen darje (jo mile wahi istemal karo)
1. **Mulk (country)** — hamesha mil jata hai. Zabaan ka lehja, naam, rang.
   - misal: Pakistan → "Lahori Haveli", Urdu/Punjabi tadka; India → alag; warna "Purana Sheher".
2. **Sheher / subdivision** — intro card par naam: "Aaj ki raat: *Lahore*."
3. **Locality (area)** — sab se khaas touch: "*Johar Town* ki gali se shuruaat."

Jahan koi darja na mile (guest / permission nahi), wahan **aam "Purana Sheher"** theme chale —
game phir bhi mukammal, bas area-flavour ke baghair.

## 4. Kahan dikhayें (game mein jagah)
- **Level intro card** (pehle se maujood "Nayi cheez" card ki tarah): 1 line jisme area ka naam.
  - "Loop 3 — *Johar Town* ka purana ghar. 30 second. Nikal jao."
- **Win/End line**: "*Lahore* saaf! Agli jagah taiyar hai."
- **Theme rang/naam**: THEMES (scene.js) mein pehle se 4 theme hain — inhein area-darje se chunो
  (mulk/sheher ke mutabiq palette + haveli ka naam).
- (Baad mein) **chhoti kahani**: 3-4 levels ka ek arc — "pehle ghar → bazaar → haveli → qila".

## 5. Content kaise banega (bina har sheher ka alag kaam kiye)
- **Templates + tokens**: ek line template, aur `{area}`, `{city}`, `{country}` bhar do.
  - `"{area} ki gali — chup chaap andar jao."` → har jagah khud ban jati hai.
- Mulk ke hisaab se chhoti **word-list** (3-4 mulk + default): haveli/jagah ke naam, 1-2 jumle.
- Koi bhaari asset nahi — abhi sirf **alfaaz + rang** (game ka apna code-painted art).
- Aage chahें to area ke mutabiq **background scene** (code se, image nahi) badlo.

## 6. Privacy (usool)
- Area sirf flavour ke liye; kabhi ghar ka theek pata nahi, coords hamesha motay.
- Player ko board/kisi ko email ya exact location nazar nahi aati.
- Jo share na kare, us ka tajurba poora — bas aam theme.

## 7. Technical (jab banayें)
- `online.js`/save mein `acct` ke sath area aata hai (login response mein). Use `save.data`
  mein area rakho (ya login par `acctArea`).
- `levels.js` ke intro/`T` strings ko template bana do; `main.js` ke intro card + win line
  mein `{area}` bhar do.
- `scene.js` THEMES ko area-darje se map karne ke liye ek chhota `themeFor(country)`.
- Fallback: area na ho to default theme + aam alfaaz.

## 8. Qadam (tajweez)
1. **MVP (chhota)**: intro card + win line mein area ka naam (country/city/locality jo mile).
2. Mulk ke hisaab se theme palette + haveli ka naam.
3. 3-4 level ka chhota kahani-arc, templates se.
4. (Optional) area ke mutabiq code-scene background.

Mashwara: pehle **MVP** (qadam 1) — thoda kaam, foran farq nazar aata hai. Baqi baad mein.

---

# Kahani (Storyline) — har level ki (ur + en)

## Opening (intro monologue — audio ke liye script)
**UR:** "Raat ke teen baje. Purani haveli. Darwaza khula — par andar waqt ruk gaya.
Har tees second mein raat dobara shuru hoti hai… aur main, apne hi sayon ke saath.
Jo kadam main pehle utha chuka, woh saya ban kar dohrata hai. Main akela chor nahi —
main apni hi fauj hoon. Aaj poori haveli khali hogi… ya main hamesha ke liye is loop mein."

**EN:** "Three in the morning. An old haveli. The door swings open — but inside, time has stopped.
Every thirty seconds the night begins again… and I am not alone. Each step I have already taken
returns as a shadow, repeating. I am not one thief — I am my own small army.
Tonight the whole haveli empties… or I stay trapped in this loop forever."

## Level arc
| # | Level | Intro (UR) | Win (UR) |
|---|-------|-----------|----------|
| 1 | Pehla Saya | "Pehli baar waqt palta. Saamne khud main — mera pehla saya. Ab hum do hain." | "Pehla khazana haasil. Saya muskuraya… ya woh main tha?" |
| 2 | Do Darwaze | "Do darwaze, ek chor. Jab tak purana saya plate dabaye, naya aage barhe." | "Dono darwaze khul gaye. Haveli andar bula rahi hai." |
| 3 | Laal Lakeer | "Farsh par laal lakeerein — laser. Loop ki taal pakdo, warna raakh." | "Lakeerein cheer di. Aage roshni kam, khatra zyada." |
| 4 | Chowkidar | "Buddha chowkidar, peeli laltain. Nazar se bacho — ya apna saya saamne kar do." | "Chowkidar apni hi gasht mein uljha. Hum aage nikal gaye." |
| 5 | Teesri Aankh | "Deewaron ki teesri aankh — camere, laal roshni. Jahan dekhen, wahan ruk jao." | "Camere andhe ho gaye. Haveli ka dil kareeb hai." |
| 6 | Tehkhana | "Seedhiyan neeche… thanda tehkhana. Yahan purane raaz aur purane saye dafan hain." | "Tehkhana khali. Sayon ki ginti barhti ja rahi hai." |
| 7 | Zanjeer | "Ek saya doosre ko kholta hai, woh teesre ko — ek zanjeer. Ek toota to sab ruk jayenge." | "Zanjeer poori. Main ab khud ek fauj — sab mere purane aks." |
| 8 | Sheesh Mahal | "Sheesh Mahal. Har taraf main hi main. Kaun asli, kaun aks — khud ko pehchano." | "Aaine chhod diye. Sirf asli chor aage barha." |
| 9 | Aakhri Pehra | "Aakhri pehra — sab se tez nazar, sab se sakht. Is ke baad sirf khazana." | "Pehra toot gaya. Darwaza khula. Ek aur loop, aur sab khatam." |
| 10 | Haveli Ka Khazana | "Haveli ka asli khazana saamne. Utha lo, aur loop se nikal jao — hamesha ke liye." | "Haveli khali. Waqt chal pada. Par ek saya abhi bhi andar ghoomta hai… agle chor ka intezaar." |

## Level arc (EN)
| # | Level | Intro (EN) | Win (EN) |
|---|-------|-----------|----------|
| 1 | First Echo | "Time folds for the first time. There I am — my first shadow. Now we are two." | "First treasure, taken. The shadow smiled… or was that me?" |
| 2 | Two Doors | "Two doors, one thief. While the old shadow holds a plate, the new one slips ahead." | "Both doors open. The haveli calls me deeper." |
| 3 | Red Line | "Red lines across the floor — lasers. Catch the loop's rhythm, or burn." | "The lines are cut. Ahead: less light, more danger." |
| 4 | The Watchman | "An old watchman, a yellow lamp. Dodge his gaze — or feed him your shadow." | "The watchman lost himself in his own round. We moved on." |
| 5 | Third Eye | "The walls have a third eye — cameras, red light. Freeze where they look." | "The cameras are blind. The heart of the haveli is near." |
| 6 | The Cellar | "Stairs down… a cold cellar, where old secrets and old shadows both lie buried." | "The cellar is empty. My shadows keep multiplying." |
| 7 | The Chain | "One shadow frees the next, and the next — a chain. Break one and all freeze." | "The chain holds. I am an army now — all of them, me." |
| 8 | Hall of Mirrors | "The Hall of Mirrors. Me, everywhere. Which is real, which a reflection — know yourself." | "I left the mirrors behind. Only the real thief walked on." |
| 9 | Last Watch | "The last watch — the sharpest eyes, the hardest guard. Beyond it, only treasure." | "The watch is broken. The door stands open. One more loop, and it ends." |
| 10 | Haveli Treasure | "The haveli's true treasure, before me. Take it, and step out of the loop — for good." | "The haveli is empty. Time moves again. Yet one shadow still wanders inside… waiting for the next thief." |

## Twist (end)
Aakhri level ke win par ye ishara: jo "saye" player istemal karta raha, woh uske apne purane aks the —
aur ab player khud agle loop ka saya ban jata hai. Loop kabhi poora band nahi hota; agla chor aata hai.
