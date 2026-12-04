from PIL import Image
old = r"C:\Users\Acheron\OneDrive\Desktop\总文件夹\官网及其文件\图片文件\菜单\微信图片_20261204173627_35_223.jpg"
new = r"C:\Users\Acheron\OneDrive\Desktop\总文件夹\官网及其文件\图片文件\菜单\新菜单\微信图片_20261205004037_41_223.jpg"
dst = r"C:\Users\Acheron\OneDrive\Desktop\总文件夹\manyouken-site\docs\price-check"
im = Image.open(old).convert("RGB")
print("old size", im.size)
# 茶宴 page: left page of the spread; crop full and rotate to read vertical text
c = im.crop((0, 0, im.width, im.height)).rotate(-90, expand=True)
c = c.resize((c.width*2, c.height*2), Image.LANCZOS)
c.save(dst + r"\tea-party-old.png"); print("tea", c.size)
im2 = Image.open(new).convert("RGB")
t = im2.crop((760, 1180, 1280, 1560)).rotate(-90, expand=True)
t = t.resize((t.width*3, t.height*3), Image.LANCZOS)
t.save(dst + r"\otoshi-strip.png"); print("oto", t.size)
