# CLAUDE.md - 世界观设定管理器

## 项目概述

纯前端的「世界观设定管理器」网页应用。帮助用户拆解已有作品的世界观设定，以及从零搭建原创世界观并进行事件推演。

**技术栈**: React 19 + Vite 6 + TypeScript + Tailwind CSS 4 + React Router 7 + React Flow

## 标准文档索引

所有项目规范文档位于 `docs/` 目录：

| 文档 | 路径 | 说明 |
|---|---|---|
| 产品需求 | [requirements.md](docs/requirements.md) | 功能需求和非功能需求 |
| 技术栈 | [tech-stack.md](docs/tech-stack.md) | 依赖、存储、AI 集成 |
| 设计规范 | [design-spec.md](docs/design-spec.md) | 颜色、字体、组件风格、布局 |
| 数据模型 | [data-model.md](docs/data-model.md) | TypeScript 类型定义 + 示例 |
| API 集成 | [api-integration.md](docs/api-integration.md) | AI 多服务商适配说明 |
| 开发计划 | [development-plan.md](docs/development-plan.md) | 分阶段执行步骤和验证标准 |

## 工作规范

### 开发流程

每阶段遵循 **实现 → 验证 → 记录日志 → 下一阶段** 闭环：

1. **开工前**: 阅读 `docs/development-plan.md` 确认当前阶段任务
2. **实现**: 只做当前阶段任务，不跨阶段
3. **验证**: `npm run dev` 浏览器确认 + `npx tsc --noEmit` 类型检查
4. **记录**: 在 `dev-logs/YYYY-MM-DD.md` 写入完成事项和待办
5. **推进**: 验证通过后进入下一阶段

### 代码规范

- 所有组件使用 TypeScript，类型定义集中在 `src/types/index.ts`
- 使用 Tailwind CSS 4 的 CSS-first `@theme` 配置，不创建 `tailwind.config.js`
- 组件放在 `src/components/`（共享）或 `src/pages/`（页面级）
- Context 放在 `src/context/`，hooks 放在 `src/hooks/`
- 服务和工具函数放在 `src/services/` 和 `src/lib/`
- 不使用 `any` 类型；不可避免时加注释说明原因
- 不写冗余注释，代码应自解释

### 命名规范

- 组件文件/目录: PascalCase（`HomePage.tsx`, `WorldviewCard.tsx`）
- Hook 文件: camelCase，`use` 前缀（`useWorldviews.ts`）
- 类型/接口: PascalCase，`I` 不前缀（`Worldview`, `SettingItem`）
- 工具函数: camelCase

### 数据流

- 全局状态使用 React Context + useReducer
- WorldviewContext: 世界观数据 CRUD，localStorage key `worldview-manager-data`
- SettingsContext: AI 配置，localStorage key `worldview-api-settings`
- 页面内局部状态使用 useState/useReducer

### 阶段状态

- 当前阶段: **阶段 0**（项目初始化 & 文档体系）
- 下一阶段: 阶段 1（类型定义 + 数据层）
