# 个人 GIS 作品集 - 北京足迹地图

## 项目简介

这是一个基于 Leaflet 的交互式 GIS 作品集，展示了在北京的个人足迹探索之旅。集成了多图层管理、专题地图、交互工具和高级功能。

## 文件说明

- `portfolio.html` - **主作品集页面**（核心功能）
- `index.html` - 重定向页面（自动跳转到作品集）
- `app.js` - Leaflet GeoJSON 专题地图（分级设色图）
- `maplibre.html` - MapLibre 矢量瓦片可视化（3D建筑/聚合/热力图）

## 功能特性

### 核心功能
- 📜🛰️⛰️ 三种底图切换（矢量/影像/地形）
- 👣 12个个人足迹地点标注
- ⭐ 8个兴趣点推荐
- 📋 6个北京行政区边界（真实数据）
- 🛤️ 3条游览路线轨迹

### 交互工具
- 📏 距离测量工具
- 📌 书签保存功能
- ✏️ 自定义标注
- 🏠 视图重置
- 📊 实时坐标显示

### 高级功能
- 📊 **双变量地图**：同时展示人口与GDP数据，使用颜色矩阵可视化
- ✏️ **标注编辑器**：创建、编辑、删除、导出自定义标注

### 信息面板
- 统计概览（足迹数、兴趣点、探索区域）
- 专题图层切换
- 图层独立开关
- 足迹时间轴导航
- 动态图例说明

## 技术栈

- **前端框架**: 原生 HTML/CSS/JavaScript
- **地图库**: Leaflet 1.9.4 / MapLibre GL JS 4.1.0
- **底图服务**: OpenStreetMap, Esri World Imagery, Stamen Terrain
- **数据格式**: GeoJSON
- **存储**: LocalStorage（书签、标注）

## 访问地址

**在线预览**: https://ddk-studo.github.io/gis-portfolio/

## 浏览器兼容

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## License

MIT License
