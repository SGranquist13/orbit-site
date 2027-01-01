"""Cuts the home page's images from media/home (see capture-home.mjs) as src/data/home-shots.json says.
A crop is [x, y, width, height] in CSS px of the capture. A dialog ("card") is instead set on a plain
canvas of [width, height], so no half-hidden text from behind it shows. Needs Pillow.
Also writes src/data/home-boxes.json: where each control is, for the demo pointer."""
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "media/home", ROOT / "src/assets/home"
OUT.mkdir(parents=True, exist_ok=True)
shots = json.loads((ROOT / "src/data/home-shots.json").read_text(encoding="utf-8"))
boxes = json.loads((RAW / "boxes.json").read_text(encoding="utf-8"))
APP = (22, 23, 25)
S = 2  # capture scale

for old in OUT.glob("*.png"):
    old.unlink()
out_boxes = {k: v for k, v in boxes.items()}
for name, spec in shots.items():
    for variant in ("d", "m", "s"):
        if variant not in spec:
            continue
        # "sFrames" gives the phone its own still instead of the demo's frames.
        for i, frame in enumerate(spec.get("sFrames", spec["frames"]) if variant == "s" else spec["frames"]):
            src = Image.open(RAW / f"{frame}.png").convert("RGB")
            if "card" in spec:
                c = boxes[spec["card"]]
                w, h = spec[variant]
                piece = src.crop((round(c["x"] * S), round(c["y"] * S), round((c["x"] + c["width"]) * S), round((c["y"] + c["height"]) * S)))
                mask = Image.new("L", piece.size, 0)
                ImageDraw.Draw(mask).rounded_rectangle((0, 0, piece.width - 1, piece.height - 1), radius=12 * S, fill=255)
                im = Image.new("RGB", (w * S, h * S), APP)
                ox, oy = (w - c["width"]) / 2, (h - c["height"]) / 2
                im.paste(piece, (round(ox * S), round(oy * S)), mask)
                # the capture rectangle this canvas stands for, for the pointer
                out_boxes[f"{name}-{variant}"] = [c["x"] - ox, c["y"] - oy, w, h]
            else:
                x, y, w, h = spec[variant]
                im = src.crop((x * S, y * S, (x + w) * S, (y + h) * S))
                out_boxes[f"{name}-{variant}"] = [x, y, w, h]
            key = f"{name}-{i}" + ("" if variant == "d" else f"-{variant}")
            im.save(OUT / f"{key}.png", optimize=True)

(ROOT / "src/data/home-boxes.json").write_text(json.dumps(out_boxes, indent=1) + "\n", encoding="utf-8", newline="\n")
print(len(list(OUT.glob("*.png"))), "images", round(sum(f.stat().st_size for f in OUT.glob("*.png")) / 1024), "KB of PNG masters")
