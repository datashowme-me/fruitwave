---
name: threejs-game-ui-designer
description: >
  3D Web game UI design in Three.js and WebGL: 2D DOM vs Canvas texture HUD overlays,
  3D world-to-screen coordinate unprojection, raycasting interaction, virtual touch joysticks,
  and cinematic pause/game-over screen workflows.
---

# Three.js Game UI Designer (3D 网页游戏 UI：暂停与结算、触控操控、响应式布局)

本技能覆盖基于 Three.js 和 WebGL 渲染管线的 3D 网页游戏 UI 系统架构。指导如何打通 3D 空间坐标与 2D 屏幕界面投影、实现丝滑的双层架构（3D Scene + DOM/Canvas HUD）、虚拟触控摇杆与空间射线交互。

---

## 1. 经典参考与核心理论

### 1.1 经典书目
* **《Three.js 开发指南》（Learning Three.js）—— Jos Dirksen**
  * **核心价值**：相机投影矩阵（Perspective & Orthographic Cameras）、视锥体剔除（Frustum Culling）、射线拾取（Raycaster）与场景层级树（Scene Graph）。
  * **实践原则**：三维空间中的血条和标识必须通过矩阵变换换算为屏幕坐标，或直接使用正交相机作为独立 UI 场景渲染。
* **《WebGL 编程指南》（WebGL Programming Guide）—— Kouichi Matsuda 等**
  * **核心价值**：理解 WebGL 视口裁剪、深度测试（Z-Buffer）与 Alpha 混合（Blending）。
  * **混合图层避坑**：避免在 3D 内部滥用半透明 UI 网格导致深度冲突（Z-Fighting）或排序穿透问题。

### 1.2 权威文章与行业规范
* **《HUD in Three.js: Overlaying 2D Canvas and DOM on 3D Scenes》**
  * **双层黄金架构**：
    * **底/中层（WebGL Canvas）**：专注于高质量 3D 渲染，保持 `pointer-events: none` 仅传递必要原始事件。
    * **顶层（HTML5/CSS DOM Overlay）**：使用现代化 CSS Flexbox/Grid 负责菜单、结算板、字体渲染。利用矢量字体与无损抗锯齿，性能卓越且自适应屏幕。
* **《Virtual Joysticks and Touch Controls for Web-Based 3D Games》**
  * **多点触控与虚拟摇杆**：
    * *死区（Deadzone）*：摇杆偏移在 10% 以内视为静止，防止手指轻微颤动导致角色镜头漂移。
    * *动态锚定（Dynamic Touch Anchoring）*：左半屏手指按下的第一点即为摇杆中心，大幅提升盲操舒适度。

---

## 2. 空间坐标投影与 3D 血条跟踪 (World to Screen Projection)

将 3D 物体在世界空间的坐标精准映射为 2D 屏幕像素坐标（常用于敌人头顶血条、任务光标、交互浮标）：

```typescript
import * as THREE from 'three';

export function worldToScreenPosition(
  worldPos: THREE.Vector3,
  camera: THREE.Camera,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number; isVisible: boolean } {
  // 复制一份避免改变原始世界坐标
  const p = worldPos.clone();

  // 投影到归一化设备坐标 (NDC: -1 到 +1)
  p.project(camera);

  // 检查是否在摄像机视锥体前方 (z <= 1 代表未被远裁剪面剔除，且在相机前方)
  const isVisible = p.z < 1.0 && p.z > -1.0;

  // 将 NDC 坐标映射为 2D 屏幕像素
  const x = (p.x * 0.5 + 0.5) * canvasWidth;
  const y = (-(p.y * 0.5) + 0.5) * canvasHeight;

  return { x, y, isVisible };
}
```

---

## 3. 移动端双触控虚拟摇杆实现规范 (Touch Joystick)

```typescript
export class VirtualJoystick {
  public baseCenter = { x: 0, y: 0 };
  public stickPos = { x: 0, y: 0 };
  public vector = { x: 0, y: 0 }; // 归一化输出 (-1 到 1)
  public isActive = false;
  private readonly maxRadius = 50;
  private readonly deadzone = 0.1;

  public handleTouchStart(touchX: number, touchY: number) {
    this.isActive = true;
    this.baseCenter = { x: touchX, y: touchY };
    this.stickPos = { x: touchX, y: touchY };
    this.vector = { x: 0, y: 0 };
  }

  public handleTouchMove(touchX: number, touchY: number) {
    if (!this.isActive) return;

    let dx = touchX - this.baseCenter.x;
    let dy = touchY - this.baseCenter.y;
    const dist = Math.hypot(dx, dy);

    if (dist > this.maxRadius) {
      dx = (dx / dist) * this.maxRadius;
      dy = (dy / dist) * this.maxRadius;
    }

    this.stickPos = {
      x: this.baseCenter.x + dx,
      y: this.baseCenter.y + dy,
    };

    const normalizedDist = dist / this.maxRadius;
    if (normalizedDist < this.deadzone) {
      this.vector = { x: 0, y: 0 };
    } else {
      this.vector = {
        x: dx / this.maxRadius,
        y: dy / this.maxRadius,
      };
    }
  }

  public handleTouchEnd() {
    this.isActive = false;
    this.vector = { x: 0, y: 0 };
  }
}
```

---

## 4. 暂停与结算面板的电影感转场 (Cinematic Pause/Game Over)

1. **景深与虚化模糊（Post-Processing Blur）**：
   - 暂停时，使用 Three.js `BokehPass` 或在顶层 DOM 上增加 `backdrop-filter: blur(12px)`，令 3D 战斗场景柔和退为背景。
2. **时间缩放（Time Dilation / Slow Motion）**：
   - 游戏结算触发瞬间，将物理引擎 `dt` 降至 0.1 进行 1 秒的慢动作特写，随后弹出得分牌。
3. **渲染器尺寸自适应（Resize Discipline）**：
   - 监听窗口 `resize`，必须同步更新 `camera.aspect`、调用 `camera.updateProjectionMatrix()`，并设置 `renderer.setSize(w, h, false)`，避免画质拉伸形变。
