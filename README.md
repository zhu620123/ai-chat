# 星澜 Astra · 虚拟主持台

这是一份个人非商业使用的非官方 GPT 龙娘同人作品。星澜是我给这个舞台取的主持名。提供 Windows 悬浮主持人和网页版排练台，均无需注册或 API 密钥。它可以由你操控或按稿播报，没有接入聊天模型，也不会自动向直播平台推流。

**[下载 Windows 免安装包](https://github.com/zhu620123/ai-chat/releases/download/v3.1.0/Astra-Host-Windows.zip)** · [发行说明与校验文件](https://github.com/zhu620123/ai-chat/releases/tag/v3.1.0) · [使用指南](desktop/Guide.txt) · [桌面版构建](desktop/BUILD.md)

Windows 10/11 x64，约 1 GiB。安装包未签名。请完整解压并保留所有文件，双击 `Astra.exe`。GitHub 自动生成的 Source code 压缩包只包含源码和项目资源。

角色原案 [ZipZipPipe](https://www.pixiv.net/artworks/148186519)，模型 [Sonata1015](https://github.com/Sonata1015/aigirls-live2d-usmodels/tree/main/characters/astra)。[角色许可](public/astra/LICENSE.md)要求保留署名，仅限个人非商业使用。[AGPL-3.0](vendor/LICENSE) 适用于程序代码。

## 3.1 · 星澜自然主持

[试听晚会开场](https://github.com/zhu620123/ai-chat/releases/download/v3.1.0/Astra-Voice-Demo.wav)　·　[语音来源及许可](desktop/ZipVoice-NOTICE.txt)

Windows 版新增「星澜 · 自然主持（离线）」，用 [ZipVoice-Distill](https://github.com/k2-fsa/ZipVoice) 和 Vocos 在电脑上合成，参考星澜原先的虚构开场白。新版首次启动默认启用，旧版三个音色仍然可选。网页排练版仍使用小雅。

1. 先导出一份重要台本。解压新版到单独的文件夹，打开 Astra.exe。
2. 选中一段台词，点「试听」。语速从 1.00 × 开始。想换语气，读完后点「重合成」。相同的句子共用缓存。
3. 首次合成会比较慢。演示前点「提前合成全部」，检查已备好段数，逐段试听人名、数字及英文缩写。台词和语音均保存在本机。

预训练模型按 CC BY-NC 提供，限署名、非商业使用。示例使用本项目合成音色，未使用第三方示例说话人录音。

## 3.0 · 单击分段悬浮主持

Windows x64 版与原有网页舞台分开。解压发行包，启动 Astra.exe。导入 UTF-8 台本或整篇粘贴，每段用空行或单独一行 --- 隔开。建议先选音色、试听并点「提前合成全部」。悬浮时点击星澜或按 F8 播放下一段，读完停住。段中再点会中止本段并切换。F7 重播，F9 暂停或继续，F10 回到台本。右键可重置。放映自己的 PowerPoint，幻灯片翻页独立于语音。完整说明和源代码构建步骤见 desktop/Guide.txt、desktop/BUILD.md。

网页路径 /host.html 是分段排练版，可试用分段和单击播放。网页使用小雅音色，不能跨程序置顶。原版仍在 /，以下内容介绍原有网页舞台。

## 怎么用

1. 电脑离线包请先完整解压，保留内附的说明和源码。用支持 WebGL 2 的新版 Chrome 或 Edge 打开 Astra.html。这个文件较大，首次加载需要一点时间。若系统禁止打开本地网页，或麦克风和摄像头权限受限，请使用 HTTPS 预览。
2. 手机上用浏览器直接打开个人预览地址，登录对应的 ChatGPT 账号。建议使用新版 Safari 或 Chrome。竖屏适合近景，横屏能看到更多背景。若浏览器不支持网页全屏，可使用纯净模式。
3. 想先听一遍，点击中央的「朗读」。示例会在提问后停下，点击「继续」再往下读。点击「台本」可以粘贴文字或导入 UTF-8 编码的 TXT。页面没有自动保存，离开之前请点「保存」。
4. 默认使用「小雅 · 本机普通话」，首次在网页中使用要加载约 30 MB 的模型及运行文件。建议上台前先在同一设备试读，检查术语、人名、数字和多音字。小雅针对中文，英文按字母近似发音。它与「播放开场白」的专属声音不同。设备较慢时句间可能有等待。
5. 小雅朗读按真实音量驱动嘴型，暂停可从原位置继续。系统语音按语速模拟口型，继续时从当前句开头重读。系统语音可能联网，涉及私密资料请用本机普通话。改动台本、声音或语速会停止正在进行的朗读。
6. 「更多」中保留场景、麦克风、面捕、音频和开场白。声音强度和人脸跟踪在本机处理。麦克风只驱动嘴型，播放音频和台本时会关闭麦克风。拖动可移动角色，双指捏合或滚轮缩放。录屏可选绿幕，轻点角色或按 H 退出纯净模式。

## 用自己的 PPT

- 点「PPT」，在本机打开未加密的 .pptx。旧 .ppt 文件请先用 PowerPoint 另存。演示会在网页内播放，无法控制外部 PowerPoint 窗口。复杂图表、特殊字体和位置可能有差别，动画、嵌入视频和转场不保证还原，建议演示前核对关键页。不会把文件上传或写回原稿。
- 星澜优先使用每页的演讲者备注，缺少备注就提取页面文字。请留意原本写给自己看的备注也在朗读范围内。图片上的文字不会自动识别。打开「台本」检查并调整当前页，点击「开始朗读」。默认读完停留在本页，打开「读完自动翻页并继续」即可连续播放。手动翻页会停止当前朗读，便于现场插话。
- 在 PPT 模式下，点「台本 → 保存全部」下载逐页 TXT。两页间用单独一行三个半角横线 --- 分隔。重新打开 PPT 后导入这份 TXT 并确认，就能一次恢复所有页面。导入无分页符的 TXT 只替换当前页。
- 左右方向键、Page Up 和 Page Down 翻页，空格暂停或继续，Esc 返回或停止。按 H 隐藏控件。纯净模式下点幻灯片左侧三分之一往前翻，其余区域往后翻。轻点星澜恢复控件，正在等待观众时轻点星澜继续。可在设置里关闭字幕。

## 让主持更自然

点击「互动」可以随时触发提问、鼓励、致谢、看屏幕、听回答或俏皮反应。「表情」有九种选择，「动作」有六个基础动作。数字键 1–9 选表情，Shift 配合数字键 1–6 选动作。自动表情根据关键词和标点触发，可在台本面板关闭。

在台本或 PowerPoint 备注中把动作写在要说的话前面。示例中的提示不会读出。

【期待】【点头】各位好，欢迎来到今天的分享！
【看屏幕】请看屏幕上的这张图。
【思考】【歪头】如果换成你，你会先选哪一种？【等回答】
【星星眼】【鼓掌】谢谢你们的分享！【停顿】
【认真】接下来，我们来看看结果。

「停顿」会留白约一秒。「等回答」会保留字幕并等待你点继续，不会监听或自动判断观众的回答。鼓掌提示触发欢呼和闪星特效。动作可以直接从台本按钮插入。

## 源码与构建

source.zip 是对应的程序源码。开发使用 Node.js 22 以上版本、npm、zip 和 Python 3。在源码目录运行 npm ci，再运行 npm test 和 npm run build。npm start 在端口 3000 启动静态服务。npm run portable 会另行生成 portable/Astra.html 与随附文件。部署自己的实例时请只服务 dist 目录，并保留设置里的许可与源码入口。移动设备访问麦克风与摄像头需要 HTTPS 或本机 localhost。

## 授权、来源及改动

- 原案为 ZipZipPipe 的《AI 娘化》p3，https://www.pixiv.net/artworks/148186519 。模型是 Sonata1015 制作的银白龙姬 Astra 2.0.0，https://github.com/Sonata1015/aigirls-live2d-usmodels/tree/13845c2d0b8988f794b0979861f77ff05f44cff9/characters/astra 。保留了原贴图、绑定和声明。使用自定义表情、动作、声音与舞台。模型和角色只限署名、个人非商业使用，商用须预先取得权利人书面许可。详见 astra/LICENSE.md。与 OpenAI 和 Live2D 官方均无关联。
- 主持台代码按 GNU AGPL-3.0-only 提供，见 AGPL.txt 或源码 vendor/LICENSE。它不改变美术、模型、音频和其他第三方资源的独立授权。渲染、解析及物理引擎取自 Misakago 与 LangCore Live2D Studio 贡献者，https://github.com/Misakago/langcore-live2d-studio/tree/eb433788158fd100ab014bb8f872af3085455424 。本版截取运行所需模块，精简自定义挂件检查，复用相同纹理，调整 WebGL 缓冲与抗锯齿选项降低显存开销。引擎改动已纳入本版源码，初版 1.0.0。模型使用 LangCore 分层格式，不包含 Cubism 工程。
- 图标取自 Lucide 与 Feather，许可见 Lucide.txt。面捕使用 Google MediaPipe Tasks Vision 与 Face Landmarker float16 v1。详见 vision/LICENSE 和 https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker 。模型来源 https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task 。
- 两幅背景为本次生成的原创插画，开场白使用 Sound 合成的虚构中文主持人音色。未捆绑个人声音凭据。
- 2.0.0 加入逐页主持、台词提示、互动和本机朗读。PPT 解析使用 @aiden0z/pptx-renderer 及 JSZip，第三方声明见 NOTICE.txt 。本机朗读使用 ONNX Runtime Web、pinyin-pro 与 Piper 小雅模型，来源 https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-zh_CN-xiao_ya-medium-int8.tar.bz2 。小雅为非商业用途，原始说明及运行时许可见 voice/LICENSE.txt 和 voice/ORT-LICENSE.txt。本程序使用 pinyin-pro 构造拼音序列，读音可能与原生 Piper 有差别。
