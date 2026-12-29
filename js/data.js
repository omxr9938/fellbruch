// Fellbruch: Spieldaten und Balance. Alle Werte zum Tunen stehen hier.
window.F = {};
F.TEAMS = [
  { name: 'Rot', color: 0xff3b1f, css: '#ff5338' },
  { name: 'Blau', color: 0x2f8dff, css: '#4aa8ff' },
];
// price: Gold im Menü (0 = von Anfang an), snd: [Länge, Klangfarbe, Lautstärke, Ton von, Ton bis, Nachhall]
F.CLASSES = { sturm: 'Sturmgewehr', mp: 'Maschinenpistole', schrot: 'Schrotflinte', praez: 'Scharfschütze', schwer: 'Schwere Waffe', pistole: 'Pistole', granate: 'Granate' };
F.WEAPONS = {
  dohle:   { name: 'M4A1', cls: 'sturm', price: 0, dmg: 23, rpm: 700, mag: 30, reload: 2.0, spread: 1.7, ads: .45, kick: .72, pellets: 1, near: 25, far: 60, min: .6, zoom: 52, auto: true, move: 1, snd: [.16, 2600, .8, 190, 50, .35], text: 'Verlässlich auf jede Distanz.' },
  ak:      { name: 'AK-47', cls: 'sturm', price: 0, dmg: 29, rpm: 600, mag: 30, reload: 2.3, spread: 2.1, ads: .6, kick: 1.05, pellets: 1, near: 26, far: 62, min: .6, zoom: 54, auto: true, move: .98, snd: [.2, 1900, .95, 150, 40, .45], text: 'Mehr Wucht, mehr Rückstoß.' },
  aug:     { name: 'AUG', cls: 'sturm', price: 1800, dmg: 24, rpm: 680, mag: 42, reload: 2.4, spread: 1.5, ads: .32, kick: .6, pellets: 1, near: 30, far: 70, min: .65, zoom: 42, auto: true, move: 1, snd: [.15, 3000, .75, 210, 60, .3], text: 'Großes Magazin, sehr ruhig beim Zielen.' },
  scar:    { name: 'SCAR-H', cls: 'sturm', price: 3200, dmg: 36, rpm: 550, mag: 20, reload: 2.2, spread: 1.9, ads: .35, kick: 1.2, pellets: 1, near: 34, far: 80, min: .7, zoom: 48, auto: true, move: .97, snd: [.22, 2100, 1, 160, 38, .5], text: 'Schweres Kaliber, drei Treffer reichen beim Menschen.' },
  elster:  { name: 'MPX', cls: 'mp', price: 0, dmg: 17, rpm: 900, mag: 36, reload: 1.7, spread: 2.5, ads: 1.2, kick: .55, pellets: 1, near: 14, far: 38, min: .45, zoom: 58, auto: true, move: 1.08, snd: [.09, 1500, .4, 220, 90, .12], text: 'Leise, leicht und schnell.' },
  mp5:     { name: 'MP5', cls: 'mp', price: 900, dmg: 20, rpm: 800, mag: 30, reload: 1.8, spread: 1.9, ads: .8, kick: .45, pellets: 1, near: 16, far: 42, min: .5, zoom: 56, auto: true, move: 1.07, snd: [.1, 3400, .55, 260, 80, .2], text: 'Kaum Rückstoß, trifft genau.' },
  uzi:     { name: 'Uzi', cls: 'mp', price: 1200, dmg: 18, rpm: 1050, mag: 40, reload: 1.9, spread: 3.2, ads: 1.8, kick: .75, pellets: 1, near: 11, far: 30, min: .4, zoom: 62, auto: true, move: 1.1, snd: [.09, 4000, .55, 300, 100, .18], text: 'Bleiregen auf kurze Distanz.' },
  p90:     { name: 'P90', cls: 'mp', price: 2600, dmg: 18, rpm: 950, mag: 50, reload: 2.3, spread: 2.2, ads: .9, kick: .5, pellets: 1, near: 17, far: 44, min: .5, zoom: 56, auto: true, move: 1.08, snd: [.09, 3700, .5, 280, 90, .2], text: '50 Schuss, ideal gegen Rudel.' },
  uhu:     { name: 'Doppelflinte', cls: 'schrot', price: 0, dmg: 17, rpm: 200, mag: 2, reload: 1.9, spread: 5.2, ads: 4.2, kick: 4, pellets: 10, near: 7, far: 20, min: .12, zoom: 62, auto: false, move: 1.02, snd: [.42, 1700, 1.25, 120, 30, .6], text: 'Zwei Schuss, die jeden Sprung beenden.' },
  pump:    { name: 'Remington 870', cls: 'schrot', price: 700, dmg: 14, rpm: 75, mag: 7, reload: 2.6, spread: 4.2, ads: 3.2, kick: 3.4, pellets: 9, near: 9, far: 24, min: .15, zoom: 62, auto: false, move: 1, pump: true, snd: [.4, 1900, 1.2, 130, 34, .5], text: 'Der Klassiker gegen Wölfe.' },
  aa12:    { name: 'AA-12', cls: 'schrot', price: 4200, dmg: 9.5, rpm: 280, mag: 20, reload: 3.2, spread: 5.2, ads: 4.4, kick: 1.9, pellets: 8, near: 8, far: 20, min: .12, zoom: 64, auto: true, move: .94, snd: [.28, 1700, 1.05, 125, 36, .4], text: 'Automatische Flinte mit Trommel.' },
  bussard: { name: 'Mosin-Nagant', cls: 'praez', price: 0, dmg: 82, rpm: 48, mag: 5, reload: 2.8, spread: 5, ads: .04, kick: 4, pellets: 1, near: 90, far: 120, min: 1, zoom: 20, auto: false, move: .96, scope: true, bolt: true, snd: [.7, 3400, 1.2, 210, 32, .8], text: 'Ein Kopftreffer genügt beim Menschen.' },
  svd:     { name: 'Dragunow', cls: 'praez', price: 2400, dmg: 56, rpm: 170, mag: 10, reload: 2.6, spread: 4.2, ads: .1, kick: 2.4, pellets: 1, near: 80, far: 120, min: .9, zoom: 24, auto: false, move: .96, scope: true, snd: [.5, 2900, 1.1, 190, 36, .7], text: 'Halbautomatisch, für schnelle Folgeschüsse.' },
  awp:     { name: 'AWP', cls: 'praez', price: 4500, dmg: 170, rpm: 38, mag: 5, reload: 3.4, spread: 6, ads: .02, kick: 5.5, pellets: 1, near: 120, far: 121, min: 1, zoom: 14, auto: false, move: .9, scope: true, bolt: true, snd: [.95, 2600, 1.4, 150, 26, 1.1], text: 'Ein Treffer, ein Mensch weniger. Auch Wölfe spüren es.' },
  m249:    { name: 'M249', cls: 'schwer', price: 3600, dmg: 24, rpm: 780, mag: 100, reload: 4.6, spread: 2.9, ads: .9, kick: .7, pellets: 1, near: 26, far: 66, min: .6, zoom: 56, auto: true, move: .86, snd: [.17, 2200, .95, 160, 44, .45], text: '100 Schuss Dauerfeuer, dafür schwer.' },
  minigun: { name: 'Minigun', cls: 'schwer', price: 7000, dmg: 17, rpm: 1500, mag: 200, reload: 5.5, spread: 3.6, ads: 2.6, kick: .32, pellets: 1, near: 22, far: 55, min: .5, zoom: 66, auto: true, move: .7, snd: [.07, 2700, .7, 170, 60, .2], text: '200 Schuss in acht Sekunden. Laufen kannst du damit kaum.' },
  flamme:  { name: 'Flammenwerfer', cls: 'schwer', price: 5000, dmg: 11, rpm: 600, mag: 100, reload: 4, spread: 6, ads: 6, kick: .08, pellets: 1, near: 9, far: 9, min: 1, zoom: 70, auto: true, move: .88, flame: true, snd: [.2, 900, .5, 90, 60, .1], text: 'Kurze Reichweite, trifft alle im Strahl und setzt sie in Brand.' },
  werfer:  { name: 'Granatwerfer', cls: 'schwer', price: 5500, dmg: 120, rpm: 90, mag: 6, reload: 4.2, spread: 1.4, ads: .6, kick: 2.6, pellets: 1, near: 60, far: 60, min: 1, zoom: 62, auto: false, move: .9, launch: true, snd: [.22, 600, 1, 140, 50, .3], text: 'Sechs Granaten, die beim Aufschlag zünden. Halte Abstand.' },
  spatz:   { name: 'P38', cls: 'pistole', price: 0, dmg: 27, rpm: 330, mag: 12, reload: 1.3, spread: 1.4, ads: .6, kick: 1.3, pellets: 1, near: 15, far: 40, min: .5, zoom: 60, auto: false, move: 1.1, snd: [.13, 3000, .6, 240, 70, .25], text: 'Solide Zweitwaffe.' },
  glock:   { name: 'Glock 18', cls: 'pistole', price: 1000, dmg: 15, rpm: 950, mag: 24, reload: 1.4, spread: 3, ads: 1.6, kick: .9, pellets: 1, near: 10, far: 30, min: .4, zoom: 62, auto: true, move: 1.12, snd: [.1, 3800, .5, 290, 90, .2], text: 'Vollautomatik für den Notfall.' },
  revolver:{ name: 'Revolver .357', cls: 'pistole', price: 1400, dmg: 58, rpm: 140, mag: 6, reload: 2.1, spread: 1.2, ads: .3, kick: 3.2, pellets: 1, near: 22, far: 55, min: .6, zoom: 56, auto: false, move: 1.08, snd: [.3, 2300, 1, 170, 44, .5], text: 'Langsam, genau und laut.' },
  deagle:  { name: 'Desert Eagle', cls: 'pistole', price: 2000, dmg: 50, rpm: 220, mag: 7, reload: 1.7, spread: 1.8, ads: .5, kick: 3, pellets: 1, near: 20, far: 50, min: .6, zoom: 58, auto: false, move: 1.06, snd: [.28, 2500, 1, 180, 48, .45], text: 'Zwei Treffer strecken einen Menschen nieder.' },
  messer:  { name: 'Kampfmesser', cls: 'messer', price: 0, dmg: 55, rpm: 130, mag: 0, spread: 1, ads: 1, kick: 0, zoom: 78, move: 1.18, melee: true, text: '' },
};
F.NADES = {
  splitter: { name: 'Splittergranate', cls: 'granate', price: 0, col: 0x3c4433, text: 'Tödlich im Umkreis von sieben Metern.' },
  rauch:    { name: 'Rauchgranate', cls: 'granate', price: 500, col: 0x8a9298, text: 'Nimmt Gegnern zwölf Sekunden lang die Sicht.' },
  brand:    { name: 'Brandgranate', cls: 'granate', price: 900, col: 0x8c2418, text: 'Sperrt einen Durchgang mit Feuer.' },
};
F.PRIMARY = Object.keys(F.WEAPONS).filter(i => !['pistole', 'messer'].includes(F.WEAPONS[i].cls));
F.SECOND = Object.keys(F.WEAPONS).filter(i => F.WEAPONS[i].cls === 'pistole');
F.owned = i => !(F.WEAPONS[i] || F.NADES[i]).price || F.save.own.includes(i);
F.BEASTS = {
  feuer: { name: 'Feuerwolf', lvl: 1, hp: 470, speed: 9.9, dmg: 42, rate: .5, range: 2.7, skill: 'Flammensprung', cd: 5, scale: 1.02, body: 'mid', fur: 0x58200c, tip: 0xc8691e, eye: 0xff8a2a, glow: 0xff5a14, text: 'Hiebe setzen in Brand. Der Flammensprung hinterlässt ein Feuerfeld.' },
  eis:   { name: 'Eiswolf', lvl: 1, hp: 590, speed: 8.9, dmg: 46, rate: .58, range: 2.8, skill: 'Eisdornen', cd: 7, scale: 1.06, body: 'mid', fur: 0x5d8fb8, tip: 0xe6f5ff, eye: 0x8fdcff, glow: 0x46c8ff, text: 'Hiebe bremsen. Eisdornen brechen aus dem Boden und frieren fest.' },
  geist: { name: 'Geisterwolf', lvl: 2, hp: 320, speed: 9.9, dmg: 54, rate: .55, range: 2.6, skill: 'Nebelhaut', cd: 11, scale: .98, body: 'lean', fur: 0x565b80, tip: 0xd4daf0, eye: 0xd8ecf4, glow: 0x9fd0e8, leech: 28, text: 'In Nebelhaut fast unsichtbar. Jeder Treffer heilt ihn.' },
  sturm: { name: 'Sturmwolf', lvl: 3, hp: 380, speed: 11, dmg: 38, rate: .4, range: 2.6, skill: 'Kettenblitz', cd: 7, scale: .98, body: 'lean', fur: 0x15182c, tip: 0x6a72b8, eye: 0xa9b4ff, glow: 0x8f8cff, text: 'Der Schnellste. Der Blitz springt auf bis zu drei Gegner über.' },
  stein: { name: 'Steinwolf', lvl: 4, hp: 860, speed: 7.9, dmg: 68, rate: .82, range: 3.1, skill: 'Erdbruch', cd: 8, scale: 1.16, body: 'big', fur: 0x4a3218, tip: 0xc99a56, eye: 0xffb648, glow: 0xffb040, text: 'Ein wandelnder Felsen. Hiebe treffen alle, Erdbruch schleudert weg.' },
  gift:  { name: 'Giftwolf', lvl: 5, hp: 450, speed: 9.4, dmg: 34, rate: .48, range: 2.7, skill: 'Seuchenwolke', cd: 9, scale: 1, body: 'lean', fur: 0x172a0c, tip: 0x7fae2c, eye: 0xc6ff5a, glow: 0x9cff2e, text: 'Hiebe vergiften lange. Die Wolke sperrt Türen und Zonen.' },
  eisen: { name: 'Eisenwolf', lvl: 1, hp: 900, speed: 7.6, dmg: 58, rate: .78, range: 2.9, skill: 'Eisenhaut', cd: 12, scale: 1.14, body: 'big', fur: 0x23282e, tip: 0x8b979f, eye: 0xffe9b0, glow: 0xd8e2ea, text: 'Der Schild des Rudels. Eisenhaut fängt vier Sekunden lang fast allen Schaden von vorn ab, macht aber langsam.' },
  asche: { name: 'Aschewolf', lvl: 2, hp: 520, speed: 9.2, dmg: 48, rate: .52, range: 2.7, skill: 'Glutherz', cd: 14, scale: 1.04, body: 'mid', fur: 0x1b1614, tip: 0x6e625c, eye: 0xff5a2a, glow: 0xff3a10, text: 'Glutherz lädt gut eine Sekunde, dann zerreißt eine Explosion alles ringsum. Sie kostet ihn selbst viel Leben.' },
  mond:  { name: 'Mondwolf', lvl: 3, hp: 400, speed: 9.4, dmg: 40, rate: .5, range: 2.6, skill: 'Mondsog', cd: 10, scale: 1, body: 'lean', fur: 0x3a1f52, tip: 0xc9a8ea, eye: 0xf0c8ff, glow: 0xc070ff, text: 'Wirft eine Mondkugel, die Gegner an sich zieht und bremst.' },
};
F.MODES = {
  treibjagd: { name: 'Treibjagd', goal: 0, time: 240, text: '16 Spieler. Wen ein Wolf reißt, der wird selbst Wolf. Jeder Wolf hat 3 Leben. Jäger gewinnen, wenn alle Wölfe ihre Leben verloren haben oder jemand die Zeit übersteht.', menu: 1 },
  blutpakt:  { name: 'Blutpakt', goal: 0, time: 180, text: 'Wie Treibjagd, aber ein erlegter Wolf kehrt als Mensch zurück. Bei Ablauf gewinnt die größere Seite.' },
  gefecht:   { name: 'Teamgefecht', goal: 60, time: 480, text: 'Zwei Teams, 60 Abschüsse zum Sieg. Mensch oder Wolf, wann du willst.', menu: 1 },
  stellung:  { name: 'Stellungen', goal: 200, time: 480, text: 'Fünf Zonen halten. Jede bringt laufend Punkte und lädt deinen Blutpuls.' },
  eisgrab:   { name: 'Eisgrab', goal: 0, time: 120, text: 'Wer fällt, erstarrt zu Eis. Teammitglieder tauen dich mit E auf.' },
  rudelsturm: { name: 'Rudelsturm', goal: 0, time: 0, text: 'Zu viert gegen Wellen von Wölfen. Jede fünfte Welle führt ein Leitwolf an.' },
};
F.ROUNDS = 3; // so viele Rundensiege entscheiden das Spiel (nicht im Rudelsturm)
F.LEVELS = [{ name: 'Welpe', dmg: .4, aim: 2.1, near: .8, react: .65 }, { name: 'Jäger', dmg: .62, aim: 1.25, near: .4, react: .4 }, { name: 'Leittier', dmg: .9, aim: .7, near: .22, react: .24 }];
F.BOTNAMES = ['Krähenfuß', 'Rosskamp', 'Mühlbrand', 'Eisenhut', 'Tollkirsche', 'Nachtfrost', 'Dornwald', 'Kienspan', 'Wetterleuchten', 'Holzauge', 'Schlehdorn', 'Bilsenkraut', 'Grauammer', 'Raureif'];
// Gebrüll: Abklingzeit, geheilter Anteil, Dauer der Heilung, Dauer des Brüllens (Sekunden)
F.ROAR = { cd: 18, heal: .35, t: 5, dur: 1.2 };
// Treibjagd: Wolfsleben, Schaden von Bot-Wölfen und Bot-Schützen (gleich gegen dich und gegen Bots), Sekunden bis ein gerissener Bot als Wolf zurückkommt, Leben je Wolf, Sekunden bis ein erlegter Bot-Wolf zurückkommt. wave: Leben im Rudelsturm
F.TUNE = { hp: 1.25, dmg: .3, gun: .9, back: 22, lives: 3, again: 20, wave: .32 };
F.BOT_HEAD = .4;
F.CROWD = 3; // so viele Bots nehmen höchstens dasselbe Ziel ins Visier, außer es steht direkt vor ihnen
F.PULSE_NEED = 50;
F.lvlOf = xp => 1 + Math.floor(Math.sqrt(xp / 250));
F.xpFor = l => (l - 1) ** 2 * 250;
F.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
F.rand = (a, b) => a + Math.random() * (b - a);
F.angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

F.save = { xp: 0, gold: 3000, own: [], weapon: 'dohle', second: 'spatz', nade: 'splitter', beast: 'feuer', mode: 'treibjagd', wolves: 4, map: 'dachgarten', level: 0, sens: 1, vol: .7, quality: 1, auto: 1, assist: 1, vib: 1, voice: 1, tp: 0, tk: 1, lay: {} };
F.touchOn = matchMedia('(pointer:coarse)').matches && navigator.maxTouchPoints > 0; if (F.touchOn) F.save.quality = 0;
try { Object.assign(F.save, JSON.parse(localStorage.getItem('fellbruch1') || '{}')); } catch (e) {}
if (!F.save.v2) { F.save.v2 = 1; F.save.tp = 0; if (F.save.map === 'arrival') F.save.map = 'dachgarten'; }
F.store = () => { try { localStorage.setItem('fellbruch1', JSON.stringify(F.save)); } catch (e) {} };
