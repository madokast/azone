# AGENTS.md

## 开发日志
- 修改代码（如 `src/`、配置、构建脚本等）后，必须在 `docs/development-log.md` 末尾追加对应日期的变更说明。
- 已有内容只增不删；格式沿用 `# YYYY-MM-DD` 日期标题和 `- ` 条目。
- 提交时 `.githooks/pre-commit` 会检查：存在代码改动但日志未新增内容时拒绝提交。