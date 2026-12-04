from PIL import Image
old = r"C:\Users\Acheron\OneDrive\Desktop\总文件夹\官网及其文件\图片文件\菜单\微信图片_20261204173627_35_223.jpg"
new = r"C:\Users\Acheron\OneDrive\Desktop\总文件夹\官网及其文件\图片文件\菜单\新菜单\微信图片_20261205004037_41_223.jpg"
dst = r"C:\Users\Acheron\OneDrive\Desktop\总文件夹\manyouken-site\docs\price-check"
im = Image.open(old).convert("RGB")
c = im.crop((760, 1050, 1280, 1706)).rotate(-90, expand=True)
c = c.resize((int(c.width*2.2), int(c.height*2.2)), Image.LANCZOS)
c.save(dst + r"\tea-party-price-old.png"); print(c.size)
im2 = Image.open(new).convert("RGB")
t = im2.crop((560, 1420, 1000, 1620)).rotate(-90, expand=True)
t = t.resize((t.width*3, t.height*3), Image.LANCZOS)
t.save(dst + r"\otoshi-strip2.png"); print(t.size)
