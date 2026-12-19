# 星奏旅人 · 校园试弹

[开始校园试弹](https://sidiment.github.io/Musical-Life/campus/)

选「20 句试弹」约两分钟，自动换曲和升级。选「校园合奏」可以自己买谱、招募阿澈。金色音符落到线上时，点对应的琴键，电脑用 `D` 和 `F`。青色和白色不用按。

暂停或结束后可以查看逐句难度和命中情况。请在重试、切换模式或关闭页面前导出 CSV。试玩数据只保存在当前页面，不会自动上传。

## 五颗星 · 剧情版

[从阁楼开始](https://sidiment.github.io/Musical-Life/) · [快速选场试玩](https://sidiment.github.io/Musical-Life/?playtest)

金色音符落到金线时，轻点对应的琴键。漏拍时，乐队会继续演奏。想试试伙伴能帮你接多少音，可以在快速选场里选「校园」，买下《下课铃》，再招募阿澈。

手机可以直接点琴键。电脑上单键用空格，多键从左到右用 `D F G H J`。按 `P` 选场，按 `R` 重试。刷新页面会重新开始。

## 本地运行与发布

使用 Node.js 执行 `node --test` 测试。GitHub Pages 从 `main` 分支的 `/docs` 目录发布。

- 校园试弹执行 `node build-campus.mjs --trial --pages`，生成离线版和 `docs/campus/index.html`。
- 剧情版执行 `node build-stellar.mjs`，生成离线版和 `docs/index.html`。
