# 开发执行步骤

## 开发方法论

每阶段遵循 **「实现 → 验证 → 记录日志 → 下一阶段」** 的闭环：

1. **开工前**：阅读对应的 docs 文档，明确本阶段目标
2. **实现**：只做当前阶段的任务，不跨越阶段
3. **验证**：`npm run dev` 启动浏览器确认功能正常，`npx tsc --noEmit` 确保无类型错误
4. **记录日志**：在 `dev-logs/YYYY-MM-DD.md` 写入完成事项和待办
5. **完成**：本阶段验证通过后再进入下一阶段

## 阶段列表

### 阶段 0：项目初始化 & 文档体系 ✓
- 脚手架 Vite + React + TS
- 安装全部依赖
- 配置 Tailwind 橙色主题
- 创建 docs/ 规范文档
- 创建 dev-logs/ 文件夹
- 编写 CLAUDE.md

### 阶段 1：类型定义 + 数据层
- 定义所有 TypeScript 类型
- 实现 WorldviewContext（useReducer + localStorage）
- 实现 SettingsContext（AI 配置 CRUD + localStorage）
- 创建通用 useLocalStorage hook

### 阶段 2：路由 + 布局骨架
- Layout 组件（侧边栏 + Header + Outlet）
- React Router 配置（全部路由 + 页面 stub）
- 共享 UI 组件（Button, Card, Input 等基础组件）

### 阶段 3：世界观 CRUD
- HomePage（统计 + 快捷入口）
- WorldviewCreatePage
- WorldviewListPage（卡片网格 + 筛选）
- 删除功能 + Toast 通知

### 阶段 4：JSON 导出/导入
- 单世界观导出为 JSON 文件下载
- JSON 文件导入 + Schema 校验

### 阶段 5：设置页 + AI 服务层
- SettingsPage（服务商选择 + 配置 + 连接测试）
- aiService.ts（多服务商 API 封装）

### 阶段 6：AI 拆解完整流程
- FileUploadZone + TextPreview
- AnalysisProgress
- DeconstructPage 流程编排
- ReviewEditor（审核 AI 提取结果）

### 阶段 7：手动拆解浏览 & 编辑
- DeconstructionView（CategorySidebar + DetailPanel）
- SettingItemCard（sections + relations）
- 手动添加/编辑/删除类别和设定条目

### 阶段 8：世界观搭建 - 事件管理
- BuildingView + EventEditor
- ConditionEditor + OutcomeEditor
- EventDetailPanel

### 阶段 9：事件关系图可视化
- React Flow 集成
- 自定义 EventNode + CausalEdge
- Dagre 自动布局

### 阶段 10：推演模拟引擎 + UI
- simulation.ts 推演引擎
- SimulationPage（控制 + 图形 + 日志）
- 交互式/自动模式

### 阶段 11：打磨
- Loading 状态和骨架屏
- Error boundary
- 移动端响应式
- 过渡动画
