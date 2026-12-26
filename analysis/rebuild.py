"""用归档的笔杆测量值与手工分段复算轨迹。只在校验环节读取网页保存的曲线。"""

import argparse
import json
import math
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "assets" / "experiment.json"

# 首次实验的手工设定。各组为参考纵坐标和若干闭区间，帧号从 0 起。
SEGMENTS = [
    (1700, [(16, 28), (30, 36), (39, 41), (45, 46)]),
    (1620, [(62, 66), (69, 74), (77, 87), (91, 93), (97, 98), (101, 108)]),
    (1550, [(123, 129), (132, 134), (137, 145)]),
    (1500, [(159, 165), (166, 171)]),
    (1460, [(182, 185), (189, 195), (204, 217), (218, 224), (230, 233), (236, 240)]),
    (1620, [(334, 338), (340, 344), (346, 351), (353, 359), (362, 365), (366, 375), (376, 381)]),
    (1560, [(392, 405), (406, 409), (412, 416), (418, 422), (424, 432), (436, 444)]),
    (1540, [(467, 472)]),
    (1510, [(496, 499), (514, 518), (522, 527)]),
    (1490, [(611, 616), (619, 622), (623, 628), (629, 641), (642, 649), (653, 656), (659, 667)]),
    (1440, [(726, 731), (733, 737), (738, 746), (750, 758), (769, 781), (787, 794), (797, 800), (802, 811), (813, 818), (822, 824)]),
    (1650, [(1056, 1061), (1064, 1069), (1071, 1076), (1077, 1082), (1084, 1087), (1089, 1096), (1100, 1104), (1106, 1108), (1111, 1114)]),
    (1580, [(1120, 1125), (1126, 1131), (1134, 1139), (1140, 1147), (1154, 1164), (1166, 1170), (1172, 1175), (1178, 1182)]),
    (1510, [(1197, 1206), (1207, 1218), (1219, 1234), (1236, 1246), (1248, 1256), (1257, 1261)]),
    (1550, [(1285, 1295), (1297, 1305), (1309, 1312), (1314, 1317), (1320, 1329), (1331, 1333)]),
    (1490, [(1339, 1350), (1353, 1356), (1357, 1365), (1368, 1370), (1373, 1376), (1380, 1386), (1388, 1401), (1402, 1406)]),
    (1430, [(1415, 1424), (1427, 1432)]),
]

# 三行的相对占宽、各组的高度上限、后两行的宽度上限。
LAYOUT = [[2.2, 3, 1.8, 1.65, 3.35],
          [2, 2, 1.56, 1.92, 2.32, 2.2],
          [1.82, 1.82, 3.42, 1.58, 1.83, 1.53]]
HEIGHTS = [127, 118, 113, 84, 113, 132, 135, 29, 122, 132, 136, 137, 137, 120, 135, 132, 132]
WIDTHS = [153, 143, 122, 121, 176, 160, 145, 149, 290, 117, 150, 117]


def project(frames, group, ref_y):
    """在画面外的参考高度估计轴线位置，再做经验性的倾角和方向校正。"""
    gain, scale, ks, slope = 0.19, 0.50, 265, 0.20
    if group < 5:
        gain, scale = 0.24, 0.63
    elif group == 5:
        gain = -0.1
    elif group == 8:
        gain, scale, ks = 0.12, 0.38, 257
    elif group in (11, 12):
        gain, scale, ks = 0.12, 0.42, 252
    elif group == 13:
        gain, scale, ks, slope = 0.12, 0.67, 236, 0.27
    elif group >= 14:
        gain, scale, ks = 0.17, 0.39, [282, 280, 344][group - 14]

    points = []
    for _, x, y, k, _ in frames:
        z = x + k * (ref_y - y)
        u = z * slope - y - ks * (k + 0.5)
        v = (z - gain * u) * scale
        points.append((u, v))

    # 先滤整条序列，最后再取段。边缘处重复端点。
    weights = [math.exp(-0.5 * (i / 0.42) ** 2) for i in range(-2, 3)]
    norm = sum(weights)
    weights = [w / norm for w in weights]
    padded = [points[0]] * 2 + points + [points[-1]] * 2
    return [tuple(sum(w * padded[i+j][axis] for j, w in enumerate(weights))
                  for axis in (0, 1)) for i in range(len(points))]


def interpolate(points):
    """Catmull–Rom 插值，每个帧间隔分为八步，端点只计一次。"""
    extended = [points[0], *points, points[-1]]
    result = [points[0]]
    for i in range(len(points) - 1):
        axes = list(zip(*extended[i:i+4]))
        for step in range(1, 9):
            w = step / 8
            result.append([
                (2*b + w*(c-a + w*(2*a - 5*b + 4*c-d + w*(-a + 3*b - 3*c + d)))) / 2
                for a, b, c, d in axes
            ])
    return [[round(value * 100) / 100 for value in pt] for pt in result]


def rebuild(frames):
    """只用逐帧观测和固化的参数生成路径，不读取字形、原稿或网页曲线。"""
    i = 0
    for row, units in enumerate(LAYOUT):
        unit = (1420 - 108) / sum(units)
        left = 54
        for amount in units:
            ref_y, spans = SEGMENTS[i]
            projection = project(frames, i, ref_y)
            strokes = [projection[a:b+1] for a, b in spans]
            xs, ys = zip(*(pt for stroke in strokes for pt in stroke))
            cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
            dx, dy = max(xs) - min(xs), max(ys) - min(ys)
            tx, ty = left + unit * amount / 2, 291 + row * 288
            left += unit * amount
            w, h = unit * amount - 50, HEIGHTS[i]
            if i >= 5 and i != 13:
                w = min(w, WIDTHS[i - 5])
                sx, sy = w / dx, min(h / dy, 1.8 * w / dx)
                if i == 7:
                    sy = sx
            else:
                sx = sy = min(h / dy, w / dx)
                if i == 13:
                    sy = h / dy
            for index, (stroke, (a, b)) in enumerate(zip(strokes, spans)):
                fitted = [((x - cx)*sx + tx, (y - cy)*sy + ty) for x, y in stroke]
                yield dict(group=i, row=row, a=a, b=b, st=frames[a][0], en=frames[b][0],
                           c=index / max(1, len(strokes) - 1), p=interpolate(fitted))
            i += 1


def verify(data, paths):
    """独立对照网页中的分组、时间、帧号、相对笔序和全部坐标。"""
    times = [r[0] for r in data["frames"]]
    if len(data["groups"]) != len(SEGMENTS):
        raise ValueError("分组数不符")
    for i, (_, spans) in enumerate(SEGMENTS):
        if data["groups"][i][1:] != [times[spans[0][0]], times[spans[-1][1]]]:
            raise ValueError(f"第 {i+1} 组时间不符")
    if len(paths) != len(data["paths"]):
        raise ValueError("曲线段数不符")
    for index, (actual, saved) in enumerate(zip(paths, data["paths"]), start=1):
        expected = dict(actual, n=data["groups"][actual["group"]][0])
        for key, value in expected.items():
            if saved[key] != value:
                raise ValueError(f"第 {index} 段的 {key} 与归档不符")

    taps = data["taps"]
    if len(taps) != 88 or not all(0 <= t <= data["duration"] for t in taps):
        raise ValueError("强候选声响数量或时间范围异常")
    nearest = [min(range(len(times)), key=lambda i: abs(times[i] - t)) for t in taps]
    close = sum(any(abs(p["a"] - i) <= 2 for i in nearest) for p in paths)
    if close != 85:
        raise ValueError("段首与强候选声响之间的时间关系发生变化")
    samples = sum(p["b"] - p["a"] + 1 for p in paths)
    count = sum(len(p["p"]) for p in paths)
    print(f"{len(times)} 帧，{len(SEGMENTS)} 组，{len(paths)} 段，{samples} 个段内帧样本。")
    print(f"复算的 {count} 个曲线点均与归档相符。")
    print(f"{close} 个段首在某个强候选声响前后两帧内。此结果不代表文字识别率。")


def write_svg(output, paths):
    with output.open("x", encoding="utf-8") as svg:
        print('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1420 1020">', file=svg)
        print('<title>根据侧拍估算的笔迹 · 未叠加原稿</title>', file=svg)
        print('<rect width="1420" height="1020" fill="#0b0e15"/>', file=svg)
        print('<g fill="none" stroke-width="5.5" stroke-linecap="round" '
              'stroke-linejoin="round">', file=svg)
        for p in paths:
            color = ("#b7dbff", "#b6caff", "#c3c1ff")[p["row"]]
            coords = " ".join(f"{x:.2f},{y:.2f}" for x, y in p["p"])
            print(f'<polyline stroke="{color}" points="{coords}">'
                  f'<title>{p["st"]:.3f}–{p["en"]:.3f} s</title></polyline>', file=svg)
        print("</g></svg>", file=svg)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=DATA, help="实验 JSON 路径")
    parser.add_argument("--svg", type=Path, help="另存为 SVG，目标文件须不存在")
    args = parser.parse_args()
    try:
        data = json.loads(args.data.read_text(encoding="utf-8"))
        frames = data["frames"]
        if len(frames) != 1506 or not all(len(r) == 5 and all(map(math.isfinite, r)) for r in frames):
            raise ValueError("需要 1506 行有效的 [t,x,y,k,width] 数据")
        if any(a[0] >= b[0] for a, b in zip(frames, frames[1:])):
            raise ValueError("时间戳未严格递增")
        paths = list(rebuild(frames))
        verify(data, paths)
        if args.svg:
            write_svg(args.svg, paths)
    except (OSError, ValueError, KeyError, TypeError, IndexError, ZeroDivisionError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
