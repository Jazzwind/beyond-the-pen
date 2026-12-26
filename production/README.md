# 重绘第四版影片和多视角图

[成片](../交付/看笔杆猜字.mp4) 长 6 分 40 秒。想拆解一个镜头，可以先重绘第 123 秒，观察同一时刻在手机实拍、空间示意、俯视轨迹中如何呈现。脚本从公开样片解码手机画面，按实验数据重绘轨迹和动画。

## 先跑一个镜头

安装 Node.js 20 或更新版、npm，以及带有 libx264、AAC 和 libass 的 FFmpeg。确保命令行可运行 `ffmpeg`。原版使用微软雅黑、Segoe UI 和 Consolas。其他系统可使用 Noto Sans CJK SC、苹方或思源黑体，字幕字体由 libass 匹配。字体替换可能改变文字宽度。

在仓库根目录执行以下命令。

```shell
cd production
npm install --no-audit --no-fund
node film.cjs still 4 93 123 173 246 329
node film.cjs clip 123 123.3
node plate.cjs
```

- `still` 接受一个或多个成片秒数，输出没有旁白字幕的 JPEG，方便看图层。
- `clip` 使用起止秒数，按每秒 30 帧取整，输出含声音和内嵌字幕的片段。上例生成 `work/clip-3690-3699.mp4`，包含第 3690 至 3698 帧。
- `plate.cjs` 取侧拍第 46 帧和第 1432 帧，分别生成 3840 × 2160 的「Hi」和「力」多视角图。帧号从 0 开始。

## 导出完整影片

仍在 `production` 目录内运行。

```shell
node film.cjs film
node film.cjs replay
```

第一条命令绘制 12,000 帧，以 1920 × 1080 输出到 `work/film.mp4`。第二条命令输出独立的 `work/replay.mp4`，保留手机收音和末尾的叠图对照。完整导出或长度超过一秒的片段会先将侧拍帧缓存至 `work/frames/`。建议留出至少 1 GB 空间。重复运行会更新 `work/` 中的同名结果，仓库中的交付文件保持原样。

## 镜头如何对时

| 文件 | 用途 |
| --- | --- |
| [source.cjs](source.cjs) | 从 [侧拍样片](../assets/recording.mp4) 按解码顺序提取指定帧，检查本机中文字体 |
| [timing.json](timing.json) | 每项依次为动画原时间和第四版成片时间，单位为秒。`camera()` 将播放时间分段线性换算成动画时间 |
| [film.cjs](film.cjs) | 排列镜头、绘制版面、组合实拍与模型，并在制作回顾中使用 [历史画面](history/) 和 [第一版片头](../assets/v1-sample.jpg) |
| [plate.cjs](plate.cjs) | 在同一时间戳绘出实拍轴线、斜视、侧视和俯视 |
| [spatial.js](../assets/spatial.js) 和 [overlay.js](../assets/overlay.js) | 与网页共用模型和原稿叠图逻辑，读取 [实验数据](../assets/experiment.json) 与 [手写截图](../原始输入/IMG_1896.PNG) |
| [captions.ass](captions.ass) | 已校时的第四版字幕，仅在编码时烧入，不会自动加载到交付影片 |

空间示意的抬笔高度与观看角度用于解释运动。数据和手工分段的来历见[复算说明](../analysis/README.md)。

完整导出直接复用公开成片的混合音轨。截取片段时会重新编码该段声音。仓库没有独立音色、录音工程或配乐分轨。若调整时间线，需要同步调整字幕与声音。不同字体、转码版本和编码参数可能造成画面或文件字节差异。
