// Story flavour shown on the level intro card (in) and the win screen (win).
// Indexed 0-9 to match LEVELS. Level 0 is the tutorial, so its lines rarely surface.
// Opening story, shown as a cutscene the first time the player presses Play (with the recorded narration).
export const INTRO = {
  ur: ['Raat ke teen baje. Purani haveli.', 'Darwaza khula, par andar waqt ruk gaya.', 'Har tees second mein raat dobara shuru hoti hai.', 'Aur main, apne hi sayon ke saath.', 'Aaj poori haveli khali hogi.'],
  en: ['Three in the morning. An old haveli.', 'The door opens, but inside, time has stopped.', 'Every thirty seconds the night begins again.', 'And I am not alone \u2014 my shadows repeat.', 'Tonight, the whole haveli empties.'],
};
export const STORY = {
  ur: [
    { in: 'Pehli baar waqt palta. Saamne khud main \u2014 mera pehla saya. Ab hum do hain.', win: 'Pehla khazana haasil. Saya muskuraya\u2026 ya woh main tha?' },
    { in: 'Do darwaze, ek chor. Jab tak purana saya plate dabaye, naya aage barhe.', win: 'Dono darwaze khul gaye. Haveli andar bula rahi hai.' },
    { in: 'Farsh par laal lakeerein \u2014 laser. Loop ki taal pakdo, warna raakh.', win: 'Lakeerein cheer di. Aage roshni kam, khatra zyada.' },
    { in: 'Buddha chowkidar, peeli laltain. Nazar se bacho \u2014 ya apna saya saamne kar do.', win: 'Chowkidar apni hi gasht mein uljha. Hum aage nikal gaye.' },
    { in: 'Deewaron ki teesri aankh \u2014 camere, laal roshni. Jahan dekhen, wahan ruk jao.', win: 'Camere andhe ho gaye. Haveli ka dil kareeb hai.' },
    { in: 'Seedhiyan neeche\u2026 thanda tehkhana. Yahan purane raaz aur purane saye dafan hain.', win: 'Tehkhana khali. Sayon ki ginti barhti ja rahi hai.' },
    { in: 'Ek saya doosre ko kholta hai, woh teesre ko \u2014 ek zanjeer. Ek toota to sab ruk jayenge.', win: 'Zanjeer poori. Main ab khud ek fauj \u2014 sab mere purane aks.' },
    { in: 'Sheesh Mahal. Har taraf main hi main. Kaun asli, kaun aks \u2014 khud ko pehchano.', win: 'Aaine chhod diye. Sirf asli chor aage barha.' },
    { in: 'Aakhri pehra \u2014 sab se tez nazar, sab se sakht. Is ke baad sirf khazana.', win: 'Pehra toot gaya. Darwaza khula. Ek aur loop, aur sab khatam.' },
    { in: 'Haveli ka asli khazana saamne. Utha lo, aur loop se nikal jao \u2014 hamesha ke liye.', win: 'Haveli khali. Waqt chal pada. Par ek saya abhi bhi andar ghoomta hai\u2026 agle chor ka intezaar.' },
  ],
  en: [
    { in: 'Time folds for the first time. There I am \u2014 my first shadow. Now we are two.', win: 'First treasure, taken. The shadow smiled\u2026 or was that me?' },
    { in: 'Two doors, one thief. While the old shadow holds a plate, the new one slips ahead.', win: 'Both doors open. The haveli calls me deeper.' },
    { in: 'Red lines across the floor \u2014 lasers. Catch the loop\u2019s rhythm, or burn.', win: 'The lines are cut. Ahead: less light, more danger.' },
    { in: 'An old watchman, a yellow lamp. Dodge his gaze \u2014 or feed him your shadow.', win: 'The watchman lost himself in his own round. We moved on.' },
    { in: 'The walls have a third eye \u2014 cameras, red light. Freeze where they look.', win: 'The cameras are blind. The heart of the haveli is near.' },
    { in: 'Stairs down\u2026 a cold cellar, where old secrets and old shadows both lie buried.', win: 'The cellar is empty. My shadows keep multiplying.' },
    { in: 'One shadow frees the next, and the next \u2014 a chain. Break one and all freeze.', win: 'The chain holds. I am an army now \u2014 all of them, me.' },
    { in: 'The Hall of Mirrors. Me, everywhere. Which is real, which a reflection \u2014 know yourself.', win: 'I left the mirrors behind. Only the real thief walked on.' },
    { in: 'The last watch \u2014 the sharpest eyes, the hardest guard. Beyond it, only treasure.', win: 'The watch is broken. The door stands open. One more loop, and it ends.' },
    { in: 'The haveli\u2019s true treasure, before me. Take it, and step out of the loop \u2014 for good.', win: 'The haveli is empty. Time moves again. Yet one shadow still wanders inside\u2026 waiting for the next thief.' },
  ],
};
