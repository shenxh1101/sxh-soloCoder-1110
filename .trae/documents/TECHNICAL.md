## 1. 架构设计

```mermaid
graph TB
    subgraph "前端应用层"
        A["React 18 + TypeScript"]
    end
    subgraph "3D 渲染层"
        B["Three.js r160+"]
        C["@react-three/fiber"]
        D["@react-three/drei"]
        E["@react-three/postprocessing"]
    end
    subgraph "数据处理层"
        F["STL 解析器"]
        G["切片引擎"]
        H["支撑生成算法"]
        I["GIF 合成模块"]
    end
    subgraph "UI 组件层"
        J["TailwindCSS 样式"]
        K["Radix UI 交互组件"]
    end
    
    A --> B
    A --> C
    C --> D
    C --> E
    A --> F
    A --> G
    A --> H
    A --> I
    A --> J
    A --> K
```

## 2. 技术栈说明

- **前端框架**：React 18 + TypeScript
- **构建工具**：Vite 5
- **3D 渲染**：Three.js + @react-three/fiber + @react-three/drei + @react-three/postprocessing
- **样式方案**：TailwindCSS 3
- **UI 组件**：Radix UI（Slider、Toggle 等无样式组件）
- **STL 解析**：自定义 STL 二进制/ASCII 解析器
- **切片运算**：基于 Three.js 的平面裁剪算法
- **GIF 生成**：gif.js / gifencoder（浏览器端合成）
- **状态管理**：Zustand（轻量级状态管理）
- **后端**：无（纯前端应用）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 主页面（3D 打印模拟器） |

单页面应用，无需路由切换。

## 4. 组件树

```
App
├── PrinterScene (R3F Canvas)
│   ├── PrinterModel (料槽、构建平台、Z轴丝杆、投影光源)
│   │   ├── ResinVat (半透明树脂料槽)
│   │   ├── BuildPlatform (金属构建平台)
│   │   ├── ZAxisLeadScrew (Z轴丝杆 + 导轨)
│   │   └── ProjectorLens (底部投影光源)
│   ├── PrintModel (上传/预设的 3D 模型)
│   ├── SupportStructures (锥形支撑柱)
│   ├── CuredLayers (逐层显示的固化截面)
│   ├── Lighting (场景光照)
│   └── PostProcessing (后期特效)
├── TopToolbar
│   ├── AppLogo
│   ├── ModelUploader (STL 文件上传)
│   ├── PresetModelSelector (预设模型选择)
│   └── ExportGifButton
├── ControlPanel (右侧面板)
│   ├── StatusIndicator (打印机状态)
│   ├── ProgressRing (进度环形图)
│   ├── LayerInfo (层数信息)
│   ├── EstimatedTime (预估剩余时间)
│   ├── SpeedSlider (速度调节滑块)
│   ├── ControlButtons (开始/暂停/继续/重置)
│   └── SupportSettings (支撑设置)
└── MobileDrawer (移动端底部抽屉)
```

## 5. 数据模型

### 5.1 核心类型定义

```typescript
// 打印状态
type PrintStatus = 'idle' | 'ready' | 'printing' | 'paused' | 'completed';

// 层切片数据
interface LayerSlice {
  index: number;           // 层索引
  height: number;          // 层高度 (mm)
  polygons: Polygon2D[];   // 该层的2D截面多边形轮廓
  hasOverhang: boolean;    // 是否有悬垂
}

// 支撑结构
interface SupportPillar {
  id: string;
  basePosition: [number, number, number];  // 底部位置
  topPosition: [number, number, number];   // 顶部（接触模型）位置
  radius: number;          // 底部半径
  tipRadius: number;       // 尖端半径
}

// 打印任务状态
interface PrintJob {
  status: PrintStatus;
  modelLoaded: boolean;
  slices: LayerSlice[];
  supports: SupportPillar[];
  currentLayer: number;
  totalLayers: number;
  layerHeight: number;     // 每层厚度 (mm)
  speed: number;           // 打印速度倍率 (0.5x - 5x)
  progress: number;        // 0-100%
  estimatedTimeRemaining: number; // 秒
  startTime: number | null;
  elapsedTime: number;
}
```

### 5.2 STL 模型数据

```typescript
interface STLModel {
  vertices: Float32Array;
  normals: Float32Array;
  triangles: Uint32Array;
  boundingBox: {
    min: [number, number, number];
    max: [number, number, number];
    size: [number, number, number];
    center: [number, number, number];
  };
}
```

## 6. 核心算法说明

### 6.1 STL 切片算法

对 STL 模型的每个三角面与水平切平面求交，收集所有交线段，连接成闭合多边形轮廓作为该层的截面。

### 6.2 支撑生成算法

1. 分析每层切片，标记悬垂区域（当前层轮廓超出下一层轮廓的部分）
2. 对悬垂区域采样支撑点（网格采样，间距可配置）
3. 从支撑点向下延伸至构建平台或模型表面，生成锥形支撑柱（底部粗、顶部细）

### 6.3 打印模拟流程

1. 构建平台从初始位置下降至树脂液面以下（Z 轴动画）
2. 平台逐层上升，每层停留短暂时间（固化曝光模拟）
3. 每层上升后，在对应高度显示该层的半透明截面网格
4. 已固化层保留显示，逐渐构建完整模型
5. 所有层完成后，平台上升至最高位置

## 7. 性能优化策略

- 使用 `instancedMesh` 渲染大量支撑柱
- 固化层使用 `mergeGeometries` 减少 draw call
- 切片计算使用 Web Worker 避免阻塞主线程
- 场景模型使用低多边形风格，控制在 50K 三角面以内
- GIF 合成使用离屏 Canvas 逐帧渲染