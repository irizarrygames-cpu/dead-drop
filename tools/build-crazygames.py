# Makes the file to upload to CrazyGames: play/Dead-Drop-CrazyGames.zip  (index.html + privacy.html)
# Progress is saved with the CrazyGames SDK Data Module: on the submission form pick "Yes, using the Data Module".
# Usage: python tools/build-crazygames.py
import os, re, zipfile, base64
LOADER = """<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
<script>
window.DD_CG = 1;
(function () {
  var real; try { real = window.localStorage; real.getItem('dd_lang'); } catch (e) { real = null; }
  var cloud = null, started = false, seen = {};
  var tryit = function (f) { try { return f(); } catch (e) { return null; } };
  window.DD_STORE = {      // the same three calls the game already uses
    getItem: function (k) { if (!(k in seen)) seen[k] = read(k); return seen[k]; },      // remembered: the game asks many times a second
    setItem: function (k, v) { v = String(v); seen[k] = v; if (cloud) tryit(function () { cloud.setItem(k, v); }); if (real) tryit(function () { real.setItem(k, v); }); },
    removeItem: function (k) { seen[k] = null; if (cloud) tryit(function () { cloud.removeItem(k); }); if (real) tryit(function () { real.removeItem(k); }); }
  };
  function read(k) { var v = cloud && tryit(function () { return cloud.getItem(k); }); if (v !== null && v !== undefined) return v; return real ? tryit(function () { return real.getItem(k); }) : null; }
  function start() {
    if (started) return; started = true;
    var g = document.createElement('script'); g.textContent = document.getElementById('ddgame').textContent; document.body.appendChild(g);
  }
  var sdk = window.CrazyGames && window.CrazyGames.SDK;
  if (!sdk) { start(); return; }      // their tool did not load: play anyway, saving on this device
  setTimeout(start, 8000);
  sdk.init().then(function () {
    if (started) return;      // too slow: the game already runs on device saves
    try { sdk.data.getItem('dd_lang'); cloud = sdk.data; } catch (e) {}
    if (sdk.environment !== 'disabled') window.DD_SDK = sdk;      // invites, instant multiplayer, mute + chat settings
    tryit(function () { sdk.game.loadingStart(); });
    var go = function () { if (started) return; start(); tryit(function () { sdk.game.loadingStop(); }); };
    var who = tryit(function () { return sdk.user.getUser(); });      // signed in: your CrazyGames name in parties
    if (who && who.then) { who.then(function (u) { if (u && u.username) window.DD_USER = u.username; go(); }, go); setTimeout(go, 2000); } else go();
  }, start);
})();
</script>
"""
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda n: open(os.path.join(root, n), encoding='utf-8').read()
page = read('zombie.html')
# no home-screen app links, and switch on the CrazyGames rules before the game starts
page = re.sub(r'<link rel="(manifest|apple-touch-icon|icon)"[^>]*>', '', page)
page = re.sub(r'<meta name="(apple-)?mobile-web-app[^>]*>', '', page)
assert page.count('<script>') == 2      # the loading screen's little script, then the game
# the game waits until CrazyGames' save system is ready, then saves through it (and on the device too, as a backup)
at = page.rindex('<script>')
page = page[:at] + '<script type="text/plain" id="ddgame">const localStorage = window.DD_STORE;\n' + page[at + 8:]
page = page.replace('</body>', LOADER + '</body>', 1)
# their rules allow a privacy policy, but no links that lead out to the web version
# the name on CrazyGames, and the fonts inside the page so nothing can go missing in the upload
page = page.replace('<title>Dead Drop</title>', '<title>Dead Drop Zombies</title>')
assert page.count('<span class="bz"></span>') == 1
page = page.replace('<span class="bz"></span>', '<span class="bz"> ZOMBIES</span>')
def font(m):
    with open(os.path.join(root, m.group(1)), 'rb') as f:
        return "url(data:font/woff2;base64," + base64.b64encode(f.read()).decode() + ")"
page, n = re.subn(r'url\((fonts/[^)]+\.woff2)\)', font, page)
assert n == 2 and 'url(fonts/' not in page
priv = read('privacy.html').replace('Dead Drop', 'Dead Drop Zombies')
priv = re.sub(r'<a class="back"[^>]*>.*?</a>', '', priv, flags=re.S)
priv = re.sub(r'<a href="https?://github\.com[^"]*"[^>]*>.*?</a>', 'the game page where you found Dead Drop', priv, flags=re.S)
os.makedirs(os.path.join(root, 'play'), exist_ok=True)
out = os.path.join(root, 'play', 'Dead-Drop-CrazyGames.zip')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('index.html', page)
    z.writestr('privacy.html', priv)
print(out, os.path.getsize(out), 'bytes')
