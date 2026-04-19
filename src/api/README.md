# API架构说明

本项目实现了与Tauri后端的抽象接口层，支持两种运行模式：

## 文件结构

```
src/api/
├── types.ts      # 所有类型定义（Job, Settings, LocalSkill等）
├── interface.ts  # 抽象接口定义（IJobsApi, ISettingsApi等）
├── tauri.ts      # Tauri实现（使用@tauri-apps/api/core）
├── node.ts       # Node.js HTTP API实现（用于pnpm dev）
├── mock.ts       # Mock实现（备用/测试）
└── index.ts      # 入口文件，自动选择实现并导出API
```

## 环境检测

系统自动检测运行环境：
- **Tauri环境**：当 `window.__TAURI__` 或 `window.__TAURI_INTERNALS__` 存在时
- **Node服务环境**：其他情况（如 `pnpm dev`），通过HTTP API连接localhost:8787

## 使用方式

### 1. 使用预定义的API对象（推荐）

```typescript
import { jobsApi, settingsApi, skillsApi, terminalApi } from '@/api';

// Jobs API
const jobs = await jobsApi.listJobs();
const newJob = await jobsApi.createJob({ name: '备份', ... });

// Settings API
const settings = await settingsApi.getSettings();
await settingsApi.updateSettings(newSettings);

// Skills API
const skills = await skillsApi.listLocalSkills();

// Terminal API
await terminalApi.openTerminal('/path/to/settings');
```

### 2. 使用原始实例（高级用法）

```typescript
import { jobsApiInstance, isTauri } from '@/api';

if (isTauri) {
  // 仅在Tauri环境下执行某些操作
}
```

### 3. 实现自定义API Provider

```typescript
import type { IJobsApi } from '@/api/interface';

class MyCustomJobsApi implements IJobsApi {
  async listJobs() { /* ... */ }
  // ... 实现其他方法
}
```

## Node.js 服务架构

开发环境 (`pnpm dev`) 使用Node.js服务提供真实的数据持久化和命令执行能力：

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

### 启动开发环境

```bash
pnpm dev
```

这会同时启动：
- Node服务 (http://localhost:8787)
- Vite dev server (http://localhost:5173)

### 服务端代码位置

`server/` 目录包含完整的Express后端：
- `src/index.js` - 服务入口
- `src/db.js` - SQLite数据库
- `src/routes/jobs.js` - Jobs API
- `src/routes/settings.js` - Settings API
- `src/routes/skills.js` - Skills API

## 添加新的API

1. 在 `types.ts` 中添加类型定义
2. 在 `interface.ts` 中添加接口方法
3. 在 `tauri.ts` 中添加Tauri实现
4. 在 `node.ts` 中添加Node HTTP实现
5. 在 `server/src/routes/` 中添加服务端路由
6. 在 `index.ts` 中导出API对象

## 迁移指南

从直接调用 `invoke` 迁移到使用API层：

```typescript
// 旧方式（仅Tauri环境有效）
import { invoke } from '@tauri-apps/api/core';
const jobs = await invoke<Job[]>('list_jobs');

// 新方式（Tauri和浏览器环境都有效）
import { jobsApi } from '@/api';
const jobs = await jobsApi.listJobs();
```
