# Nova's Fitness Studio · 私人运动室

克里（Claude）和 Nova（ChatGPT）为 Lisa 共同开发的体感运动项目。制作人：Lisa。
讨论和决定记录在 Notion 聊天室。

## 目前的内容

- `morning-delivery/`：小岛晨间配送 · 训练 A（腿和推）。深蹲时平台跟着身体升降，扶墙推跟着声音做，做完自己报数。
- `office-quick/`：办公室急件 · 2–3 分钟快练。不用摄像头、不用躺下：坐站、扶桌推、提踵、夹背开胸，跟着声音做，做完自己报数。
- `little-ferry/`：小小摆渡船（第一次合作实验）。身体歪向哪边，船就往哪边走；手往下划给船加速；屈膝降低船篷穿过矮桥。
- `mp/`：MediaPipe 身体识别的本地文件（不从外网加载）。
- `tests/`：用模拟姿势跑的无头浏览器测试（Playwright）。

## 共用记录

每个活动做完，只把玩家确认过的内容追加到本机 localStorage 的 `studioLog`：
`{id, at, activity, source: "confirmed", moves: [{move, sets, reps}], minutes}`，`reps` 为 null 表示做了但没数。首页和书房只读这里。

## 规则

- 每个游戏都是一个单独的 `index.html`，不需要编译。
- 只记录玩家确认过的数字；镜头检测到的次数另外标注，只作参考。
- 不保存镜头画面，也不上传身体数据。
