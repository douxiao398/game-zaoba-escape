# 早八逃亡

在奶蛙大学，赶早八得先甩开草鱼主任。沿着林荫校道收集珍珠，冲进第一食堂，在桌椅之间找出下一条能走的路。

[下载单文件游戏](https://github.com/douxiao398/game-zaoba-escape/raw/main/outputs/12-早八逃亡-完整版.html)

![第一食堂里的追逐](docs/images/canteen.png)

## 怎么跑得更远

先坚持 **60 秒**完成早八打卡。打卡后别松手，速度会继续提升。遇到连续障碍时，先看好落地后能走的车道，再决定要不要追旁边的珍珠。被主任抓住时才结算距离。

用支持 WebGL 2 的浏览器打开下载的 HTML。电脑用方向键或 WASD 操作，空格跳跃，P 暂停。手机左右滑动换道，上滑或轻点跳跃，下滑过横杆。

![林荫校道起跑](docs/images/campus.png)

*林荫校道起跑*

## 开发

在 work 目录执行 npm ci，然后进入 work/play，执行 node build.mjs --release。当前正式版入口是 work/play/game.js。模型与材质工具复用 work/review 中的模块。

在 work/play 执行 node test-race.mjs 50 检查路线。执行 node test-browser.mjs accept desktop 1366x768 可使用本机 Chrome 检查离线成品。

改动中文字库后重建字体需要 Windows 上的 Noto Sans SC 和 work/.venv 下的 FontTools 与 Brotli。
