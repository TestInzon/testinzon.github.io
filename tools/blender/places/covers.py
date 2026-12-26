# covers.py <folder of 1280x720 pictures> <assets/places> name... : the seven little covers, 640x360, under 90 KB, a touch brighter where the picture is dark
import sys; from PIL import Image,ImageEnhance,ImageStat
for n in sys.argv[3:]:
    im=Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB'); m=ImageStat.Stat(im.convert('L')).mean[0]; k=min(1.35,max(1,68/m)); im=im.point([min(255,int(255*(1-(1-i/255)**k))) for i in range(256)]*3) if k>1 else im
    im=ImageEnhance.Contrast(im).enhance(1.06); im=im.resize((640,360),Image.LANCZOS); im.save(f'{sys.argv[2]}/{n}.webp',quality=86,method=6); print(n,round(m),round(k,2))
