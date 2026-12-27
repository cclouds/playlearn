# PlayLearn 玩学园

[![CI](https://github.com/cclouds/playlearn/actions/workflows/ci.yml/badge.svg)](https://github.com/cclouds/playlearn/actions/workflows/ci.yml)
[![Pages](https://github.com/cclouds/playlearn/actions/workflows/pages.yml/badge.svg)](https://cclouds.github.io/playlearn/)
[![Release](https://img.shields.io/github/v/release/cclouds/playlearn?color=6651ce)](https://github.com/cclouds/playlearn/releases)
[![Code License: MIT](https://img.shields.io/badge/Code-MIT-blue.svg)](LICENSE)
[![Content License: CC BY-SA 4.0](https://img.shields.io/badge/Content-CC%20BY--SA%204.0-lightgrey.svg)](LICENSE-CONTENT)

面向小学 1–6 年级家庭的开源亲子学习游戏厅。纯静态 HTML/CSS/JS，浏览器直接运行，无第三方运行依赖，无需账号与后端服务器。

- **在线试玩（GitHub Pages）**：<https://cclouds.github.io/playlearn/>
- **更新日志**：[CHANGELOG.md](CHANGELOG.md) · **仓库地址**：<https://github.com/cclouds/playlearn>

## 界面预览

![PlayLearn 大厅 · 小学 1–6 年级一键切换与四款亲子学习游戏](docs/screenshots/hall.png)

| 方块学园（双人同屏策略守城） | 精灵岛冒险（掷骰收集养成） |
| :---: | :---: |
| ![方块学园](docs/screenshots/block-academy.png) | ![精灵岛冒险](docs/screenshots/island-adventure.png) |

| 精灵自走棋（四科羁绊与装备合成） | 知识流星雨（3 分钟连击快刷） |
| :---: | :---: |
| ![精灵自走棋](docs/screenshots/spirit-autochess.png) | ![知识流星雨](docs/screenshots/meteor-quiz.png) |

## 内置游戏

- **方块学园**：双人同屏策略守城。白天在家园种田、给村民分配工作、出门探索或合成装备，晚上联手守城。小队长用 WASD，家长用方向键；触屏可切换人物后点地图。共五章 25 夜。
- **精灵岛冒险**：单人闯关或亲子轮流掷骰，环游小岛挑战语文、数学、英语、科学四科学堂，收服并进化 16 只精灵。可在「错题与家长」中复习错题或添加家长自定义题目。
- **精灵自走棋**：短局策略构筑战棋。招募语/数/英/科 12 只原创精灵凑元素与职能羁绊、三合一自动进化（1★→3★）、二合一装备合成、关卡天气与双人合体技，连闯 10 关。
- **知识流星雨**：3 分钟快节奏连击街机。流星落地前答题发射激光击碎它，连对叠加 4x 倍率与彩虹清屏脉冲，支持学科专场、口算数字键盘与英语听音选词，手机单手即可畅玩。
- **单词大战**：专为英语高频词打造的**独立双轨对射 + 武器进化**游戏。内置小学 1–6 年级及中考核心 **3,100+ 核心词汇**，蓝橙双方各自独立刷词开火互不打断，连对升级脉冲手枪→疾风步枪→磁轨狙击→星辰火箭炮，支持单人 5 关 AI 与 iPad 双人同屏对射，答错自动同步错词本。

## 本地试玩

需要 Python 3（或任意静态文件服务器）：

```bash
npm start
```

然后访问 <http://127.0.0.1:8787/>（也可直接运行 `python3 -m http.server 8787 --bind 127.0.0.1 --directory public`）。

## 家长中心、存档与题库备份

- 左上角「大厅」可随时在四款游戏之间切换，右上角 **「🧢 小队长 ▾」** 支持创建与切换最多 4 个**独立小玩家档案**（各自独立保存年级题库包、打卡日历、成就勋章与错题本），并可在家长中心开启**可选算术家长锁**防孩子误操作。
- 点击大厅右上角 **「家长中心」**：
  - **学情概览**：查看今日学习目标进度、四科累计正确率与薄弱知识点标签，可自定义每日答题目标。
  - **打卡与勋章**：展示近 7 天连续学习打卡日历与 8 枚跨游戏成就勋章墙（完成每日目标自动打卡解锁）。
  - **题库包**：大厅首页支持一键切换 **小学 1–6 年级** 全科题库包，也可在家长中心叠加勾选专题包（古诗成语特训 / 数学思维应用题）或家长自建的**命名自定义题库包**，支持单包 JSON 导出分享给班级群家长。
  - **共享错题本**：集中查看四款游戏汇总的错题、手动标记「已掌握」、**一键错题突击**（直达《知识流星雨》错题专场集中清零），并支持一键 **打印错题本**（生成干净的纸质练习单与参考答案）。
  - **共享题库与 AI 自动出题引擎**：支持单题添加、**🤖 AI 自动出题引擎**（纯前端直连 DeepSeek / 通义千问 / 智谱 GLM / Kimi / OpenAI / 本地 Ollama 等 OpenAI 兼容接口，支持一键生成题库包、错题举一反三出变式题、以及四款游戏内**后台静默自动补题**；API Key 仅存本机浏览器且绝不随备份导出），也保留免 Key 的复制指令与文本行/JSON 批量导入。
- **iPad / iPhone 沉浸式离线安装（PWA）**：内置高清 `apple-touch-icon`（180×180）、安全区适配、防误触缩放与 iOS Safari「添加到主屏幕」3 步引导弹窗，支持 Chrome / Edge / Safari 一键安装到桌面全屏离线续玩。
- **零依赖合成音效**：大厅与两款游戏顶部均提供 `🔊 音效 / 🔇 静音` 开关（跨页面自动同步），采用 Web Audio 原生合成，不打包任何外部音频文件。
- 所有进度、错题和自定义题仅保存在当前浏览器的 `localStorage` 中（请仅使用昵称，勿填写真实儿童身份信息）。
- 点击大厅右上角 **「存档与题库」**：
  - **导出 JSON 备份**：一键下载包含两款游戏进度、统一学习档案和家长自定义题的 `.json` 文件，方便换设备迁移或定期备份。
  - **导入备份文件**：支持「恢复全部存档与题库（覆盖当前进度）」和「仅合并家长自定义题（保留当前进度，自动按题号/题干去重）」。

## 开发与验证

Node.js 22+ 下运行单元测试：

```bash
npm test
```

四款游戏共享 `public/shared/questions.js` 及 `public/shared/packs/*.js` 内置题库包（共 8 个包：小学 1–6 年级全科包 + 2 个专题强化包，总计 444 道固定题 + 24 首古诗字块拼图 + 36 组英语听音选词 + 28 组英语听音拼词 + 全年级自适应动态数学题），学习档案与备份逻辑分别位于 `public/shared/profile.js`、`public/shared/backup.js`。

手动验收建议在独立浏览器配置下进行，避免覆盖日常存档：

1. 大厅打开「玩法说明」与「存档与题库」，确认摘要显示正常；进入精灵岛掷骰完成一回合，刷新确认进度保留，添加一道家长自定义题。
2. 切换到方块学园，进入家园与探险并返回，建塔入夜后刷新确认状态保留。
3. 回到大厅点击「存档与题库」导出 `.json` 备份；清掉或换无痕窗口后导入备份，验证进度与自定义题均能恢复，并验证「仅合并家长自定义题」不会覆盖已有进度。

## 参与贡献

欢迎提交新题库、纠错、体验优化或新学习小游戏，请阅读 [贡献指南 (CONTRIBUTING.md)](CONTRIBUTING.md)。

## 隐私与开源许可

- 数据边界与来源自查见 [REVIEW.md](REVIEW.md)。
- **代码、样式、SVG 图形、测试与脚本**：采用 [MIT License](LICENSE)。
- **内置题库内容与文档文本**：采用 [CC BY-SA 4.0](LICENSE-CONTENT)。
