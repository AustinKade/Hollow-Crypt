#!/usr/bin/env python3
"""Read sprite pixels and emit QA measurements; never write or alter image art.

Requires Pillow, NumPy, and SciPy. JSON measurements are review aids, not approved
runtime anchors or evidence that a generated sequence is a usable animation.
"""

import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage


DIRECTIONS = ["S", "SW", "W", "NW", "N", "NE", "E", "SE"]


def bounds(mask):
    yy, xx = np.nonzero(mask)
    if not len(xx):
        return None
    return [int(xx.min()), int(yy.min()), int(xx.max()) + 1, int(yy.max()) + 1]


def estimate_anchor(body_mask, box):
    """Estimate a boot band around the torso's occupied-pixel median, not a blade tip."""
    if box is None:
        return None
    x0, y0, x1, y1 = box
    height = y1 - y0
    torso = body_mask[y0 + int(height * .25):max(y0 + 1, y0 + int(height * .65))]
    mass = torso.sum(axis=0).astype(float)
    if not mass.sum():
        return None
    center = int(np.searchsorted(np.cumsum(mass), mass.sum() / 2))
    half_width = max(3, int(round(height * .20)))
    left, right = max(0, center - half_width), min(body_mask.shape[1], center + half_width + 1)
    support = body_mask[y0 + int(height * .50):, left:right]
    yy, xx = np.nonzero(support)
    if not len(xx):
        return None
    foot_y = int(yy.max()) + y0 + int(height * .50) + 1
    band_height = max(3, int(round(height * .09)))
    band = body_mask[max(0, foot_y - band_height):foot_y, left:right]
    _, band_x = np.nonzero(band)
    return {
        "x": round((int(band_x.min()) + int(band_x.max())) / 2 + left, 2),
        "y": foot_y,
        "lowerBandHeight": band_height,
        "torsoColumnCenter": center,
        "silhouetteBelowAnchor": y1 - foot_y,
        "confidence": "manual-review-required",
    }


def pixel_signature(pixels, mask, box):
    """Ignore transparent padding while retaining thresholded visible pixel data."""
    if box is None:
        return None
    x0, y0, x1, y1 = box
    submask = mask[y0:y1, x0:x1]
    visible = pixels[y0:y1, x0:x1][submask]
    digest = hashlib.sha256()
    digest.update(np.asarray(submask.shape, dtype=np.int64).tobytes())
    digest.update(np.packbits(submask).tobytes())
    digest.update(visible.tobytes())
    return digest.hexdigest()


def compare_frames(a, b, threshold):
    """Compare actual source samples after integer translation around the estimate."""
    pa, pb = a["pixels"], b["pixels"]
    aa, ab = a["anchor"], b["anchor"]
    if aa is None or ab is None:
        return None
    ax, ay = int(round(aa["x"])), int(round(aa["y"]))
    bx, by = int(round(ab["x"])), int(round(ab["y"]))
    ma, mb = pa[:, :, 3] > threshold, pb[:, :, 3] > threshold
    ya, xa = np.nonzero(ma)
    yb, xb = np.nonzero(mb)
    ca = {(int(x) - ax, int(y) - ay): pa[y, x] for y, x in zip(ya, xa)}
    cb = {(int(x) - bx, int(y) - by): pb[y, x] for y, x in zip(yb, xb)}
    common = ca.keys() & cb.keys()
    union = ca.keys() | cb.keys()
    iou = len(common) / len(union) if union else 1.0
    if common:
        colors_a = np.array([ca[k][:3] for k in common], dtype=np.float32)
        colors_b = np.array([cb[k][:3] for k in common], dtype=np.float32)
        color_error = float(np.abs(colors_a - colors_b).mean())
    else:
        color_error = None
    return {
        "fromFrame": a["index"],
        "toFrame": b["index"],
        "alignedMaskIoU": round(iou, 5),
        "meanRGBDifferenceOnOverlap": None if color_error is None else round(color_error, 3),
        "exactVisiblePoseDuplicate": a["signature"] == b["signature"],
        "nearStaticCandidate": iou >= .985 and color_error is not None and color_error < 3,
        "interpretation": "A flag requires review; a non-flag does not prove a valid gait or sword swing.",
    }


def inspect(path, args):
    raw = path.read_bytes()
    with Image.open(path) as image:
        original_mode = image.mode
        pixels = np.asarray(image.convert("RGBA"), dtype=np.uint8)
    height, width = pixels.shape[:2]
    alpha = pixels[:, :, 3]
    report = {
        "file": str(path),
        "sha256": hashlib.sha256(raw).hexdigest(),
        "bytes": len(raw),
        "dimensions": {"width": width, "height": height},
        "originalMode": original_mode,
        "layout": args.layout,
        "columns": args.columns,
        "rows": args.rows,
        "directionOrder": DIRECTIONS,
        "alphaThreshold": args.alpha_threshold,
        "lowAlphaThreshold": args.low_alpha_threshold,
        "fullyTransparentFraction": round(float(np.mean(alpha == 0)), 6),
        "warnings": [],
        "frames": [],
        "adjacentPoseComparisons": [],
        "manualApprovalRequired": True,
    }
    if width % args.columns or height % args.rows:
        report["warnings"].append("Nonintegral cells: integer floor boundaries are used; verify the artist's actual grid.")
    if args.layout == "direction-rows" and args.rows != len(DIRECTIONS):
        report["warnings"].append("Direction-row layout expects exactly eight rows; unmatched row labels are not inferred.")
    if args.layout == "directions-grid" and args.columns * args.rows != len(DIRECTIONS):
        report["warnings"].append("Directions-grid layout expects exactly eight cells.")
    if np.mean(alpha == 0) < .01:
        report["warnings"].append("Little or no true transparency: inspect for a baked background/checkerboard.")

    internals = []
    groups = {}
    for row in range(args.rows):
        for col in range(args.columns):
            index = row * args.columns + col
            gx0, gx1 = math.floor(col * width / args.columns), math.floor((col + 1) * width / args.columns)
            gy0, gy1 = math.floor(row * height / args.rows), math.floor((row + 1) * height / args.rows)
            cell = pixels[gy0:gy1, gx0:gx1]
            mask = cell[:, :, 3] > args.alpha_threshold
            low_mask = cell[:, :, 3] > args.low_alpha_threshold
            box = bounds(mask)
            label = row if args.layout == "direction-rows" else index
            direction = DIRECTIONS[label] if label < len(DIRECTIONS) else None
            frame = {
                "index": index, "row": row, "column": col, "direction": direction,
                "phase": col if args.layout == "direction-rows" else 0,
                "cell": [gx0, gy0, gx1 - gx0, gy1 - gy0],
                "alphaBoundsLocal": box,
                "lowAlphaBoundsLocal": bounds(low_mask),
                "strongAlphaBoundsLocal": bounds(cell[:, :, 3] > 220),
                "occupiedPixels": int(mask.sum()),
                "occupiedFraction": round(float(mask.mean()), 6),
                "warnings": [],
            }
            labels, count = ndimage.label(mask, structure=np.ones((3, 3), dtype=np.uint8))
            areas = np.bincount(labels.ravel())[1:]
            if count:
                dominant_id = int(np.argmax(areas)) + 1
                dominant = labels == dominant_id
                dominant_area = int(areas[dominant_id - 1])
                significant = sorted([int(n) for n in areas if n >= max(16, dominant_area * .025)], reverse=True)
                frame["significantComponentAreas"] = significant
                frame["dominantBoundsLocal"] = bounds(dominant)
                anchor = estimate_anchor(dominant, frame["dominantBoundsLocal"])
                frame["estimatedFootAnchorLocal"] = anchor
                if len(significant) > 1:
                    frame["warnings"].append("Multiple substantial components: review detached weapon, shadow, or stray body fragments.")
            else:
                anchor = None
                frame["significantComponentAreas"] = []
                frame["estimatedFootAnchorLocal"] = None
                frame["warnings"].append("EMPTY CELL at the selected alpha threshold.")
            gutter = min(args.gutter, max(1, cell.shape[0] // 2), max(1, cell.shape[1] // 2))
            edges = {
                "left": int(mask[:, :gutter].sum()), "right": int(mask[:, -gutter:].sum()),
                "top": int(mask[:gutter].sum()), "bottom": int(mask[-gutter:].sum()),
            }
            frame["edgeBandOccupiedPixels"] = edges
            if any(edges.values()):
                frame["warnings"].append("Occupied cell-edge band: possible clipping or cross-cell bleed; inspect the original sheet.")
            if box:
                x0, y0, x1, y1 = box
                frame["silhouetteSize"] = {"width": x1 - x0, "height": y1 - y0}
                if anchor and anchor["silhouetteBelowAnchor"] > max(4, (y1 - y0) * .06):
                    frame["warnings"].append("Pixels extend well below estimated boots: review weapon/shadow influence before choosing the anchor.")
                if frame["occupiedFraction"] > .80:
                    frame["warnings"].append("Very high cell coverage: possible baked background or oversized/clipped figure.")
                if frame["occupiedFraction"] < .005:
                    frame["warnings"].append("Very sparse cell: inspect for a missing body or stray pixels.")
            signature = pixel_signature(cell, mask, box)
            frame["visiblePoseSignature"] = signature
            report["frames"].append(frame)
            internals.append({"index": index, "pixels": cell, "anchor": anchor, "signature": signature})
            groups.setdefault(direction, []).append(index)

    for direction, indices in groups.items():
        nonempty = [report["frames"][i] for i in indices if report["frames"][i]["alphaBoundsLocal"]]
        if len(nonempty) > 1:
            heights = [frame["silhouetteSize"]["height"] for frame in nonempty]
            ratio = max(heights) / min(heights)
            if ratio > 1.25:
                report["warnings"].append(f"{direction}: silhouette height varies {ratio:.2f}×; inspect body scale, allowing intended raised weapons/limbs.")
        if args.layout == "direction-rows" and len(indices) > 1:
            pairs = list(zip(indices, indices[1:] + indices[:1]))
            for first, second in pairs:
                comparison = compare_frames(internals[first], internals[second], args.alpha_threshold)
                if comparison:
                    comparison["direction"] = direction
                    report["adjacentPoseComparisons"].append(comparison)
    report["summary"] = {
        "frameCount": len(report["frames"]),
        "emptyCells": [f["index"] for f in report["frames"] if f["alphaBoundsLocal"] is None],
        "edgeContactCells": [f["index"] for f in report["frames"] if any(f["edgeBandOccupiedPixels"].values())],
        "exactDuplicatePairs": [[p["fromFrame"], p["toFrame"]] for p in report["adjacentPoseComparisons"] if p["exactVisiblePoseDuplicate"]],
        "nearStaticPairs": [[p["fromFrame"], p["toFrame"]] for p in report["adjacentPoseComparisons"] if p["nearStaticCandidate"]],
    }
    report["interpretation"] = (
        "Measurements only. Inspect the unmodified source for direction order, anatomy, costume, sword-hand consistency, "
        "genuine alternating steps or swing phases, and motion continuity. Anchors are estimates, not approved metadata. "
        "Do not normalize attack frames by full silhouette height: a raised sword must not shrink the body."
    )
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("images", type=Path, nargs="+")
    parser.add_argument("--columns", type=int, default=4)
    parser.add_argument("--rows", type=int, default=8)
    parser.add_argument("--layout", choices=["direction-rows", "directions-grid"], default="direction-rows")
    parser.add_argument("--alpha-threshold", type=int, default=90)
    parser.add_argument("--low-alpha-threshold", type=int, default=16)
    parser.add_argument("--gutter", type=int, default=3)
    parser.add_argument("--output", type=Path, help="Optional JSON report path. No image output is produced.")
    args = parser.parse_args()
    if args.columns < 1 or args.rows < 1 or args.gutter < 1:
        parser.error("columns, rows, and gutter must be positive")
    if not 0 <= args.low_alpha_threshold < args.alpha_threshold < 255:
        parser.error("require 0 <= low-alpha-threshold < alpha-threshold < 255")
    reports = [inspect(path, args) for path in args.images]
    result = json.dumps({"inspectorVersion": 1, "sheets": reports}, indent=2) + "\n"
    if args.output:
        image_paths = {p.resolve() for p in args.images}
        if args.output.resolve() in image_paths:
            parser.error("refusing to overwrite an input image")
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(result)
        print(str(args.output))
    else:
        print(result, end="")


if __name__ == "__main__":
    main()
