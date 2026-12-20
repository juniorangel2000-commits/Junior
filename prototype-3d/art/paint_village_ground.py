"""Compõe o solo da vila com as texturas do Handpainted Farm Starter Kit."""

from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageDraw


def smooth(a, b, x):
    t = np.clip((x-a)/(b-a), 0.0, 1.0)
    return t*t*(3-2*t)


def blend(a, b, weight):
    return a*(1-weight[..., None])+b*weight[..., None]


def main():
    textures = Path(sys.argv[1]).resolve()
    output = Path(sys.argv[2]).resolve()
    output.mkdir(parents=True, exist_ok=True)
    size = 1536
    yy, xx = np.mgrid[:size, :size]
    x = 5+(xx+0.5)/size*41
    z = 3+(yy+0.5)/size*37

    def tile(name, metres, region=None):
        image = Image.open(textures / name).convert("RGB")
        if region:
            w, h = image.size
            left, top, right, bottom = region
            image = image.crop((round(left*w), round(top*h), round(right*w), round(bottom*h)))
        pixels = np.asarray(image, dtype=np.float32)
        # A repetição espelhada mantém a continuidade nos recortes do atlas.
        u = np.abs((x/metres - 1) % 2 - 1) * (image.width - 1)
        v = np.abs((z/metres - 1) % 2 - 1) * (image.height - 1)
        return pixels[v.astype(int), u.astype(int)]

    grass = tile("Grass1_Seamless.png", 3.7)
    # Suaviza a saturação para manter coerência com as madeiras do FANTASTIC Village.
    meadow = 0.61 * grass + 0.39 * np.array([112, 144, 74])
    # Apenas o interior da segunda faixa de terra tem cor contínua no atlas.
    patch = (0.37, 0.065, 0.63, 0.83)
    dirt = 0.58 * tile("Dirt.png", 2.25, patch) + 0.42 * tile("Dirt.png", 5.3, patch)
    dirt = 0.40 * dirt + 0.60 * np.array([174, 146, 104])
    sway = 0.053*np.sin(x*0.42 + z*0.27) + 0.044*np.cos(z*0.62)
    ground = meadow * (1 + sway[..., None])
    lowlands = 0.5 + 0.5*np.sin(x*0.77 + np.cos(z*0.49)) * np.cos(z*0.73)
    ground = blend(ground, ground*np.array([0.86, 0.94, 0.92]), lowlands*0.42)
    outer = np.maximum.reduce([7-x,x-44,5-z,z-38])
    ground = blend(ground, ground*np.array([0.78,0.86,0.76]), smooth(-2,1,outer))
    vertical = np.hypot(x-(24.5+np.sin((z-16)*0.31)*1.4),z-np.clip(z,16,38))
    crossing = np.hypot(x-np.clip(x,10,40),z-(19+np.maximum(x-34,0)*0.4))
    lane = np.minimum(vertical,crossing)
    jitter = 0.11*np.sin(x*5.2+z*3.3) + 0.06*np.cos(z*11-x*7)
    verge = 1-smooth(0.93,1.48,lane+jitter)
    ground = blend(ground, ground*np.array([1.08,1.02,0.82]), verge*0.60)
    # Marcas suaves de roda e terra compactada perdem definição no cruzamento.
    wheel = np.exp(-((lane-0.38+0.06*np.sin(z*1.8+x)) / 0.15)**2)
    wheel *= smooth(0.15, 0.75, abs(vertical-crossing))
    track = dirt * (0.92 + wheel[..., None]*0.14)
    road = 1-smooth(0.57,1.28,lane+jitter)
    ground = blend(ground, track, road)
    qx, qz = (x-36.5)/np.sqrt(33.0), (z-30.5)/np.sqrt(15.0)
    shore = np.hypot(qx,qz)-(1.0+0.055*np.sin(np.arctan2(qz,qx)*5))
    sand = 0.60*dirt + 0.40*np.array([197,181,135])
    sand *= 1.0 - (1.0-smooth(-0.025,0.11,shore))[..., None] * 0.20
    ground = blend(ground, sand, 1-smooth(0.045,0.25,shore+jitter*0.20))

    image = Image.fromarray(np.uint8(np.clip(ground,0,255)))
    detail = ImageDraw.Draw(image, "RGBA")
    rng = np.random.default_rng(5729)
    # Cascalho pequeno aparece nos caminhos e no banco de areia junto à água.
    for py, px in rng.integers(3, size-3, (9400, 2)):
        if not (road[py,px] > 0.58 or 0.036 < shore[py,px] < 0.16):
            continue
        width = float(rng.uniform(0.4, 1.8))
        height = float(rng.uniform(0.4, 1.2))
        brightness = int(rng.integers(99, 176))
        detail.ellipse((px-width, py-height, px+width, py+height),
                       fill=(brightness+20, brightness+8, brightness-10, 109))
    image.save(output/"ground.jpg", quality=91, optimize=True)


if __name__ == "__main__":
    main()
