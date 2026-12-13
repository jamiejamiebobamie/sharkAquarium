"""
Builds the generated sprite sheets in public/images/spritesheets/.

    python tools/sprites/make_sprites.py

Needs numpy and Pillow. Output is deterministic, so re-running only changes
files when the numbers below change.

Makes:
  enemysquid_sprite_sheet.png           Jamie's squid export, re-cut onto an even grid
                                        (200x280 cells, 7 frames)
  enemysquid_sprite_sheet_inactive.png  the same, desaturated: how the squid looks while
                                        it isn't hunting (see SquidBoid.js)
  blood_cloud_sprite_sheet.png          bloodCloud.png with room above and below each frame, and its
                                        cut-off top and bottom faded out (no hard edge as it fades)
  ink_cloud_sprite_sheet.png            the squid's ink cloud (the blood cloud's shape, in ink)
"""
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHEETS = os.path.join(ROOT, "public", "images", "spritesheets")

# Jamie's Affinity export (read only; never written to). Its 7 frames sit on an
# uneven ~199px grid, so each frame is re-centred on the squid's mantle.
SQUID_SOURCE = os.path.expanduser(
    "~/OneDrive/Documents/AffinityFiles/sharkAquarium/enemysquid_sprite_sheet/enemysquid_sprite_sheet.png")
SQUID_SHEET = os.path.join(SHEETS, "enemysquid_sprite_sheet.png")
SQUID_INACTIVE_SHEET = os.path.join(SHEETS, "enemysquid_sprite_sheet_inactive.png")
SQUID_FRAMES = 7
SQUID_CELL = (200, 280)  # px per frame; sketch.js draws it at animScale .6

INACTIVE_SATURATION = 0.3  # inactive squid keeps this much of its colour (0 = grey, 1 = unchanged)
INACTIVE_BRIGHTNESS = 0.85  # and this much of its brightness

# bloodCloud.png: 6 frames of 352x192. From the second frame on, the cloud runs into the top
# and bottom of the image, so it ends in a straight line there.
BLOOD_SOURCE = os.path.join(SHEETS, "bloodCloud.png")  # kept as it is
BLOOD_SHEET = os.path.join(SHEETS, "blood_cloud_sprite_sheet.png")
BLOOD_FRAMES = 6
BLOOD_PAD = 32  # px of empty space added above and below each frame (cells become 352x256)
BLOOD_FEATHER = 28  # px: the cloud fades to nothing over this many rows before the old top and bottom

INK_RGB = (18, 16, 34)  # ink colour
INK_DENSITY = 1.6  # ink is denser than the blood wash (alpha multiplier)


def rel(path):
    return os.path.relpath(path, ROOT)


def join_cells(cells):
    w, h = cells[0].size
    out = Image.new("RGBA", (w * len(cells), h), (0, 0, 0, 0))
    for i, c in enumerate(cells):
        out.paste(c, (i * w, 0))
    return out


def recut_squid():
    if not os.path.exists(SQUID_SOURCE):
        print("  (squid source not found, keeping the existing project copy)")
        return
    src = Image.open(SQUID_SOURCE).convert("RGBA")
    a = np.asarray(src)[..., 3]
    cols = np.nonzero((a > 10).any(0))[0]
    runs, s0, prev = [], cols[0], cols[0]
    for c in cols[1:]:
        if c > prev + 1:
            runs.append((s0, prev))
            s0 = c
        prev = c
    runs.append((s0, prev))
    assert len(runs) == SQUID_FRAMES, runs
    cw, ch = SQUID_CELL
    cells = []
    for s0, e0 in runs:
        # mantle centre: the body rows just under the fin tips, which the arms never reach
        band = a[60:110, s0 : e0 + 1] > 10
        xs = np.nonzero(band.any(0))[0]
        cx = s0 + (xs.min() + xs.max()) / 2
        left = int(round(cx - cw / 2))
        cell = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        cell.paste(src.crop((left, 0, left + cw, src.height)), (0, (ch - src.height) // 2))
        cells.append(cell)
    join_cells(cells).save(SQUID_SHEET, optimize=True)
    print(f"  {rel(SQUID_SHEET)}  (from Jamie's export)")


def make_inactive_squid():
    rgba = np.asarray(Image.open(SQUID_SHEET).convert("RGBA")).astype(np.float32)
    rgb, alpha = rgba[..., :3], rgba[..., 3:]
    grey = (rgb * np.array([0.299, 0.587, 0.114], np.float32)).sum(-1, keepdims=True)
    rgb = (grey + (rgb - grey) * INACTIVE_SATURATION) * INACTIVE_BRIGHTNESS
    out = np.concatenate([np.clip(rgb, 0, 255), alpha], -1).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(SQUID_INACTIVE_SHEET, optimize=True)
    print(f"  {rel(SQUID_INACTIVE_SHEET)}")


def make_blood_cloud():
    src = np.asarray(Image.open(BLOOD_SOURCE).convert("RGBA")).astype(np.float32)
    h = src.shape[0]
    # 0 at the cut rows, rising smoothly to 1 at BLOOD_FEATHER rows in
    y = np.arange(h, dtype=np.float32)
    edge = np.clip(np.minimum(y, h - 1 - y) / BLOOD_FEATHER, 0, 1)
    ramp = edge * edge * (3 - 2 * edge)
    src[..., 3] *= ramp[:, None]
    padded = np.zeros((h + 2 * BLOOD_PAD, src.shape[1], 4), np.float32)
    padded[BLOOD_PAD : BLOOD_PAD + h] = src
    Image.fromarray(np.clip(padded, 0, 255).astype(np.uint8), "RGBA").save(BLOOD_SHEET, optimize=True)
    print(f"  {rel(BLOOD_SHEET)}  ({BLOOD_FRAMES} frames, {src.shape[1] // BLOOD_FRAMES}x{h + 2 * BLOOD_PAD})")


def make_ink_cloud():
    blood = Image.open(BLOOD_SHEET).convert("RGBA")
    a = np.asarray(blood)[..., 3].astype(np.float32)
    ink = np.zeros(a.shape + (4,), np.uint8)
    ink[..., 0], ink[..., 1], ink[..., 2] = INK_RGB
    ink[..., 3] = np.clip(a * INK_DENSITY, 0, 255).astype(np.uint8)
    path = os.path.join(SHEETS, "ink_cloud_sprite_sheet.png")
    Image.fromarray(ink, "RGBA").save(path, optimize=True)
    print(f"  {rel(path)}")


def main():
    recut_squid()
    make_inactive_squid()
    make_blood_cloud()
    make_ink_cloud()


if __name__ == "__main__":
    main()
