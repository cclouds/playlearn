# 贡献指南

感谢你关注并参与 **PlayLearn 玩学园**！无论是补充题目、修正错别字、改进交互体验，还是接入新的亲子学习小游戏，都非常欢迎。

## 开发原则

1. **零第三方运行依赖**：`public/` 下保持纯原生 HTML / CSS / JavaScript，无需打包构建即可直接用静态服务器或 GitHub Pages 运行。
2. **隐私友好**：不引入第三方统计埋点、广告脚本或外部 CDN 资源；所有数据留在用户浏览器本地。
3. **测试先行**：核心规则、题库与存档逻辑需要配套 Node.js 原生测试（`node:test`）。

## 本地运行与测试

环境要求：Node.js 22+（测试），Python 3（或任意静态服务器）。

```bash
# 启动本地预览（默认 http://127.0.0.1:8787/）
npm start

# 运行全部单元测试
npm test
```

## 如何贡献题目

内置题库位于 `public/shared/questions.js`（内容按 CC BY-SA 4.0 许可发布）：

- 学科键名：`chinese`（语文）、`math`（数学）、`english`（英语）、`science`（科学）。
- 每道题必须包含：`id`（全局唯一）、`subject`、`tag`、`prompt`、`options`（至少 2 个不重复选项）、`answer`（正确答案下标）、`explain`（清晰解析），并在对应数组补齐难度 `level` 与分步提示 `hints`。
- **原创与版权要求**：请使用通用知识点表述或经典公版古诗词，不要直接照搬受版权保护的教辅原题或特定教材版本背书。
- 修改题库后务必运行 `npm test`，确保 `tests/questions.test.cjs` 通过（若新增固定题，请同步更新题目总数断言）。

## 提交 Pull Request

1. Fork 本仓库并从 `main` 创建特性分支。
2. 完成修改并确保 `npm test` 全部通过。
3. 在浏览器中手动验证受影响的页面（桌面端与手机窄屏宽度）。
4. 提交 PR 时简述改动目的与验证方式。

提交的代码贡献默认按 [MIT License](LICENSE) 授权，题库与文档贡献默认按 [CC BY-SA 4.0](LICENSE-CONTENT) 授权。
