from pathlib import Path
from shutil import copyfile
import cv2
from PIL import Image, ImageDraw, ImageFont

out = Path('deliverables/polycystic-kidney')
frames = Path('.qa/polycystic-kidney-frames')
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
plate = Image.new('RGB',(1024,1340),'#102024')
draw = ImageDraw.Draw(plate)
try:
    font = ImageFont.truetype('DejaVuSans.ttf', 24)
except OSError:
    font = ImageFont.truetype('segoeui.ttf', 24)
for col,(sample,title) in enumerate([('healthy','Sağlıklı'),('diseased','Polikistik böbrek')]):
    draw.text((col*512+16,9),title,font=font,fill='#e5f3ed')
    for row,view in enumerate(['kontur','erken','ileri']):
        caption = ['Dış kontur', 'Erken evre · koronal kesit', 'İleri evre · aynı kesit'][row]
        if col == 0:
            draw.text((16, 42+row*430), caption, font=font, fill='#a8d1bd')
        with Image.open(out/f'{sample}-{view}.png') as image:
            plate.paste(image.resize((512,400),Image.Resampling.LANCZOS),(col*512,76+row*430))
plate.save(out/'karsilastirma.png')
public = Path('public/evidence/polycystic-kidney')
public.mkdir(parents=True, exist_ok=True)
for file in (video, out/'karsilastirma.png'):
    copyfile(file, public/file.name)
print(f'{count} frames; 12 fps; video only.')
