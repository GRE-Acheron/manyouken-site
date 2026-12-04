from PIL import Image
dst = r"C:\Users\Acheron\OneDrive\Desktop\总文件夹\manyouken-site\docs\price-check"
im = Image.open(dst + r"\41_top.png")
print(im.size)
c = im.crop((0, 2020, im.width, im.height))
c = c.resize((int(c.width*1.6), int(c.height*1.6)), Image.LANCZOS)
c.save(dst + r"\otoshi-strip3.png"); print(c.size)
