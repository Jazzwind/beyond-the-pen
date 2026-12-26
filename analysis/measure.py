"""用本次实验的固定机位和颜色阈值逐帧测量白色笔杆，另存 CSV。"""

import argparse
import csv
from pathlib import Path

import cv2
import numpy as np


def measure(image):
    if image.shape[:2] != (1280, 720):
        raise ValueError("本实验的固定标定要求 720 × 1280 竖屏画面")
    top = 375
    mask = cv2.inRange(image[top:], (166, 169, 168), (255, 255, 255))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None

    # 用最大亮区的每一行估计笔杆左右边界，忽略截断和宽度不符的行。
    filled = np.zeros_like(mask)
    cv2.drawContours(filled, [max(contours, key=cv2.contourArea)], -1, 255, -1)
    rows = np.flatnonzero(filled.max(axis=1))
    left = filled[rows].argmax(axis=1)
    right = 719 - filled[rows, ::-1].argmax(axis=1)
    widths = right - left
    valid = (widths > 40) & (widths < 125) & (right < 719) & (left > 0)
    if valid.sum() < 30:
        return None

    # 拟合 x = k*y + b，每轮按残差去掉离群行。
    y = rows[valid] + top
    x = (left[valid] + right[valid]) / 2
    for _ in range(3):
        if len(y) < 2:
            return None
        k, b = np.polyfit(y, x, 1)
        err = abs(x - k*y - b)
        keep = err < max(4, 2*np.median(err))
        x, y = x[keep], y[keep]

    # 返回亮区顶行的轴线横坐标、纵坐标、斜率及垂直于笔杆的估计宽度。
    h = rows.min() + top
    return k*h + b, h, k, np.median(widths[valid]) / np.hypot(k, 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path, help="公开侧拍样片")
    parser.add_argument("--csv", required=True, type=Path, help="输出路径，目标文件须不存在")
    args = parser.parse_args()
    cv2.setNumThreads(1)
    video = cv2.VideoCapture(str(args.video))
    total = missing = 0
    try:
        ok, image = video.read()
        if not ok:
            raise ValueError("无法读取样片首帧")
        with args.csv.open("x", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream)
            writer.writerow(["frame", "t", "x", "y", "k", "width"])
            while ok:
                t = video.get(cv2.CAP_PROP_POS_MSEC) / 1000
                values = measure(image)
                if values is None:
                    missing += 1
                    cells = [""] * 4
                else:
                    cells = [f"{v:.5f}" for v in values]
                writer.writerow([total, f"{t:.5f}", *cells])
                total += 1
                ok, image = video.read()
    except (OSError, ValueError, cv2.error) as exc:
        parser.error(str(exc))
    finally:
        video.release()
    print(f"解码 {total} 帧，其中 {missing} 帧未得到有效轴线，已保留空值。")


if __name__ == "__main__":
    main()
