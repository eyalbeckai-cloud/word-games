# משחקי מילים בעברית

שני משחקים לאנדרואיד: **מפולת מילים** (`apps/cascade`) ו**חוגה** (`apps/wheel`).

- `apps/<app>/www` – קוד המשחק (HTML/JS). `ads-config.js` – מזהי יחידות AdMob. `admob-app-id.txt` – מזהה האפליקציה ב-AdMob.
- `build.sh` – בונה את שני קובצי ה-AAB (לא חתומים) ב-GitHub Actions ומעלה אותם לענף `builds`.
- `docs/` – האתר ומדיניות הפרטיות (GitHub Pages).
- `store/` – גרפיקה לדף החנות.

מאגר המילים מבוסס על [wordfreq](https://github.com/rspeer/wordfreq) (CC BY-SA 4.0).
