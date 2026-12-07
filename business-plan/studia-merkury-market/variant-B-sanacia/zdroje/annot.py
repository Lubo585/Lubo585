"""Annotated aerial views: callout marking the sunken river channel (SK / PL)."""
import os
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); IMG = os.path.join(HERE, "img")
TXT = {"sk": "Potok Jakubianka tečie v zahĺbenom koryte\norientačne 6 – 8 m pod úrovňou areálu", "pl": "Potok Jakubianka płynie w zagłębionym korycie\norientacyjnie 6 – 8 m poniżej poziomu terenu"}
# view: (river point x,y ; text box x,y) in image fractions (origin top-left)
POS = {"aerial_se": ((0.925, 0.70), (0.755, 0.115)), "aerial_ne": ((0.105, 0.66), (0.20, 0.90)), "aerial_sw": ((0.80, 0.335), (0.80, 0.075))}
for v, (pt, bx) in POS.items():
    im = Image.open(os.path.join(IMG, v + ".jpg")).convert("RGB"); W, H = im.size
    for l, t in TXT.items():
        fig = plt.figure(figsize=(W / 200, H / 200), dpi=200); ax = fig.add_axes([0, 0, 1, 1]); ax.imshow(im); ax.axis("off"); ax.set_xlim(0, W); ax.set_ylim(H, 0)
        ax.annotate(t, xy=(pt[0] * W, pt[1] * H), xytext=(bx[0] * W, bx[1] * H), ha="center", va="center", fontsize=12.5, fontweight="bold", color="white", linespacing=1.25,
                    bbox=dict(boxstyle="round,pad=0.5", fc="#FF4000", ec="white", lw=1.5), arrowprops=dict(arrowstyle="-|>,head_width=0.5,head_length=0.9", color="white", lw=3.0, shrinkA=0, shrinkB=2))
        out = os.path.join(IMG, f"{v}_{l}.png"); fig.savefig(out); plt.close(fig); Image.open(out).convert("RGB").save(os.path.join(IMG, f"{v}_{l}.jpg"), quality=90); os.remove(out)
    print("annotated", v)
