---
name: game-engine
description: >
  Web game engine architecture, deterministic physics simulation, fixed timestep loops,
  Separating Axis Theorem (SAT) collision detection, spatial partitioning (Quadtree/Grid),
  and 2D/3D rendering pipelines in Canvas/WebGL.
---

# Game Engine (网页游戏引擎：角色控制、碰撞检测、2D/3D 渲染)

本技能覆盖轻量化网页端游戏引擎与交互物理模拟系统的架构实现。指导如何构建抗丢帧、无卡顿穿模、高帧率的物理与渲染管线。

---

## 1. 核心参考与底层理论

### 1.1 经典书目
* **《游戏引擎架构》（Game Engine Architecture）—— Jason Gregory**
  * **核心价值**：工业级引擎分层体系（平台层 -> 核心数学库 -> 资源管理 -> 物理/碰撞 -> 动画系统 -> 场景图 -> 渲染器 -> 游戏玩法逻辑）。
  * **Web 端应用**：避免业务逻辑与渲染直接耦合，确立数据驱动与主循环更新阶段隔离。
* **《Real-Time Rendering》（第 4 版）—— Tomas Akenine-Möller 等**
  * **核心价值**：现代图形学管线白皮书。空间变换流水线（Local -> World -> View/Camera -> Clip -> Screen），着色器阶段，以及几何裁剪优化。

### 1.2 经典论文与算法
* **《Fix Your Timestep!》（Glenn Fiedler）**
  * **核心痛点**：若物理模拟直接依赖变长 `dt = (currentTime - lastTime)`，在浏览器掉帧（如 15FPS）时会导致物体位移过大直接穿墙（Tunneling）；而在 144Hz 显示器上物理速度可能失真。
  * **黄金解决方案**：**固定步长模拟（Fixed Delta Time）+ 剩余时间累积 + 渲染插值**。
* **《2D Collision Detection: Separating Axis Theorem (SAT)》（Metanet Software）**
  * **核心价值**：凸多边形与旋转矩形、胶囊体相交检测的通用数学基石。若存在任一投影轴使得两物体投影不重叠，则两物体必不相交；重叠深度最小的轴即为碰撞法线（Penetration Vector）。

---

## 2. 现代 Web 引擎核心主循环实现

基于 `requestAnimationFrame` 的标准固定时间步长主循环实现模板：

```typescript
export class DeterministicGameLoop {
  private lastTime = 0;
  private accumulator = 0;
  private readonly fixedDt = 1 / 60; // 严格以 60Hz 进行物理迭代 (16.66ms)
  private readonly maxFrameTime = 0.25; // 限制最大帧时间防止螺旋死亡 (Spiral of Death)
  private isRunning = false;

  constructor(
    private updatePhysics: (dt: number) => void,
    private render: (alpha: number) => void // alpha 用于平滑渲染插值
  ) {}

  public start() {
    this.isRunning = true;
    this.lastTime = performance.now() / 1000;
    requestAnimationFrame(this.step);
  }

  public stop() {
    this.isRunning = false;
  }

  private step = (nowMs: number) => {
    if (!this.isRunning) return;

    const now = nowMs / 1000;
    let frameTime = now - this.lastTime;
    this.lastTime = now;

    // 防止用户切后台恢复后 frameTime 暴涨导致的循环爆炸
    if (frameTime > this.maxFrameTime) {
      frameTime = this.maxFrameTime;
    }

    this.accumulator += frameTime;

    // 确定性物理更新
    while (this.accumulator >= this.fixedDt) {
      this.updatePhysics(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    // 渲染插值系数 (0 <= alpha < 1)
    const alpha = this.accumulator / this.fixedDt;
    this.render(alpha);

    requestAnimationFrame(this.step);
  };
}
```

---

## 3. 几何与碰撞检测体系

### 3.1 碰撞阶段分离
1. **粗检阶段（Broad Phase）**：
   - 避免 $O(N^2)$ 的全量两两比对。
   - 使用 **轴对齐外包围盒（AABB）**、**空间均匀网格（Uniform Grid）** 或 **四叉树（Quadtree）**，迅速剔除 90% 不可能相交的对象。
2. **细检阶段（Narrow Phase）**：
   - **圆形/球体判定**：$(x_1 - x_2)^2 + (y_1 - y_2)^2 \le (r_1 + r_2)^2$（避免无谓的开平方 `Math.sqrt`）。
   - **线段与连续扫掠判定（Continuous Collision Detection, CCD）**：快速移动的刀刃或子弹，使用射线/胶囊体扫掠，杜绝穿模。
   - **凸多边形 SAT**：计算法线投影与最小穿透量，用于位移反弹回退。

### 3.2 高速刀刃与圆形/胶囊体快速相交检测 (2D Canvas)
```typescript
export function checkSegmentCircleOverlap(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  circle: { x: number; y: number; radius: number }
): boolean {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    const distSq = (circle.x - p1.x) ** 2 + (circle.y - p1.y) ** 2;
    return distSq <= circle.radius * circle.radius;
  }

  // 投影点在线段上的比例 t
  let t = ((circle.x - p1.x) * dx + (circle.y - p1.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t)); // 截断在线段两端之间

  const projX = p1.x + t * dx;
  const projY = p1.y + t * dy;

  const distSq = (circle.x - projX) ** 2 + (circle.y - projY) ** 2;
  return distSq <= circle.radius * circle.radius;
}
```

---

## 4. 2D/3D 渲染与性能纪律

1. **零 GC 分配纪律（Zero Allocation in Loop）**：
   - 严禁在 `update()` 或 `render()` 循环内执行 `new Vector3()`, `[]`, `{}` 或字符串拼接。
   - 预分配对象池（Object Pool）与可复用临时向量（Scratch Vectors）。
2. **离屏双缓冲与状态重置**：
   - Canvas 2D 绘制前确保 `ctx.save()` / `ctx.restore()` 成对出现。
   - 多图层静态背景与动态实体分层渲染，避免每一帧重绘复杂不变的背景图层。
3. **高分屏 DPR 适配**：
   - 正确计算 `window.devicePixelRatio`，设置物理像素宽高与 CSS 宽高比率，杜绝模糊与文字发虚。
