# Forest Pomodoro - 优化版

Forest 风格番茄时钟的优化版本，具有模块化架构、PWA 支持、树苗成长系统等增强功能。

## 功能特性

### 🌲 核心功能
- 番茄钟计时器（25/5/15分钟模式）
- 任务管理系统
- 数据统计与图表
- 树苗成长可视化

### 🔧 技术优化
- **ES6 模块化架构** - 代码清晰可维护
- **Web Worker 后台计时** - 切换标签页也能准确计时
- **Service Worker PWA** - 支持离线使用
- **懒加载 Chart.js** - 按需加载统计图表

### ✨ 增强功能
- **树苗成长系统** - 种子→发芽→小树→大树的 SVG 动画
- **白噪音** - 森林雨声、鸟鸣、森林氛围（Web Audio API 合成）
- **浏览器通知** - 专注完成推送通知
- **深色模式** - 支持自动/手动切换
- **手势操作** - 左右滑动切换模式

## 文件结构

```
pomodoro-optimized/
├── index.html              # 主页面
├── styles.css              # 样式（含深色模式）
├── manifest.json           # PWA 配置
├── sw.js                   # Service Worker
├── src/
│   ├── main.js             # 主入口
│   ├── modules/
│   │   ├── timer.js        # 计时器模块
│   │   ├── timer.worker.js # Web Worker
│   │   ├── tasks.js        # 任务管理
│   │   ├── tree.js         # 树苗成长系统
│   │   ├── stats.js        # 统计图表
│   │   ├── sound.js        # 白噪音
│   │   └── notification.js # 通知
│   └── utils/
│       ├── storage.js      # 本地存储
│       └── helpers.js      # 工具函数
└── assets/
    ├── sounds/             # 音频文件
    └── icons/              # PWA 图标
```

## 使用说明

1. 使用现代浏览器打开 `index.html`
2. 添加到主屏幕以获得最佳 PWA 体验
3. 允许通知以接收专注完成提醒

## 浏览器支持

- Chrome/Edge 88+
- Firefox 85+
- Safari 14+
- iOS Safari 14+

## 键盘快捷键

- `Space` - 开始/暂停
- `R` - 重置
- `N` - 新建任务
- `Esc` - 关闭弹窗

## 手势操作

- 左右滑动 - 切换专注/休息模式
