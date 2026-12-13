# Makes the file to upload to CrazyGames: play/Dead-Drop-CrazyGames.zip  (index.html + fonts + privacy.html)
# Usage: python tools/build-crazygames.py
import os, re, zipfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda n: open(os.path.join(root, n), encoding='utf-8').read()
page = read('zombie.html')
# no home-screen app links, and switch on the CrazyGames rules before the game starts
page = re.sub(r'<link rel="(manifest|apple-touch-icon|icon)"[^>]*>', '', page)
page = re.sub(r'<meta name="(apple-)?mobile-web-app[^>]*>', '', page)
assert page.count('<script>') >= 1
page = page.replace('<script>', '<script>window.DD_CG = 1;</script>\n<script>', 1)
# their rules allow a privacy policy, but no links that lead out to the web version
priv = read('privacy.html')
priv = re.sub(r'<a class="back"[^>]*>.*?</a>', '', priv, flags=re.S)
priv = re.sub(r'<a href="https?://github\.com[^"]*"[^>]*>.*?</a>', 'the game page where you found Dead Drop', priv, flags=re.S)
os.makedirs(os.path.join(root, 'play'), exist_ok=True)
out = os.path.join(root, 'play', 'Dead-Drop-CrazyGames.zip')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('index.html', page)
    z.writestr('privacy.html', priv)
    for f in sorted(os.listdir(os.path.join(root, 'fonts'))):
        z.write(os.path.join(root, 'fonts', f), 'fonts/' + f)
print(out, os.path.getsize(out), 'bytes')
