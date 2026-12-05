"""Run from the repository root after capture.mjs (requires opencv-python)."""
from pathlib import Path
import cv2

frames = Path(".qa/air-frames")
out = Path("teslim/asthma/sessiz.webm")
writer = cv2.VideoWriter(str(out), cv2.CAP_FFMPEG,
                         cv2.VideoWriter_fourcc(*"VP80"), 12, (1200, 680))
assert writer.isOpened(), "VP8 encoder missing"
for index in range(120):
    frame = cv2.imread(str(frames / f"{index:03}.jpg"))
    assert frame.shape[:2] == (680, 1200) and frame.std() > 5, index
    writer.write(frame)
writer.release()
video = cv2.VideoCapture(str(out))
for index in range(120):
    ok, frame = video.read()
    assert ok, index
    if index in [2, 23, 42, 50, 69, 85, 99, 112]:
        cv2.imwrite(str(frames / f"v{index:03}.png"), frame)
assert not video.read()[0]
video.release()
print("120 decoded frames, 1200 x 680, 12 fps, 10 seconds, video only")
