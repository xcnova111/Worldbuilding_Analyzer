# 技术栈说明

## 核心技术

| 技术 | 版本 | 用途 |
|---|---|---|
| React | 19.x | UI 框架 |
| TypeScript | 5.x | 类型系统 |
| Vite | 6.x | 构建工具 |
| Tailwind CSS | 4.x | 样式框架（CSS-first 配置） |
| React Router | 7.x | 客户端路由 |
| @xyflow/react (React Flow) | 最新 | 事件关系图可视化 |
| nanoid | 5.x | 轻量唯一 ID 生成 |

## 运行时依赖

```
react, react-dom          — UI 框架
react-router-dom           — 路由
nanoid                     — ID 生成
@xyflow/react              — 图形可视化
```

## 开发依赖

```
typescript                 — 类型系统
vite                       — 构建工具
@vitejs/plugin-react       — Vite React 插件
tailwindcss                — CSS 框架
@tailwindcss/vite          — Tailwind Vite 集成
@types/react, @types/react-dom — React 类型定义
```

## 数据存储

- **localStorage**: 浏览器本地键值对存储
  - `worldview-manager-data`: 世界观数据（`AppData` 结构）
  - `worldview-api-settings`: AI 服务商配置（`ApiSettings` 结构）

## AI 集成

- 支持 Anthropic Claude API（Messages 格式）
- 支持 OpenAI API（Chat Completions 格式）
- 支持自定义 OpenAI 兼容接口
- 前端直接调用，API Key 存在 localStorage
