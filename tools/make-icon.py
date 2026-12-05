# Crta ikonu za početni zaslon (src/apple-touch-icon.png, 180x180). Treba Pillow.
from PIL import Image, ImageDraw

S = 4
N = 180 * S
im = Image.new('RGB', (N, N), '#c23a55')
d = ImageDraw.Draw(im)
w = 22 * S
d.line([(48 * S, 50 * S), (90 * S, 128 * S), (132 * S, 50 * S)], fill='#ffffff', width=w, joint='curve')
for x, y in [(48, 50), (132, 50), (90, 128)]:
    d.ellipse([x * S - w / 2, y * S - w / 2, x * S + w / 2, y * S + w / 2], fill='#ffffff')
d.rounded_rectangle([58 * S, 150 * S, 122 * S, 159 * S], radius=4.5 * S, fill='#f2b632')
im.resize((180, 180), Image.LANCZOS).save('src/apple-touch-icon.png', optimize=True)
