# Node.js Development Server

这是用于开发环境的Node.js后端服务，提供与Tauri后端相同的API接口。

## 架构

```
┌─────────────┐      HTTP API       ┌─────────────┐
│   Vite Dev  │ ◄─────────────────► │ Node Server │
│   (Frontend)│   localhost:8787    │  (Express)  │
└─────────────┘                     └─────────────┘
                                          │
                                    ┌─────────────┐
                                    │   SQLite    │
                                    │   (jobs.db) │
                                    └─────────────┘
```

## API端点

### Jobs
- `GET /api/jobs` - 列出所有任务
- `POST /api/jobs` - 创建任务
- `GET /api/jobs/:id` - 获取单个任务
- `PUT /api/jobs/:id` - 更新任务
- `DELETE /api/jobs/:id` - 删除任务
- `POST /api/jobs/:id/toggle` - 切换任务状态
- `POST /api/jobs/:id/run` - 运行任务
- `GET /api/jobs/:id/last-log` - 获取最新日志
- `GET /api/jobs/occurrences?startTimestamp=&endTimestamp=` - 获取任务执行时间点
- `POST /api/jobs/validate-command` - 验证命令
- `POST /api/jobs/validate-cron` - 验证Cron表达式
- `POST /api/jobs/next-runs` - 获取下次执行时间

### Settings
- `GET /api/settings` - 获取设置
- `PUT /api/settings` - 更新设置

### Skills
- `GET /api/skills` - 列出本地技能
- `GET /api/skills/claude-settings` - 获取Claude设置
- `GET /api/skills/mcp-config-path` - 获取MCP配置路径
- `DELETE /api/skills/mcp/:name` - 卸载MCP模板
- `PUT /api/skills/mcp/:name/env` - 更新MCP环境变量
- `POST /api/skills/open-skills-folder` - 打开技能文件夹
- `POST /api/skills/open-claude-folder` - 打开Claude文件夹

### Terminal
- `POST /api/terminal/open` - 打开终端

## 启动方式

### 1. 使用根目录的pnpm dev（推荐）
```bash
cd /Users/franklin/Documents/AI/codeplan/claude-cron-manager
pnpm dev
```
这会同时启动Node服务（:8787）和Vite（:5173）。

### 2. 单独启动服务端
```bash
cd /Users/franklin/Documents/AI/codeplan/claude-cron-manager/server
pnpm dev
```

### 3. 生产模式启动
```bash
cd /Users/franklin/Documents/AI/codeplan/claude-cron-manager/server
pnpm start
```

## 数据存储

- **数据库**: SQLite (`~/.claude-cron-manager/jobs.db`)
- **设置文件**: `~/.claude/settings.json`
- **技能目录**: `~/.claude/skills/`

## 与Tauri后端的区别

1. **通信方式**: Node使用HTTP API，Tauri使用`invoke`
2. **数据库**: Node使用SQLite文件，Tauri使用rusqlite
3. **命令执行**: Node使用`child_process.exec`，Tauri使用`std::process::Command`
4. **文件夹打开**: Node使用系统命令(`open`/`explorer`/`xdg-open`)，Tauri使用系统API

## 环境切换

前端代码会自动检测环境：
- **Tauri环境**: 使用 `window.__TAURI__` 检测
- **浏览器/Node环境**: 使用HTTP API连接localhost:8787
