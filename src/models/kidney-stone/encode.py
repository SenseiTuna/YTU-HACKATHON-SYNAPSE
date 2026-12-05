"""Encode the offline Chromium frames after capture.mjs. Run from the repository root."""

import os
from pathlib import Path
import shutil

import cv2


frames = Path(".qa/renal-frames")
output = Path("teslim/kidney-stone/sessiz.webm")
width, height = 1200, 720
frame_count, fps = 144, 12
writer = cv2.VideoWriter(
    str(output), cv2.CAP_FFMPEG, cv2.VideoWriter_fourcc(*"VP80"), fps, (width, height)
)
assert writer.isOpened(), "OpenCV VP8 encoder unavailable"
try:
    for index in range(frame_count):
        frame = cv2.imread(str(frames / f"{index:03}.jpg"))
        assert frame is not None and frame.shape[:2] == (height, width), index
        grayscale = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        assert grayscale[:, : width // 2].std() > 5, f"Blank healthy panel at frame {index}"
        assert grayscale[:, width // 2 :].std() > 5, f"Blank affected panel at frame {index}"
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
        if index in (0, 17, 38, 52, 62, 68, 79, 91, 116, 128, 143):
            samples[index] = frame
    assert not video.read()[0]
finally:
    video.release()


def mean_change(first, second):
    return float(cv2.absdiff(first, second).mean())


def stone_center(frame):
    # Sample the affected collecting system and proximal ureter in the fixed capture framing.
    region = frame[150:375, 690:910]
    hues = cv2.cvtColor(region, cv2.COLOR_BGR2HSV)
    stone = cv2.inRange(hues, (14, 75, 90), (42, 255, 255))
    moments = cv2.moments(stone, binaryImage=True)
    assert moments["m00"] > 20, "Stone is missing from affected panel"
    return moments["m10"] / moments["m00"], moments["m01"] / moments["m00"]


assert mean_change(samples[0], samples[17]) > 1, "Coronal cut is missing"
before, after = samples[68], samples[116]  # Equal flow phases, different dilation.
comparison = mean_change(before[:, : width // 2], after[:, : width // 2])
affected = mean_change(before[:, width // 2 :], after[:, width // 2 :])
assert affected > max(0.3, comparison * 2), f"Delayed dilation must be unilateral: {comparison=}, {affected=}"
assert mean_change(samples[62][:, : width // 2], samples[68][:, : width // 2]) > 0.04, "Comparison flow is static at impaction"
assert mean_change(samples[79][:, : width // 2], samples[91][:, : width // 2]) > 0.04, "Comparison flow is static during dilation"

# Both regions are downstream from the chamber on the right-hand scene.
affected_distal = (slice(346, 500), slice(811, 889))
opposite_distal = (slice(346, 500), slice(911, 989))
approach = mean_change(samples[17][affected_distal], samples[38][affected_distal])
blocked = mean_change(samples[62][affected_distal], samples[68][affected_distal])
opposite = mean_change(samples[62][opposite_distal], samples[68][opposite_distal])
assert approach > 0.5 and opposite > 0.5 and blocked < opposite / 4, f"Distal flow did not localize: {approach=}, {blocked=}, {opposite=}"

moving_x, moving_y = stone_center(samples[52])
impact_x, impact_y = stone_center(samples[62])
later_x, later_y = stone_center(samples[128])
assert impact_y - moving_y > 8, "Stone did not move downstream into the ureter"
assert abs(impact_x - later_x) < 2 and abs(impact_y - later_y) < 2, "Stone moved during delayed dilation"
assert mean_change(samples[128], samples[143]) < 0.7, "Missing final hold"

if review := os.environ.get("KIDNEY_REVIEW_DIR"):
    directory = Path(review)
    shutil.copyfile(output, directory / "sequence.webm")
    for index, frame in enumerate(samples.values(), start=1):
        assert cv2.imwrite(str(directory / f"v{index:02}.png"), frame)
print(f"{frame_count} decoded frames, {width} x {height}, {fps} fps, {frame_count / fps:g} seconds, no audio")
