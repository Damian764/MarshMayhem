# Synthesizes every sound effect from scratch (no samples used).
import math, random, struct, wave, pathlib
R = 22050
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'com.damian.marshmayhem.sdPlugin' / 'sounds'
out.mkdir(exist_ok=True)
random.seed(7)

def buf(sec): return [0.0] * int(R * sec)
def mix(dst, src, at=0.0, gain=1.0):
    o = int(at * R)
    if o + len(src) > len(dst): dst.extend([0.0] * (o + len(src) - len(dst)))
    for i, v in enumerate(src): dst[o + i] += v * gain
    return dst

def tone(f0, sec, f1=None, shape='sine', decay=4.0):
    f1 = f1 or f0; n = int(R * sec); ph = 0.0; s = []
    for i in range(n):
        t = i / n; ph += (f0 + (f1 - f0) * t) / R
        x = ph % 1
        v = math.sin(2 * math.pi * x) if shape == 'sine' else (2 * x - 1) if shape == 'saw' else (1 if x < 0.5 else -1)
        s.append(v * math.exp(-decay * t) * min(1, i / (R * 0.004)) * min(1, (n - i) / (R * 0.006)))
    return s

def noise(sec, decay=6.0, smooth=0.0, attack=0.001):
    n = int(R * sec); y = 0.0; s = []
    for i in range(n):
        y = y * smooth + random.uniform(-1, 1) * (1 - smooth)
        s.append(y * math.exp(-decay * i / n) * min(1, i / (R * attack)) * min(1, (n - i) / (R * 0.006)))
    return s

def save(name, s, level):
    peak = max(abs(v) for v in s) or 1
    with wave.open(str(out / f'{name}.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
        w.writeframes(b''.join(struct.pack('<h', int(v / peak * level * 32767)) for v in s))

def quack(base):
    raw = tone(base, 0.17, base * 0.68, 'saw', 2.5)
    # two resonators give the saw a nasal "duck" colour
    res = [0.0] * len(raw)
    for freq, g in ((950, 1.0), (2100, 0.6)):
        r = 0.94; c = 2 * r * math.cos(2 * math.pi * freq / R); y1 = y2 = 0.0
        for i, x in enumerate(raw):
            y = x + c * y1 - r * r * y2; res[i] += y * g * 0.1; y2, y1 = y1, y
    return res

save('click', tone(900, 0.05, 600, 'square', 5), 0.25)

# six soft thuds, timed to the six columns landing
drop = mix(buf(0.1), noise(0.25, 3, 0.9, 0.08), 0, 0.5)
for c in range(6):
    mix(drop, tone(190 - c * 8, 0.07, 70, decay=5), 0.27 + c * 0.055, 0.9)
save('drop', drop, 0.6)

save('aim', mix(tone(1500, 0.04, shape='square'), tone(2100, 0.05, shape='square'), 0.12), 0.2)

shot = mix(noise(0.35, 9, 0.35), tone(150, 0.25, 40, decay=6), 0, 0.9)
mix(shot, quack(430), 0.13, 0.55); mix(shot, quack(370), 0.31, 0.4)
save('shot', shot, 0.75)

fall = buf(0.05)
for i in range(3): mix(fall, tone(170 + i * 25, 0.07, 80, decay=5), 0.2 + i * 0.05)
save('fall', fall, 0.5)

save('fuse', noise(0.75, -1.2, 0.15, 0.05), 0.2)
save('boom', mix(noise(0.9, 5, 0.93), tone(95, 0.8, 28, decay=3), 0, 0.8), 0.85)

horn = buf(0.1)
for at, f, d in ((0, 262, 0.18), (0.2, 330, 0.18), (0.4, 392, 0.18), (0.6, 523, 0.6)):
    for k, g in ((1, 1), (1.005, 0.7), (2, 0.25)):
        mix(horn, tone(f * k, d, shape='saw', decay=1.2), at, g)
save('bonus', horn, 0.5)

big = buf(0.1)
for i, f in enumerate((523, 659, 784, 1047, 784, 1047, 1319, 1568)):
    mix(big, tone(f, 0.16, shape='square', decay=3), i * 0.11, 0.6)
    mix(big, tone(f / 2, 0.16, decay=2), i * 0.11)
for f in (1047, 1319, 1568): mix(big, tone(f, 0.8, decay=3), 0.9, 0.6)
for i in range(4): mix(big, quack(400 + i * 40), 0.15 + i * 0.4, 0.5)
save('bigwin', big, 0.55)

heart = buf(0.1)
for i in range(4):
    at = i * 0.65 + 0.2
    mix(heart, tone(85 + i * 8, 0.12, 45, decay=4), at); mix(heart, tone(70 + i * 8, 0.12, 40, decay=4), at + 0.16, 0.7)
mix(heart, tone(200, 2.7, 900, decay=-1.0), 0, 0.12)
save('heart', heart, 0.8)

flock = buf(0.1)
for i in range(14): mix(flock, noise(0.07, 2, 0.8, 0.02), i * 0.085, 0.9)
for i, f in enumerate((390, 460, 420, 500, 440)): mix(flock, quack(f), 0.1 + i * 0.21, 0.35)
save('flock', flock, 0.6)

again = buf(0.1)
for i, f in enumerate((660, 880, 1100, 1320)):
    mix(again, tone(f, 0.12, shape='square', decay=3), i * 0.08, 0.5); mix(again, tone(f * 2, 0.2, decay=4), i * 0.08, 0.4)
save('retrigger', again, 0.45)
