"""Turns mine.jpg + face-landmarks.json into 3D strokes for the hero portrait.

Usage: python scripts/build_face.py [preview.png]
Needs: numpy scipy opencv-python-headless
Output: public/face.bin (see write() for the layout)
"""
import json, math, struct, sys
from pathlib import Path
import cv2, numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import map_coordinates

ROOT = Path(__file__).resolve().parent.parent
W, H = 800, 1000
rng = np.random.default_rng(7)
bgr = cv2.resize(cv2.imread(str(ROOT / "mine.jpg")), (W, H), interpolation=cv2.INTER_AREA)
D = json.loads((ROOT / "scripts/face-landmarks.json").read_text())
lm = np.array(D["lm"]); P2 = lm[:, :2] * [W, H]; Z = -lm[:, 2] * W   # +z faces the viewer

# --- head mask -------------------------------------------------------------
hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
grey_bg = (hsv[..., 1] < 22) & (hsv[..., 2] > 165)
gc = np.full((H, W), cv2.GC_PR_FGD, np.uint8)
gc[grey_bg] = cv2.GC_BGD
gc[:55] = cv2.GC_BGD; gc[:680, 600:] = cv2.GC_BGD
cv2.fillConvexPoly(gc, cv2.convexHull(P2.astype(np.int32)), cv2.GC_FGD)
cv2.grabCut(bgr, gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
mask = ((gc == 1) | (gc == 3)).astype(np.uint8)
# head, neck and collar; the shoulders dissolve further down
keep = np.zeros_like(mask)
keep[:690] = 1
cv2.fillPoly(keep, [np.array([[128,680],[545,680],[528,712],[512,760],[470,830],[430,930],[200,930],[128,850]], np.int32)], 1)
mask = cv2.morphologyEx(mask & keep, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(mask)
mask = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
mask = cv2.erode(cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)), np.ones((3, 3), np.uint8))

# --- depth: landmarks on the face, a rounded skull everywhere else -----------
cx = P2[:, 0].mean(); back = Z[234]
ctrl, cz = [P2], [Z]
cnt = max(cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0].astype(float)
edge = cnt[::22]; edge = edge[edge[:, 1] < 690]
hull = cv2.convexHull(P2.astype(np.float32))
edge = edge[[cv2.pointPolygonTest(hull, (float(x), float(y)), True) < -26 for x, y in edge]]
ctrl.append(edge); cz.append(np.where(edge[:, 1] < 400, back - 30, back - 22))
top = P2[10]                                   # hairline centre
for f, dz in ((.3, -2), (.6, -34), (.85, -90)):   # crown curves backwards
    y = top[1] + (70 - top[1]) * f
    for dx in (-150, -75, 0, 75, 150):
        ctrl.append(np.array([[cx + dx * (1 - .25 * f), y]])); cz.append(np.array([Z[10] + dz - (dx / 150) ** 2 * 62]))
for y, drop in ((850, 42), (920, 62), (990, 72)):                           # neck sits behind the chin
    for dx in (-330, -220, -110, 0, 100, 220, 330): ctrl.append(np.array([[cx + dx, y]])); cz.append(np.array([Z[152] - drop - abs(dx) * .3]))
C, CZ = np.vstack(ctrl), np.concatenate(cz)
gx, gy = np.meshgrid(np.arange(0, W, 8), np.arange(0, H, 8))
small = RBFInterpolator(C, CZ, neighbors=60, smoothing=6, kernel="thin_plate_spline")(np.c_[gx.ravel(), gy.ravel()]).reshape(gx.shape)
small = np.clip(small, back - 130, Z.max() + 4)
depth = cv2.GaussianBlur(cv2.resize(small.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), 3)
# calm the rim, where a few pixels sideways would mean a big jump in depth
soft = cv2.GaussianBlur(depth, (0, 0), 20, sigmaY=34)
inside = cv2.distanceTransform(mask, cv2.DIST_L2, 5)
k = np.clip((inside - 8) / 62, 0, 1); k = cv2.GaussianBlur((k * k * (3 - 2 * k)).astype(np.float32), (0, 0), 6)
depth = depth * k + soft * (1 - k)

# --- tone and stroke direction ------------------------------------------------
g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
g = cv2.createCLAHE(2.2, (6, 6)).apply(g).astype(np.float32) / 255
g[mask == 0] = .75
dark = np.clip((.80 - cv2.GaussianBlur(g, (0, 0), 2.0)) / .62, 0, 1)
# form shading, so the nose, cheeks and ears read even where the photo is bright
sx, sy = np.gradient(cv2.GaussianBlur(depth, (0, 0), 4))[::-1]
slope = 1 - 1 / np.sqrt(1 + 1.6 * (sx ** 2 + sy ** 2))
dark = np.clip(np.maximum(dark, .15) + .42 * slope, 0, 1)
ears = np.zeros((H, W), np.float32)
for c in ((104, 468), (546, 482)): cv2.ellipse(ears, c, (24, 74), 0, 0, 360, 1, -1)
dark = np.maximum(dark, cv2.GaussianBlur(ears, (0, 0), 4) * .5)
gs = cv2.GaussianBlur(g, (0, 0), 1.3)
ix, iy = cv2.Sobel(gs, cv2.CV_32F, 1, 0), cv2.Sobel(gs, cv2.CV_32F, 0, 1)
J = [cv2.GaussianBlur(a, (0, 0), 6) for a in (ix * ix, ix * iy, iy * iy)]
ang = .5 * np.arctan2(2 * J[1], J[0] - J[2]) + math.pi / 2
coh = np.sqrt((J[0] - J[2]) ** 2 + 4 * J[1] ** 2)
# fall back to lines that wrap round the form where the skin is flat
dzx = cv2.GaussianBlur(cv2.Sobel(depth, cv2.CV_32F, 1, 0, scale=1 / 8), (0, 0), 6)
dzy = cv2.GaussianBlur(cv2.Sobel(depth, cv2.CV_32F, 0, 1, scale=1 / 8), (0, 0), 6)
form = np.arctan2(.16 * dzx * np.sign(dzy + 1e-6) , np.ones_like(dzx))
w = np.clip(coh / .035, 0, 1)
c2 = w * np.cos(2 * ang) + (1 - w) * .55 * np.cos(2 * form)
s2 = w * np.sin(2 * ang) + (1 - w) * .55 * np.sin(2 * form)
c2, s2 = cv2.GaussianBlur(c2, (0, 0), 2), cv2.GaussianBlur(s2, (0, 0), 2)
theta = .5 * np.arctan2(s2, c2)
sep = 4.2 + 11 * (1 - dark) ** 1.5             # spacing between strokes

# --- evenly spaced streamlines ---------------------------------------------------
CELL = 4; grid = {}
def near(x, y, r):
    k = int(r // CELL) + 1; a, b = int(x // CELL), int(y // CELL)
    for i in range(a - k, a + k + 1):
        for j in range(b - k, b + k + 1):
            for (u, v) in grid.get((i, j), ()):
                if (u - x) ** 2 + (v - y) ** 2 < r * r: return True
    return False
def walk(x, y, s):
    out = []; px, py = None, None
    for _ in range(60):
        xi, yi = int(x), int(y)
        if not (0 <= xi < W and 0 <= yi < H) or not free[yi, xi]: break
        if out and near(x, y, sep[yi, xi] * .55): break
        out.append((x, y))
        t = theta[yi, xi]; dx, dy = math.cos(t), math.sin(t)
        if px is None: dx, dy = dx * s, dy * s
        else:
            dot = dx * px + dy * py
            if dot < 0: dx, dy, dot = -dx, -dy, -dot
            if dot < .75: break
        px, py = dx, dy; x += dx * 2.6; y += dy * 2.6
    return out
free = (mask & (cv2.GaussianBlur(dark, (0, 0), 5) > .5) & (np.arange(H)[:, None] < 800)).astype(np.uint8)
IRIS = []
for l in ([469,470,471,472],[474,475,476,477]):
    c = P2[l].mean(0); rad = float(np.linalg.norm(P2[l] - c, axis=1).mean()); IRIS.append((c, rad))
    cv2.circle(free, (int(c[0]), int(c[1])), int(rad + 1), 0, -1)
ys, xs = np.nonzero(free)
order = rng.permutation(len(xs)); order = order[np.argsort(-dark[ys[order], xs[order]] + rng.random(len(order)) * .5)]
strokes = []
for i in order[::3]:
    x, y = float(xs[i]), float(ys[i])
    if near(x, y, sep[ys[i], xs[i]]): continue
    a, b = walk(x, y, 1), walk(x, y, -1)
    line = b[::-1][:-1] + a
    if len(line) < 9: continue
    for p in line: grid.setdefault((int(p[0] // CELL), int(p[1] // CELL)), []).append(p)
    strokes.append(np.array(line))

# --- crisp feature contours from the landmarks -------------------------------------
LOOPS = {
 "eye": [[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7,33],[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249,263]],
 "iris": [[469,470,471,472,469],[474,475,476,477,474]],
 "lip": [[61,185,40,39,37,0,267,269,270,409,291],[61,146,91,181,84,17,314,405,321,375,291],[78,191,80,81,82,13,312,311,310,415,308]],
 "nose": [[129,64,98,97,2,326,327,294,358]],
}
def smooth(pts, closed, n):
    p = np.array(pts, float)
    for _ in range(3):
        q = np.vstack([p[:-1] * .75 + p[1:] * .25, p[:-1] * .25 + p[1:] * .75]).reshape(2, -1, 2).transpose(1, 0, 2).reshape(-1, 2)
        p = np.vstack([q, q[:1]]) if closed else np.vstack([p[:1], q, p[-1:]])
    return p
feats = []
for k, ls in LOOPS.items():
    for l in ls:
        if k == "iris":
            c = P2[l[:-1]].mean(0); r = np.linalg.norm(P2[l[:-1]] - c, axis=1).mean()
            for rr, in ((1.0,), (.45,)):
                t = np.linspace(0, 2 * math.pi, 28); feats.append(c + np.c_[np.cos(t), np.sin(t)] * r * rr)
        else: feats.append(smooth(P2[l], l[0] == l[-1], 3))

for c, rad in IRIS:                       # fine spokes inside each iris
    for t in np.linspace(0, 2 * math.pi, 30, endpoint=False):
        v = np.array([math.cos(t), math.sin(t)]); feats.append(np.array([c + v * rad * .5, c + v * rad * .72, c + v * rad * .94]))

# --- neural layer: sparse nodes and links across the face -------------------------------
pick, used = [], []
for i in rng.permutation(468):
    p = P2[i]
    if mask[min(int(p[1]), H - 1), int(p[0])] and all((p[0]-u[0])**2 + (p[1]-u[1])**2 > 27**2 for u in used): pick.append(p); used.append(p)
for i in rng.permutation(len(xs))[:6000]:
    p = np.array([xs[i], ys[i]], float)
    if all((p[0]-u[0])**2 + (p[1]-u[1])**2 > 40**2 for u in used): pick.append(p); used.append(p)
nodes = np.array(pick)
from scipy.spatial import Delaunay
links = {tuple(sorted((t[a], t[(a + 1) % 3]))) for t in Delaunay(nodes).simplices for a in range(3)}
links = [l for l in links if np.linalg.norm(nodes[l[0]] - nodes[l[1]]) < 62]

# --- export ------------------------------------------------------------------------------
S = 1 / 330; oy = 450
def z_at(p): return map_coordinates(depth, [p[:, 1], p[:, 0]], order=1, mode='nearest')
z0 = float(np.median(Z)) - 70
def to3(p, lift=0): return np.c_[(p[:, 0] - cx) * S, (oy - p[:, 1]) * S, (z_at(p) - z0 + lift) * S * .86]
def samp(img, p): return img[np.clip(p[:, 1].astype(int), 0, H - 1), np.clip(p[:, 0].astype(int), 0, W - 1)]
fadeY = lambda p: np.clip((850 - p[:, 1]) / 150, 0, 1)
seg = []   # ax ay az bx by bz alpha width kind seed t0 t1
def add(p, alpha, width, kind, lift=0):
    q = to3(p, lift); seed = rng.random(); t = np.linspace(0, 1, len(p)); a = alpha * fadeY(p)
    for i in range(len(p) - 1):
        seg.append((*q[i], *q[i + 1], (a[i] + a[i + 1]) / 2, width, kind, seed, t[i], t[i + 1]))
for s in strokes:
    s = s[::2]
    d = samp(dark, s); add(s, np.clip(.75 * d, 0, 1) * np.sin(np.linspace(.25, math.pi - .25, len(s))), .5 + .35 * float(d.mean()), 0, .8)
for a, b in links:
    p = np.linspace(nodes[a], nodes[b], 4); add(p, np.full(4, .26), .5, 2, 3)
seg = np.array(seg, np.float32); N3 = to3(nodes, 3.2).astype(np.float32)
# --- nano particles: the photo's own light and shade, as blue-noise dots -------------------
lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32) / 255
m3 = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 45) + 1e-3
light = cv2.GaussianBlur(lab * mask, (0, 0), 45) / m3            # uneven room light
L = lab - .35 * (light - float(lab[mask > 0].mean()))
L = L + .9 * (L - cv2.GaussianBlur(L, (0, 0), 2.2)) + .45 * (L - cv2.GaussianBlur(L, (0, 0), 14))
lo, hi = np.percentile(L[(mask > 0) & (np.arange(H)[:, None] < 760)], [3, 95])
ink = np.clip((hi - L) / (hi - lo), 0, 1)
ink = .05 + .93 * ink ** 1.12
rows = np.arange(H, dtype=np.float32)[:, None]
noise = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), 7); noise = (noise - noise.min()) / np.ptp(noise)
ink = ink * mask * np.clip((905 - rows + (noise - .5) * 130) / 170, 0, 1)
err = ink.copy(); on = np.zeros((H, W), bool)
for y in range(H - 1):                          # serpentine Floyd-Steinberg
    step = 1 if y % 2 else -1; row, nxt = err[y], err[y + 1]
    for x in (range(1, W - 1) if step == 1 else range(W - 2, 0, -1)):
        v = row[x]
        if v == 0: continue
        q = v > .5; on[y, x] = q; e = v - q
        row[x + step] += e * .4375; nxt[x - step] += e * .1875; nxt[x] += e * .3125; nxt[x + step] += e * .0625
on &= mask.astype(bool)
py, px = np.nonzero(on); D2 = np.c_[px, py] + rng.random((len(px), 2)) * .7 - .35
mix = rng.permutation(len(px)); D2, py, px = D2[mix], py[mix], px[mix]   # shuffled, so phones can draw a subset
D3 = to3(D2); tone = np.clip(ink[py, px], 0, 1)
# occluder height grid
gw, gh = 81, 101
gm = cv2.resize(mask, (W, H)); hx, hy = np.meshgrid(np.linspace(0, W - 1, gw), np.linspace(0, H - 1, gh))
occ = to3(np.c_[hx.ravel(), hy.ravel()], -15).astype(np.float32); om = samp(gm, np.c_[hx.ravel(), hy.ravel()]).astype(np.float32)
def write(name, n):
  with open(ROOT / "public" / name, "wb") as f:
    f.write(struct.pack("<5I", len(seg), len(N3), gw, gh, n))
    f.write(np.clip(np.round(seg[:, :6] * 8000), -32767, 32767).astype("<i2").tobytes())
    f.write(np.clip(np.round(seg[:, 6:12] * [255, 100, 1, 255, 255, 255]), 0, 255).astype(np.uint8).tobytes())
    f.write(np.clip(np.round(D3[:n] * 8000), -32767, 32767).astype("<i2").tobytes()); f.write(np.round(tone[:n] * 255).astype(np.uint8).tobytes())
    f.write(N3.astype("<f4").tobytes()); f.write(np.c_[occ, om].astype("<f4").tobytes())
write("face.bin", len(D3)); write("face-lite.bin", int(len(D3) * .4))   # phones get the light one
print("strokes", len(strokes), "segments", len(seg), "nodes", len(N3), "links", len(links), "dots", len(D3), "bytes", (ROOT / "public/face.bin").stat().st_size)

# still image, used when WebGL is unavailable; optional preview with two turned views
def render(yaw, K=2):
    c, sn = math.cos(yaw), math.sin(yaw); cov = np.zeros((1000 * K, 800 * K), np.float32)
    def flat(v):
        x, z = c * v[..., 0] + sn * v[..., 2], -sn * v[..., 0] + c * v[..., 2]; k = 6 / (6 - z)
        return np.stack([(400 + x * k * 330) * K, (450 - v[..., 1] * k * 330) * K], -1)
    q = np.round(flat(D3)).astype(int); ok = (q[:, 0] > 0) & (q[:, 0] < 800 * K - 1) & (q[:, 1] > 0) & (q[:, 1] < 1000 * K - 1)
    np.maximum.at(cov, (q[ok, 1], q[ok, 0]), .55 + .45 * tone[ok]); cov = np.maximum(cov, cv2.dilate(cov, np.ones((2, 2), np.uint8)) * .8)
    A, B = flat(seg[:, :3]), flat(seg[:, 3:6]); ln = np.zeros_like(cov)
    for i in range(len(seg)): cv2.line(ln, tuple(int(v * 16) for v in A[i]), tuple(int(v * 16) for v in B[i]), float(seg[i, 6]) * .6, 1, cv2.LINE_AA, 4)
    a8 = np.clip(1 - (1 - cov) * (1 - ln), 0, 1); return a8
a8 = render(0); rgb = np.full((*a8.shape, 3), (240, 72, 18), np.float32)
cv2.imwrite(str(ROOT / "public/face-still.png"), np.dstack([rgb, a8 * 255]).astype(np.uint8))
if len(sys.argv) > 1:
    flatten = lambda a: ((251, 243, 239) * (1 - a[..., None]) + np.array([225, 60, 14]) * a[..., None]).astype(np.uint8)
    cv2.imwrite(sys.argv[1], cv2.resize(np.hstack([flatten(a8), flatten(render(.55))]), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA))
