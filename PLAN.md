# Snacktivity 爬楼打卡 App - 开发计划

## 截止时间
2026-03-16 12:00

## 技术栈
- React + Vite + PWA
- Firebase (Auth + Firestore)
- 手机传感器 API (加速度计、步数计)

## 核心功能
1. **登录系统** - 预置账号，分组（干预组/对照组）
2. **爬楼梯打卡** - 必须完成真实爬楼动作才能提交
3. **防作弊检测** - 加速度计分析 + 步数验证
4. **进度展示** - 当日累计、历史记录
5. **后台管理** - 用户管理、数据导出

## 防作弊机制设计
- 启动检测后，记录30秒运动数据
- 分析垂直加速度变化频率（爬楼梯特征：规律上下波动）
- 检测步数变化（爬楼期间步数应增加）
- 综合评分 > 阈值 才允许提交

## 文件结构
```
snacktivity-app/
├── index.html
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── components/
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── StairDetector.jsx  # 防作弊核心
│   │   ├── History.jsx
│   │   └── AdminPanel.jsx
│   ├── hooks/
│   │   └── useMotion.js       # 传感器封装
│   ├── utils/
│   │   └── cheatDetection.js  # 作弊检测算法
│   └── firebase.js
```

## 开发进度
- [ ] 项目初始化 (30min)
- [ ] 登录与权限系统 (1h)
- [ ] 爬楼梯检测核心 (2h)
- [ ] UI界面 (2h)
- [ ] 后台管理 (1h)
- [ ] 测试打包 (30min)
