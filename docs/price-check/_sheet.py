import os
from PIL import Image, ImageDraw
base = r"C:\Users\Acheron\OneDrive\Desktop\总文件夹\官网及其文件\图片文件\菜单"
files = sorted([f for f in os.listdir(base) if f.lower().endswith('.jpg')])
print(len(files))
TW = 300
cols, rows = 6, 4
thumbs = []
for i, f in enumerate(files):
    im = Image.open(os.path.join(base, f)).convert("RGB")
    im.thumbnail((TW, TW*2))
    canvas = Image.new("RGB", (TW, TW+28), "white")
    canvas.paste(im, (0, 0))
    d = ImageDraw.Draw(canvas)
    d.text((4, TW+6), f"{i}: {f.split('_')[-3] if '_' in f else f}", fill="black")
    thumbs.append(canvas)
sheet = Image.new("RGB", (cols*TW, rows*(TW+28)), "white")
for i, t in enumerate(thumbs):
    sheet.paste(t, ((i%cols)*TW, (i//cols)*(TW+28)))
out = os.path.join(r"C:\Users\Acheron\OneDrive\Desktop\总文件夹\manyouken-site\docs\price-check", "contact-old-menu.jpg")
sheet.save(out, quality=88)
print(out, sheet.size)
for i, f in enumerate(files):
    print(i, f)
