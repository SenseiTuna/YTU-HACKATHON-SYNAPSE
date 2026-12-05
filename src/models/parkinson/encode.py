"""Encode the offline Chromium frames after capture.mjs. Run from the repository root."""

import os
from pathlib import Path
import shutil

import cv2


frames = Path(".qa/parkinson-frames")
output = Path("teslim/parkinson/sessiz.webm")
width, height = 1200, 720
frame_count, fps = 180, 12
writer = cv2.VideoWriter(
    str(output), cv2.CAP_FFMPEG, cv2.VideoWriter_fourcc(*"VP80"), fps, (width, height)
)
assert writer.isOpened(), "OpenCV VP8 encoder unavailable"
try:
    for index in range(frame_count):
        frame = cv2.imread(str(frames / f"{index:03}.jpg"))
        assert frame is not None and frame.shape[:2] == (height, width), index
        grayscale = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        assert grayscale[:, : width // 2].std() > 4, f"Blank healthy panel at {index}"
        assert grayscale[:, width // 2 :].std() > 4, f"Blank affected panel at {index}"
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
        if index in (0, 22, 37, 49, 58, 71, 81, 101, 120, 139, 153, 167, 179):
            samples[index] = frame
    assert not video.read()[0]
finally:
    video.release()


def mean_change(first, second):
    return float(cv2.absdiff(first, second).mean())


def terminal_release_pixels(frame):
    # Gold dots are release markers in the terminal crop. Sample each matched target.
    target = cv2.cvtColor(frame[:450], cv2.COLOR_BGR2HSV)
    marker = cv2.inRange(target, (14, 45, 105), (41, 255, 255))
    return cv2.countNonZero(marker[:, : width // 2]), cv2.countNonZero(marker[:, width // 2 :])


def impulse_distance_from_source(panel):
    arrow = cv2.inRange(panel, (182, 200, 182), (255, 255, 255))
    source = cv2.inRange(cv2.cvtColor(panel, cv2.COLOR_BGR2HSV), (10, 65, 100), (36, 255, 255))
    source[:310] = 0
    arrow_mass = cv2.moments(arrow, binaryImage=True)
    source_mass = cv2.moments(source, binaryImage=True)
    assert arrow_mass["m00"] > 20 and source_mass["m00"] > 20, "Impulse or source disappeared from the pathway"
    return source_mass["m01"] / source_mass["m00"] - arrow_mass["m01"] / arrow_mass["m00"]


assert mean_change(samples[0], samples[22]) > 0.5, "Coronal overview did not give way to the pathway"
assert mean_change(samples[49], samples[58]) > 0.5, "Terminal cut is missing"
early_impulse = impulse_distance_from_source(samples[37][:, : width // 2])
late_impulse = impulse_distance_from_source(samples[49][:, : width // 2])
assert late_impulse > early_impulse + 30, "Impulse did not advance from source toward target"
assert impulse_distance_from_source(samples[139][:, width // 2 :]) > 30, "Surviving axons do not conduct"
before, after = samples[81], samples[120]  # Identical phase/view, independent long-term loss.
comparison = mean_change(before[:, : width // 2], after[:, : width // 2])
degeneration = mean_change(before[:, width // 2 :], after[:, width // 2 :])
assert degeneration > max(0.2, comparison * 2), f"No separate degeneration: {comparison=}, {degeneration=}"
remaining_activity = mean_change(samples[153][:, width // 2 :], samples[167][:, width // 2 :])
assert remaining_activity > 0.03, f"Remaining terminals show no activity: {remaining_activity=}"
first_healthy, first_affected = terminal_release_pixels(samples[71])
last_healthy, last_affected = terminal_release_pixels(samples[167])
assert first_healthy > 100 and abs(first_affected - first_healthy) < first_healthy * 0.2, "Initial release differs between panels"
assert last_affected > 100 and last_affected < last_healthy * 0.65, "Remaining release is missing or full-strength"
assert mean_change(samples[167], samples[179]) < 0.7, "Missing final hold"

if review := os.environ.get("PARKINSON_REVIEW_DIR"):
    directory = Path(review)
    shutil.copyfile(output, directory / "sequence.webm")
    for index, frame in enumerate(samples.values(), start=1):
        assert cv2.imwrite(str(directory / f"v{index:02}.png"), frame)
print(f"{frame_count} decoded frames, {width} x {height}, {fps} fps, {frame_count / fps:g} seconds, no audio")
