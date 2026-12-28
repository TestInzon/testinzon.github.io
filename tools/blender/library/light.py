"""The last touch on the picture behind the page: beams of the sun, a glow round the great window and gold dust.
   python light.py PICTURE.png OUT.webp [width] """
import sys, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
src,out=sys.argv[1:3]; w=int(sys.argv[3]) if len(sys.argv)>3 else 1600
im=Image.open(src).convert('RGB'); W,H=im.size; R=random.Random(4); tall=H>W
def layer(draw,blur,k):
    l=Image.new('RGB',(W,H)); draw(ImageDraw.Draw(l)); l=l.filter(ImageFilter.GaussianBlur(blur*W/1600)); return ImageEnhance.Brightness(l).enhance(k)
def beams(d):
    for x0,x1,a,b in ((.60,.655,.30,.47),(.665,.73,.42,.63),(.76,.80,.55,.70),(.84,.87,.68,.80)): d.polygon([(W*x0,-H*.02),(W*x1,-H*.02),(W*(b-.28),H*.98),(W*(a-.28),H*.98)],fill=(255,226,160))
def window(d): d.ellipse([W*.40,H*.16,W*.60,H*.72],fill=(255,240,200))
def dust(d):
    for i in range(170): x,y,r=R.random()*W,R.random()**.8*H*.95,R.uniform(.8,2.6)*W/1600; d.ellipse([x-r,y-r,x+r,y+r],fill=(255,214,120))
im=ImageChops.screen(im,layer(beams,26,.34)); im=ImageChops.screen(im,layer(window,70,.42)); im=ImageChops.screen(im,layer(dust,1.1,.8))
im=ImageEnhance.Color(im).enhance(1.12); im=im.resize((w,round(H*w/W)),Image.LANCZOS); im.save(out,quality=82,method=6); print(im.size)
