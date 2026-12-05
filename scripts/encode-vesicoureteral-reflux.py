"""Encode the actual Chrome frames. Requires Python, opencv-python and Pillow."""
from pathlib import Path
import argparse
import shutil
import cv2
from PIL import Image, ImageChops

parser = argparse.ArgumentParser()
parser.add_argument("--review-dir", type=Path)
parser.add_argument("--upper", action="store_true")
args = parser.parse_args()
scene = "upper" if args.upper else "mild"
frames = Path(".qa/vesicoureteral-reflux-acceptance") / scene / "frames"
out = Path("artifacts/vesicoureteral-reflux") / scene
clip = out / "sessiz.webm"
writer = cv2.VideoWriter(str(clip), cv2.VideoWriter_fourcc(*"VP80"), 12, (1280, 720))
assert writer.isOpened()
try:
    for index in range(145):
        frame = cv2.imread(str(frames / f"{index:03}.png"))
        assert frame is not None and frame.shape[:2] == (720,1280)
        writer.write(frame)
finally:
    writer.release()

movie = clip.read_bytes()
def vint(data, pos, keep_marker):
    first = data[pos]
    width = 1
    mask = 0x80
    while not first & mask:
        width += 1
        mask >>= 1
    value = int.from_bytes(data[pos:pos+width], "big")
    if not keep_marker:
        value &= (1 << (7 * width)) - 1
    return value, pos+width
def elements(data):
    cursor = 0
    while cursor < len(data):
        key, off = vint(data, cursor, True)
        length, off = vint(data, off, False)
        yield key, data[off:off+length]
        cursor = off+length
segment = dict(elements(movie))[0x18538067]
tracks = next(data for key, data in elements(segment) if key == 0x1654AE6B)
entries = [dict(elements(data)) for key, data in elements(tracks) if key == 0xAE]
assert len(entries) == 1 and entries[0][0x83] == b'\x01'
assert entries[0][0x86] == b'V_VP8'

reader = cv2.VideoCapture(str(clip))
assert reader.isOpened() and round(reader.get(cv2.CAP_PROP_FRAME_COUNT)) == 145
if args.review_dir:
    args.review_dir.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(clip, args.review_dir / "kayit.webm")
    for index, frame_number in enumerate([0,12,24,36,48,60,72,84,96,108,116,118,120,122,124,132,144]):
        reader.set(cv2.CAP_PROP_POS_FRAMES, frame_number)
        ok, img = reader.read()
        assert ok
        cv2.imwrite(str(args.review_dir / f"{index+1:02}.png"), img)
reader.release()
pair = Image.open(out / "karsilastirma.png").convert("RGB")
left = pair.crop((0,0,640,720))
right = pair.crop((640,0,1280,720))
assert ImageChops.difference(left, right).getbbox()
left.save(out / "saglikli.png")
right.save(out / "hastalikli.png")
print("145 Chrome frames, one silent VP8 video stream, 12 fps, 1280 x 720")
