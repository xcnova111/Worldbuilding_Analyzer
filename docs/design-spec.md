# UI 设计规范

## 颜色方案

### 主色（橙色）

| Token | Hex | 用途 |
|---|---|---|
| primary-50 | #fff7ed | 浅色背景 |
| primary-100 | #ffedd5 | 选中/悬停背景 |
| primary-200 | #fed7aa | 边框 |
| primary-300 | #fdba74 | - |
| primary-400 | #fb923c | - |
| primary-500 | #f97316 | 主按钮、链接、强调 |
| primary-600 | #ea580c | 按钮 hover |
| primary-700 | #c2410c | 按钮 active、深色文字 |
| primary-800 | #9a3412 | - |
| primary-900 | #7c2d12 | 最深色 |

### 语义色

- "拆解" 类型徽标：橙色系（primary）
- "搭建" 类型徽标：蓝色系（sky/blue）
- 推演就绪状态：橙（primary-500）
- 推演已发生：绿（green-500）
- 推演阻塞：红（red-400）
- 推演未发生：灰（gray-300）

### 中性色

- 背景：white / gray-50
- 边框：gray-200
- 主文字：gray-900
- 次要文字：gray-600
- 辅助文字：gray-400

## 字体

- 系统默认字体栈：`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- 无衬线字体，保持简洁

## 组件风格

### 按钮

- 主按钮：`bg-primary-500 text-white rounded-lg hover:bg-primary-600`
- 次要按钮：`border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50`
- 危险按钮：`text-red-600 hover:bg-red-50`

### 卡片

- 白色背景，圆角 `rounded-xl`，阴影 `shadow-sm`，边框 `border border-gray-100`
- hover 时阴影加深

### 布局

- 侧边栏宽度：224px（w-56），白色背景，右侧边框
- 主内容区最大宽度：max-w-5xl，水平居中，内边距 px-6 py-8

## 响应式

- 桌面优先设计
- 移动端（<768px）：侧边栏折叠为底部导航，卡片单列堆叠
