"""Encode the offline Chromium frames after capture.mjs. Run from the repository root."""

import os
from pathlib import Path
import shutil

import cv2


frames = Path(".qa/liver-frames")
output = Path("teslim/fatty-liver/sessiz.webm")
width, height = 1200, 680
frame_count, fps = 132, 12
writer = cv2.VideoWriter(
    str(output), cv2.CAP_FFMPEG, cv2.VideoWriter_fourcc(*"VP80"), fps, (width, height)
)
assert writer.isOpened(), "OpenCV VP8 encoder unavailable"
try:
    for index in range(frame_count):
        frame = cv2.imread(str(frames / f"{index:03}.jpg"))
        assert frame is not None and frame.shape[:2] == (height, width), index
        assert cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY).std() > 5, f"Blank frame {index}"
        writer.write(frame)
finally:
    writer.release()

samples = {}
video = cv2.VideoCapture(str(output))
try:
    assert abs(video.get(cv2.CAP_PROP_FPS) - fps) < 0.01
    for index in range(frame_count):
        decoded, frame = video.read()
        assert decoded and frame.shape[:2] == (height, width), index
        if index in (0, 20, 42, 65, 90, 105, 116, 131):
            samples[index] = frame
    assert not video.read()[0]
finally:
    video.release()


def mean_change(first, second):
    return float(cv2.absdiff(first, second).mean())


assert mean_change(samples[0], samples[20]) > 1, "Organ-to-lobule cut is missing"
assert mean_change(samples[20], samples[42]) > 1, "Lobule-to-cell cut is missing"
start, end = samples[42], samples[90]
healthy = mean_change(start[:, : width // 2], end[:, : width // 2])
steatotic = mean_change(start[:, width // 2 :], end[:, width // 2 :])
assert steatotic > max(0.65, healthy * 3), f"Growth must be isolated to one panel: {healthy=}, {steatotic=}"
assert mean_change(end, samples[105]) < 1, "Mature cell did not hold"
assert mean_change(end, samples[116]) > 1, "Return to lobule is missing"
assert mean_change(samples[116], samples[131]) < 1, "The final lobule did not hold"

if review := os.environ.get("LIVER_REVIEW_DIR"):
    directory = Path(review)
    shutil.copyfile(output, directory / "sequence.webm")
    for index, frame in enumerate(samples.values(), start=1):
        assert cv2.imwrite(str(directory / f"v{index:02}.png"), frame)
print(f"{frame_count} decoded frames, {width} × {height}, {fps} fps, {frame_count / fps:g} seconds, no audio")
