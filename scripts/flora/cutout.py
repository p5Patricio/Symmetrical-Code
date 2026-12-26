"""Cuts a flower photographed on a flat colour out of its background.

Usage: python scripts/flora/cutout.py brand/flora/photo/rose.jpg out/rose.png [--solid]

The backdrop is modelled as a smooth surface, so a soft vignette does not matter. Every
pixel near the outline is then split into flower and backdrop, which keeps fine hairs and
removes the backdrop's colour from the edges. With --solid nothing inside the outline becomes
transparent, for flowers with parts that resemble the backdrop.
"""
import sys

import cv2
import numpy as np

SIZE = 1024  # side of the square output
FILL = 0.97  # share of the side taken by the flower's longest dimension


def surface(shape, mask, image):
    """Least-squares second-order fit of the backdrop, per channel."""
    h, w = shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = x / w - 0.5, y / h - 0.5
    terms = np.stack([np.ones_like(x), x, y, x * y, x * x, y * y], -1)
    pick = np.flatnonzero(mask)[::7]
    fit, *_ = np.linalg.lstsq(terms.reshape(-1, 6)[pick], image.reshape(-1, 3)[pick], rcond=None)
    return (terms @ fit).astype(np.float32)


def nearest(values, known):
    """Colour of the closest known pixel, for every pixel."""
    _, labels = cv2.distanceTransformWithLabels(
        (~known).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    table = np.zeros((labels.max() + 1, 3), np.float32)
    table[labels[known]] = values[known]
    return table[labels]


def cutout(image, solid_inside=False):
    image = image.astype(np.float32) / 255
    shape = image.shape[:2]
    border = np.concatenate([image[:12].reshape(-1, 3), image[-12:].reshape(-1, 3)])
    backdrop = np.broadcast_to(np.median(border, 0), image.shape).astype(np.float32)
    for reach in (0.3, 0.16, 0.12):
        backdrop = surface(shape, np.linalg.norm(image - backdrop, axis=2) < reach, image)

    away = np.linalg.norm(image - backdrop, axis=2)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    solid = (away > 0.34).astype(np.uint8)
    # Isolated specks are noise in the backdrop, not flower.
    count, labels, stats, _ = cv2.connectedComponentsWithStats((away > 0.12).astype(np.uint8), connectivity=8)
    keep = stats[:, cv2.CC_STAT_AREA] > 0.01 * stats[1:, cv2.CC_STAT_AREA].max()
    keep[0] = False
    body = keep[labels]
    core = (cv2.erode(solid, kernel) > 0) & body

    flower = nearest(cv2.blur(image, (3, 3)), core)
    span = flower - backdrop
    alpha = np.clip(((image - backdrop) * span).sum(2) / np.maximum((span * span).sum(2), 1e-4), 0, 1)
    alpha = np.clip((alpha - 0.06) / 0.88, 0, 1) * body
    alpha[core] = 1
    if solid_inside:
        _, holes = cv2.connectedComponents((alpha < 0.5).astype(np.uint8), connectivity=4)
        inside = (alpha < 0.5) & (holes != holes[0, 0])
        # The rim of every hole was half transparent too.
        inside = cv2.dilate(inside.astype(np.uint8), kernel, iterations=2) > 0
        far = cv2.distanceTransform((holes != holes[0, 0]).astype(np.uint8), cv2.DIST_L2, 5) > 12
        core = core | (inside & far)
        alpha[core] = 1

    clean = (image - (1 - alpha[..., None]) * backdrop) / np.maximum(alpha[..., None], 0.35)
    trust = np.clip((alpha[..., None] - 0.5) / 0.5, 0, 1)
    colour = np.clip(clean, 0, 1) * trust + flower * (1 - trust)
    colour[core] = image[core]
    return np.dstack([rim(colour, alpha), alpha])


def rim(colour, alpha, width=6):
    """Light from the backdrop tints the last pixels of the outline: give them the hue just inside it."""
    depth = cv2.distanceTransform((alpha > 0.9).astype(np.uint8), cv2.DIST_L2, 5)
    deep = depth > width
    reach = cv2.distanceTransform((~deep).astype(np.uint8), cv2.DIST_L2, 5)
    lab = cv2.cvtColor(np.clip(colour, 0, 1).astype(np.float32), cv2.COLOR_BGR2LAB)
    inner = nearest(cv2.blur(lab, (5, 5)), deep)
    amount = np.clip((width - depth) / 2, 0, 1) * (reach < width * 2.5)
    lab[..., 1:] += (inner[..., 1:] - lab[..., 1:]) * amount[..., None]
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)


def frame(rgba):
    """Centres the flower on a square canvas, scaling only as much as needed."""
    ys, xs = np.nonzero(rgba[..., 3] > 0.1)
    part = rgba[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1].copy()
    part[..., :3] *= part[..., 3:]
    scale = SIZE * FILL / max(part.shape[:2])
    mode = cv2.INTER_CUBIC if scale > 1 else cv2.INTER_AREA
    part = np.clip(cv2.resize(part, None, fx=scale, fy=scale, interpolation=mode), 0, 1)
    canvas = np.zeros((SIZE, SIZE, 4), np.float32)
    h, w = part.shape[:2]
    top, left = (SIZE - h) // 2, (SIZE - w) // 2
    canvas[top : top + h, left : left + w] = part
    canvas[..., :3] /= np.maximum(canvas[..., 3:], 1e-3)
    return (np.clip(canvas, 0, 1) * 255 + 0.5).astype(np.uint8)


if __name__ == '__main__':
    source, target = sys.argv[1:3]
    cv2.imwrite(target, frame(cutout(cv2.imread(source, cv2.IMREAD_COLOR), '--solid' in sys.argv)))
