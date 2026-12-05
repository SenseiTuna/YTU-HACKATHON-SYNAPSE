from pathlib import Path
from shutil import copyfile
import cv2
from PIL import Image, ImageDraw, ImageFont

out = Path('deliverables/epilepsy')
frames = Path('.qa/epilepsy-frames')
video = out/'sessiz.webm'
writer = cv2.VideoWriter(str(video), cv2.VideoWriter_fourcc(*'VP80'), 12, (820,640))
assert writer.isOpened()
for i in range(168):
    frame = cv2.imread(str(frames/f'{i:03d}.jpg'))
    assert frame.shape == (640,820,3) and frame.std() > 8
    writer.write(frame)
writer.release()
capture = cv2.VideoCapture(str(video))
count = 0
while capture.read()[0]:
    count += 1
assert count == 168
plate = Image.new('RGB',(1350,1160),'#102024')
draw = ImageDraw.Draw(plate)
try:
    font = ImageFont.truetype('DejaVuSans.ttf',22)
except OSError:
    font = ImageFont.truetype('segoeui.ttf',22)
for col, title in enumerate(['Başlangıç','Odak evresi','Son evre']):
    draw.text((col*450+16,8),title,font=font,fill='#d8e9e4')
for row,(sample,title) in enumerate([('healthy','Sağlıklı'),('focal','Fokal kalış'),('diseased','Daha geniş ağa yayılım')]):
    top = 42 + row*372
    draw.text((16,top),title,font=font,fill='#c9dfca')
    for col, view in enumerate(['ilk','odak','yayilim']):
        with Image.open(out/f'{sample}-{view}.png') as image:
            plate.paste(image.resize((435,340),Image.Resampling.LANCZOS),(col*450+7,top+29))
plate.save(out/'karsilastirma.png')
public = Path('public/evidence/epilepsy')
public.mkdir(parents=True, exist_ok=True)
for file in (video, out/'karsilastirma.png'):
    copyfile(file, public/file.name)
print(f'{count} frames; 12 fps; video only.')
