'use strict';
/* what may be said: no bad or mean words, nothing personal, no links, numbers or ways to reach someone elsewhere.
   (The word filter is the one Dead Drop uses, made stricter here.) No DOM: tools/chatfilter-test.js */
(function (root) {
const ChatFilter = (() => {
const STRONG = ['wank', 'fuck', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'boobs', 'boob', 'titties', 'titty', 'tits', 'nigga', 'nigger', 'faggot', 'whore', 'slut', 'bastard', 'asshole', 'dildo', 'penis', 'vagina', 'porn', 'jizz', 'twat', 'bollocks', 'wanker', 'retard', 'rapist', 'rape', 'nudes', 'pedo', 'sexy', 'cum', 'milf', 'horny', 'blowjob', 'handjob', 'masturbate', 'orgasm', 'whorez', 'bimbo'];
const MILD = /^(dik|dikk|cok|kunt|fucc|fuk|fukk|fuking|fukin|fckn|fkin|peen|vajayjay|nibba|nibbas|omfg|clit|clits|asshat|asswipe|assface|arse|prick|pricks|wtf|stfu|gtfo|xxx|coon|coons|spic|spick|paki|weed|meth|semen|heroin|nasi|nasis|idiot|idiots|moron|morons|stupid|loser|losers|ugly|snapchat|insta|instagram|whatsapp|telegram|skype|facetime|kik|discord|omegle|onlyfans|tinder|nazi|nazis|hitler|ass|asses|damn|damned|damnit|dammit|dammed|hell|hells|crap|crappy|piss|pissed|pissy|sex|sexs|tit|fag|fags|kys|anal|nude|naked|butthole|suck|sucks|screw|screwed)$/;
STRONG.push('molest', 'molester', 'pedophile', 'paedophile', 'paedo', 'incest', 'fetish', 'erotic', 'hentai', 'sexting', 'sexual', 'sperm', 'nipple', 'nipples', 'boner', 'erection', 'cumshot', 'jerkoff', 'tranny', 'chink', 'kike', 'dyke', 'wetback', 'negro', 'arsehole', 'douche', 'douchebag', 'scrotum', 'testicle', 'genitals', 'nudity', 'prostitute', 'hooker', 'stripper', 'cocaine', 'terrorist', 'suicide', 'lesbo', 'pornhub', 'xnxx', 'ballsack', 'cumming', 'bukkake', 'creampie', 'threesome', 'footjob', 'rimjob', 'shemale', 'fuckboy',);
const SAFE = new Set(['hello', 'turn', 'turns', 'turned', 'burn', 'burns', 'hurt', 'hurts', 'grape', 'grapes', 'grapefruit', 'drape', 'drapes', 'scrape', 'scraped', 'scraper', 'scrapes', 'trapeze', 'therapist', 'therapists', 'shiitake', 'shitake', 'scunthorpe', 'penistone', 'sexton', 'dyker', 'heroine', 'heroines', 'cumin', 'cucumber', 'document', 'documents', 'shell', 'shelly', 'shelf', 'class', 'classic', 'glass', 'grass', 'pass', 'mass', 'bass', 'brass', 'assist', 'assume', 'assemble', 'assassin', 'passage', 'passenger', 'massive', 'cassette', 'analysis', 'analyst', 'canal', 'banal', 'title', 'tile', 'tilt', 'witch', 'pitch', 'ditch', 'hitch', 'switch', 'kick', 'pick', 'sick', 'lick', 'tick', 'peacock', 'cockpit', 'dickens', 'cant', 'cent', 'scunt', 'duck', 'bomb', 'boom', 'book', 'boot', 'bob', 'cocktail', 'hancock', 'scrap', 'where', 'whole', 'whose', 'shore', 'chore', 'pushy', 'fussy', 'batch', 'botch', 'butch', 'posse', 'cents', 'bobby', 'books', 'boots', 'booms', 'denis', 'nukes', 'rules', 'dudes', 'nudge', 'harass', 'bypass', 'compass', 'surpass', 'trespass', 'overpass', 'sass', 'crass', 'amass', 'morass', 'shot', 'shut', 'slot', 'salt', 'silt', 'deck', 'dock', 'shat', 'fact', 'fork', 'folk', 'fun', 'funny', 'rock', 'sock', 'lock', 'luck', 'puck', 'tuck', 'suck', 'truck', 'stuck', 'buck', 'muck', 'cook', 'hook', 'look', 'took', 'assets', 'asset', 'assess', 'sextant', 'essex', 'middlesex', 'sussex', 'helmet', 'hallo', 'rooster', 'climb', 'ledge', 'tower', 'ninja', 'moss', 'camo', 'toxic', 'astro', 'vote', 'tag', 'tagged', 'infected', 'summit', 'skip', 'sus', 'help', 'hill', 'hall', 'hull', 'heal', 'held', 'hold', 'hole', 'wall', 'well', 'fall', 'fell', 'bell', 'tell', 'cell', 'sell', 'yell', 'dull', 'full', 'bull', 'pull', 'bash', 'hash', 'dash', 'cash', 'trash', 'flash', 'wash', 'sash', 'lash', 'rash']);
function lev(a, b) { const m = a.length, n = b.length; if (!m) return n; if (!n) return m; let prev = new Array(n + 1), cur = new Array(n + 1); for (let j = 0; j <= n; j++) prev[j] = j; for (let i = 1; i <= m; i++) { cur[0] = i; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); [prev, cur] = [cur, prev]; } return prev[n]; }
const collapse = s => s.replace(/(.)\1+/g, '$1'), noVowel = s => s.replace(/[aeiouy]/g, '');
const STRONG_C = STRONG.map(b0 => { const b = b0.replace(/z/g, 's'); return { b, c: collapse(b), v: noVowel(collapse(b)) }; });
const isV = ch => 'aeiouy'.includes(ch), vowelSwap = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { if (!isV(a[i]) || !isV(b[i])) return false; d++; } return d === 1; };
function fold(s) {      // look-alike letters from other alphabets, accents and full-width letters become plain letters
  s = String(s).normalize('NFKD').replace(/[\u0300-\u036f\u00ad\u200b-\u200f\u2060\ufeff]/g, '');
  const m = { '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p', '\u0441': 'c', '\u0445': 'x', '\u0443': 'y', '\u0456': 'i', '\u0458': 'j', '\u0455': 's', '\u043a': 'k', '\u043c': 'm', '\u043d': 'h', '\u0442': 't', '\u0432': 'b', '\u03b1': 'a', '\u03bf': 'o', '\u03c1': 'p', '\u03bd': 'v', '\u03b5': 'e', '\u03b9': 'i', '\u03ba': 'k', '\u0131': 'i', '\u0111': 'd', '\u00f8': 'o', '\u00df': 'ss' };
  return s.replace(/[\u03b1\u03bf\u03c1\u03bd\u03b5\u03b9\u03ba\u0430\u0435\u043e\u0440\u0441\u0445\u0443\u0456\u0458\u0455\u043a\u043c\u043d\u0442\u0432\u0131\u0111\u00f8\u00df]/g, c => m[c] || c);
}
function variants(tok) {      // l33t and look-alike letters, both ways for a "1"
  const base = fold(tok).toLowerCase().replace(/[@4àáâä]/g, 'a').replace(/[3èéêë€]/g, 'e').replace(/[!|ìíîï]/g, 'i').replace(/[0òóôö]/g, 'o').replace(/[$5§]/g, 's').replace(/[7+]/g, 't').replace(/[(ç]/g, 'c').replace(/[üùúû]/g, 'u').replace(/[*#?_%&^~]/g, '?').replace(/8/g, 'b').replace(/9/g, 'g').replace(/2/g, 'z').replace(/z/g, 's');
  const out = []; for (const one of ['i', 'l']) { const s = base.replace(/1/g, one).replace(/[^a-z?]/g, ''); if (s && !out.includes(s)) out.push(s); }
  for (const s of out.slice()) for (const alt of [s.replace(/ph/g, 'f'), s.replace(/y/g, 'i'), s.replace(/v/g, 'u'), s.replace(/q/g, 'k'), s.replace(/ph/g, 'f').replace(/v/g, 'u').replace(/q/g, 'k').replace(/y/g, 'i')]) if (alt && !out.includes(alt)) out.push(alt);      // phuck, fvck, fuq, shyt
  return out;
}
function badWord(w) {      // w = one normalised word (letters and ? wildcards)
  if (!w || w.replace(/\?/g, '').length < 2) return false;
  if (SAFE.has(w)) return false;
  const c = collapse(w);
  if (MILD.test(w) || MILD.test(c)) return true;
  if (w.length >= 5 && /ass$/.test(w) && !/(class|glass|grass|brass|harass|bypass|compass|surpass|trespass|overpass|morass)$/.test(w)) return true;      // jackass, dumbass
  const wild = w.includes('?') ? new RegExp('^' + w.replace(/\?+/g, m => '.{' + m.length + ',' + (m.length + 1) + '}') + '$') : null;
  for (const { b, c: bc, v } of STRONG_C) {
    if (c === bc) return true;
    if ((bc.length >= 4 && c.includes(bc)) || (b.length >= 4 && w.includes(b))) return true;      // fucking, shitty, bitches, boobies
    if (wild && (wild.test(bc) || wild.test(b))) return true;      // f*ck
    if (b.length >= 5 && v.length >= 3 && noVowel(c) === v && Math.abs(c.length - bc.length) <= 2) return true;      // biobs, pussi, bitchh: same consonants, other vowels
    if (b.length >= 7 && lev(c, bc) <= 2) return true;
    if (b.length >= 5 && vowelSwap(c, bc)) return true;      // pussi, bitch -> bitsh
    if (v.length >= 3 && !/[aeiouy]/.test(c) && c === v) return true;      // fck, sht, btch, dck
    if (b.length >= 4 && c.length === bc.length) for (let i = 0; i + 1 < c.length; i++) if (c[i] !== c[i + 1] && c.slice(0, i) + c[i + 1] + c[i] + c.slice(i + 2) === bc) return true;      // dikc, fukc
    if (b.length >= 6) for (let L = bc.length - 1; L <= bc.length + 1; L++) for (let i = 0; i + L <= c.length; i++) if (lev(c.substr(i, L), bc) <= 1 && c.length > bc.length + 1) return true;      // hidden inside a long word
  }
  return false;
}
function isBadToken(tok) { for (const v of variants(tok)) if (badWord(v)) return true; return false; }
const PHRASES = [/how (big|long|large|small|tall|old|heavy) (is|are|r) (your|ur|you|u)\b/g, /how much (do|does) (you|u) weigh/g, /(what'?s?|what is|whats|when'?s?|when is|whens|tell me|give me|say) (me )?(is )?(your|ur) ([a-z]+ )?(birth ?day|b-?day|dob|age|name|address|school|number|phone|e-?mail|zip|city|town|country|location|password)/g, /when (were|was|r|are) (you|u) born/g, /(what|which) (day|year|month|date) (were|was|r|are) (you|u) born/g, /(what|which) (grade|school|city|town|state|country|street) (are|r|do|is) (you|u|your|ur)/g, /where (are|r) (you|u) from/g, /where (you|u|do u|does your family) (live|stay)/g, /where('?s| is) (your|ur) (house|home|school)/g, /what (do|does) (you|u) look like/g, /(are|r) (you|u) (a )?(kid|child|adult|teen|single|cute|hot|sexy|pretty|dating)\b/g, /(do|does) (you|u) have (a |an )?(boyfriend|girlfriend|bf|gf|crush|snap|insta|phone|discord|camera|webcam)/g, /(you|u|your|ur) (parents|mom|dad) (home|there|around)/g, /send (me |us )?(some |a )?(pics?|pictures?|photos?|nudes?|nudez|selfies?)/g, /how old (are|r) (you|u)/g, /(what'?s?|what is|whats) (is )?(your|ur) (age|address|number|school|real name|snap|insta|phone|town|city|location)/g, /(what|which|where) (school|grade|city|town|country|state) (do|are|is) (you|u)/g, /where (do|did) (you|u) live/g, /are (you|u) (a )?(boy|girl|male|female|alone|home alone)/g, /\basl\b/g, /(wanna|want to|lets|let'?s|can we|can i) (video )?(call|dm|text|facetime|meet|snap|chat privately|talk privately)/g, /\b(dm|pm|text|call|add|message|msg) (me|us)\b/g, /kill (your ?self|urself|yourself)/g, /\bgo die\b/g, /(i'?ll|i will|im gonna|i'?m going to|imma) (kill|find|hurt|rape|beat) (you|u)/g, /(don'?t|dont|do not) tell (your |ur )?(mom|dad|parents?|mum)/g, /our (little )?secret/g, /meet (me |up )?(irl|in real life|in person|outside|alone|privately)/g, /(take|show) (off )?(your|ur) (clothes|shirt|pants)/g, /turn (the )?(cam|camera) on/g, /(send|share) (your|ur) (address|location|number|pic)/g, /(https?:\/\/|www\.)\S*/g, /\b[a-z0-9-]+\.(com|net|org|io|gg|ly|me|tv|xyz|co|app|dev|ru|cn)\b\S*/g, /[a-z0-9._-]+@[a-z0-9.-]+/g, /@\w{2,}/g, /(\d[\s.\-()]*){7,}/g];
function scrub(msg) {      // phrases creeps use, links, e-mail, phone numbers and @names are starred out
  let hit = false, out = String(msg).replace(/[​-‏⁠﻿­]/g, '');
  for (const re of PHRASES) out = out.replace(new RegExp(re.source, 'gi'), m => { hit = true; return '*'.repeat(Math.max(3, m.length)); });
  return { text: out, hit };
}
function cleanText(msg) {      // returns { text, flagged }: bad words become ****
  const sc = scrub(msg); msg = sc.text;
  const toks = String(msg).split(/(\s+)/), idx = []; toks.forEach((t, i) => { if (!/^\s*$/.test(t)) idx.push(i); });
  const bad = new Set();
  for (let a = 0; a < idx.length; a++) { const t = toks[idx[a]]; if (isBadToken(t)) bad.add(idx[a]); }
  for (let a = 0; a < idx.length - 1; a++) {      // "f u c k", "fu ck", "sh it"
    let run = ''; let b = a; while (b < idx.length && toks[idx[b]].replace(/[^A-Za-z0-9*@$!#]/g, '').length <= 3 && b - a < 8) { run += toks[idx[b]]; b++; if (b - a >= 2 && isBadToken(run)) { for (let k = a; k < b; k++) bad.add(idx[k]); break; } }
  }
  let flagged = false; const out = toks.map((t, i) => { if (bad.has(i)) { flagged = true; return '*'.repeat(Math.max(3, t.length)); } return t; }).join('');
  return { text: out, flagged: flagged || sc.hit };
}

  return { clean: cleanText, bad: isBadToken };
})();

/* names and messages. Everything strict: a flagged message is not sent and not shown */
const PERSONAL_EXTRA = [/\b(my|his|her) (real )?(name|age|birthday|bday|address|number|phone|school|snap|insta|tiktok|discord)\b/, /\bi('?m| am) \d{1,2}( years? old| yo)?\b/, /\b\d{1,2} ?(yo|y\/o|years? old)\b/, /\bi live (in|at|on|near)\b/, /\bmy (mom|dad|parents|teacher|mum)\b.*\b(name|work|home)\b/, /\b(zip ?code|postcode|street|apartment|apt\b)/, /\b(last name|full name|real name|home address|credit card|social security)\b/, /\bcome (to )?my (house|home|place)\b/, /\bmeet (me|up|you)\b.*\b(irl|in real life|outside|alone|tonight|tomorrow|my house|your house|my place|your place|somewhere|park|mall|school|after school)\b/, /\b(irl|in real life)\b/, /\bwhere (are|r) you\b.*\b(live|from|stay)\b/, /\bhow old\b/, /\bwhat('?s| is) your (name|age)\b/, /\b(boy|girl)friend\b/, /\bsecret\b.*\b(tell|don'?t)\b/, /\bdon'?t tell\b/];
function chatClean(raw) {
  let t = String(raw == null ? '' : raw).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!t) return { text: '', flagged: false, empty: true };
  const c = ChatFilter.clean(t); let flagged = c.flagged; const low = t.toLowerCase();
  if (!flagged && t.replace(/\D/g, '').length >= 7) flagged = true;
  if (!flagged && /(https?:|www\.|\.(com|net|org|io|gg|me|ly|tv|xyz)\b|@\w)/i.test(t)) flagged = true;
  if (!flagged) for (const r of PERSONAL_EXTRA) if (r.test(low)) { flagged = true; break; }
  return { text: t, flagged, empty: false };
}
const NAME_RESERVED = /^(admin|administrator|mod|moderator|staff|support|official|system|server|crazygames|claude|anthropic|deaddrop|dead_drop|owner|dev|developer|null|undefined|nobody|everyone|host|gm|helper|robot|bot)$/;
function nameBad(n) {
  const s = String(n == null ? '' : n); if (!s) return false; const low = s.toLowerCase(), letters = low.replace(/[^a-z]/g, '');
  if (NAME_RESERVED.test(low.replace(/[0-9]+$/g, '').replace(/_+$/g, ''))) return true;
  if (/\d{6,}/.test(s) || s.replace(/\D/g, '').length >= 8) return true;
  if (/(.)\1{4,}/.test(low)) return true;
  if (/(https?|www|\.com|dotcom|gmail|yahoo|hotmail|outlook|snapchat|snap_|instagram|tiktok|discord|whatsapp|telegram|onlyfans|youtube)/.test(low.replace(/_/g, ''))) return true;
  for (const v of [s, s.replace(/_/g, ' '), s.replace(/\d+/g, ' '), letters]) { if (v && ChatFilter.clean(v).flagged) return true; }
  for (const r of PERSONAL_EXTRA) if (r.test(low.replace(/_/g, ' '))) return true;
  return false;
}

/* stricter again for friends: nothing unkind, and nothing that asks who or where somebody is */
const MEAN = /\b(stupid|dumb|idiot|moron|loser|ugly|hate|hated|hates|trash|garbage|noob|n00b|worthless|useless|pathetic|annoying|weirdo|freak|creep|lame|fat|shut ?up|shut it|go away|nobody likes|no one likes|you suck|u suck|sucks?|kys|unalive|cry ?baby|get lost|screw you)\b/i;
const ASKING = [/\b(your|ur|you'?re)\b.*\b(name|age|school|grade|teacher|address|street|city|town|state|country|house|home|number|phone|cell|birthday|bday|snap|insta|tiktok|discord|roblox|email|mail|password|pic|pics|picture|photo|video|face|parents|mom|dad)\b/i, /\b(name|age|school|address|birthday|phone|number|password)\b\s*\?/i,
  /\bwhere\b.*\b(you|u|ya)\b/i, /\bhow old\b/i, /\bwho are (you|u)\b/i, /\b(are|r) (you|u) (a )?(boy|girl|kid|home|alone)\b/i, /\b(i ?am|i'?m|im)( a)? (boy|girl|\d+|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen)\b/i, /\bmy (name|school|address|number|phone|birthday|password|house|street|city|town)\b/i, /\d[\d\s.\-]{3,}/, /\b(snapchat|instagram|tiktok|discord|whatsapp|telegram|facetime|youtube|twitch|roblox|fortnite)\b/i];
function clean(raw) {
  const r = chatClean(raw); if (r.empty) return { ok: false, text: '', why: 'empty' };
  const t = r.text, low = t.toLowerCase();
  if (r.flagged || MEAN.test(low)) return { ok: false, text: '', why: 'rude' };
  if (ASKING.some(q => q.test(low))) return { ok: false, text: '', why: 'personal' };
  return { ok: true, text: t, why: '' };
}
const API = { clean, nameBad };
if (typeof module !== 'undefined') module.exports = API; else root.Clean = API;
})(typeof window !== 'undefined' ? window : globalThis);
