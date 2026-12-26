# 笔尖之外 · Beyond the Pen

**只拍到笔杆，能猜出 iPad 上写了什么吗？**

[打开互动实验](https://jazzwind.github.io/beyond-the-pen/)　·　[阅读实验档案](实验档案.md)　·　[自己试一次](交付/复现实验提示词.md)

[在 B 站观看](https://www.bilibili.com/video/BV15MSjz1E45/) · [在小红书观看](https://xhslink.com/o/7UWeSEvaAQv) · [直接播放 MP4（06:40）](https://jazzwind.github.io/beyond-the-pen/交付/看笔杆猜字.mp4)

[![笔尖之外，点击打开互动实验](assets/cover.jpg)](https://jazzwind.github.io/beyond-the-pen/)

一位书写者用手机从侧面拍下自己写字的过程。最开始，Codex 收到的只有约 50 秒的录像和一句提问。只有等第一次猜测留下记录，书写者才发来 Goodnotes 原稿。

## 先别看答案

1. 在[侧拍特写](https://jazzwind.github.io/beyond-the-pen/#lens)里选 A、B、C 三帧，看看笔杆上端往哪里移动。笔尖也沿同一个方向走吗？
2. 在[同步回放](https://jazzwind.github.io/beyond-the-pen/#playback)里拖到 35 秒，调成四分之一速。从侧拍切到俯视，试着认出两个相似的字。
3. 写下自己的猜测，再去[揭晓原稿](https://jazzwind.github.io/beyond-the-pen/#verify)。把推测轨迹叠上去，试着找到一处文字读对了、笔画却没有对齐的地方。

<details>
<summary>展开查看本次结果</summary>

原稿写的是 “Hi this is a test”、“这是一个测试” 和 “看看 Codex 的能力”。首次判断猜中了三行文字，也多加了原稿里没有的标点。

画面之外的笔尖位置由笔杆运动估算。实验还借助了碰屏声、人工分段和上下文。三维视图展示一种可能的运动，不能代替 iPad 的真实触控坐标。只测过一次，不能据此推断通用识别率。

</details>

## 在自己电脑上重放

[下载完整项目 ZIP](https://github.com/Jazzwind/beyond-the-pen/archive/refs/heads/main.zip)，解压，双击 `index.html` 即可离线观看。网页不需要后端或 API 密钥。也可以使用 Git 和 Python 在本机运行。

```sh
git clone https://github.com/Jazzwind/beyond-the-pen.git
cd beyond-the-pen
python -m http.server 8000 --bind 127.0.0.1
```

浏览器打开 [127.0.0.1:8000](http://127.0.0.1:8000/)。想核对计算时，在仓库根目录另开终端，用 Python 3.10 或以上版本执行下面这条命令。

```sh
python analysis/rebuild.py --svg strokes.svg
```

它会从笔杆测量表重新算出 17 组、94 段轨迹，逐点核对 4,486 个显示坐标，并生成一张没有答案标签的图。复算不需要安装依赖。另有[从视频重测笔杆的步骤](analysis/README.md)，可以检查转码前后的差异。

## 项目导航

| 想做什么 | 从这里开始 |
| --- | --- |
| 看一次完整推算和原稿对照 | [原声回放 · 62 秒](https://jazzwind.github.io/beyond-the-pen/交付/深色同步回放.mp4) · [首次推算图](初次推算/笔画轨迹.png) |
| 按一个字查帧号和参数 | [实验档案](实验档案.md) · [逐帧数据](assets/experiment.json) · [分析代码](analysis/) |
| 看清落笔的瞬间 | [四视角图 · Hi](交付/多视角对照-Hi.png) · [四视角图 · 力](交付/多视角对照-力.png) |
| 修改网页和同步效果 | [页面](index.html) · [播放控制](assets/site.js) · [空间示意](assets/spatial.js) · [笔迹叠图](assets/overlay.js) |
| 重绘影片中的一个镜头 | [渲染步骤](production/README.md) · [镜头和时间线](production/film.cjs) · [四视角制图](production/plate.cjs) |
| 拍一段自己的录像 | [拍摄方法与四步提示词](交付/复现实验提示词.md) · [从第一版到第四版](https://jazzwind.github.io/beyond-the-pen/#making) |

## 材料来源

侧拍和手写截图由实验发起人提供。公开样片保留现场声，移除了拍摄位置标签。正片采用合成旁白和为项目生成的 OpenAI Sound 器乐配乐，中文字幕已经合入画面。相关素材用于展示这次实验。请只对自己拍摄或已获得许可的书写录像做类似分析。
