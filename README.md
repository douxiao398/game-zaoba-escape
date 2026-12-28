# 早八逃亡

在奶蛙大学穿过林荫校道和第一食堂，躲开草鱼主任。早八打卡是第一个里程碑，之后继续提速，挑战最远距离。

[下载单文件游戏](https://github.com/douxiao398/zaoba-escape/raw/main/outputs/12-早八逃亡-完整版.html)

用支持 WebGL 2 的浏览器打开下载的 HTML。电脑用方向键或 WASD 操作，空格跳跃，P 暂停。手机左右滑动换道，上滑或轻点跳跃，下滑过横杆。

## 开发

在 work 目录执行 npm ci，然后进入 work/play，执行 node build.mjs --release。当前正式版入口是 work/play/game.js。模型与材质工具复用 work/review 中的模块。

在 work/play 执行 node test-race.mjs 50 检查路线。执行 node test-browser.mjs accept desktop 1366x768 可使用本机 Chrome 检查离线成品。

改动中文字库后重建字体需要 Windows 上的 Noto Sans SC 和 work/.venv 下的 FontTools 与 Brotli。
