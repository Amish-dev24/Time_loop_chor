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
