---
name: game-ui-ux
description: >
  Game UI/UX interaction systems, gamepad navigation and directional focus management,
  Overscan safe areas, multi-aspect ratio scaling (Letterbox/Anchor), accessibility guidelines,
  and keyboard/touch dual-mode input ergonomics.
---

# Game UI-UX (交互适配：屏幕缩放、安全区、键盘与手柄导航)

本技能覆盖多平台游戏输入的交互可用性（Usability）、屏幕适配安全区（Safe Areas）、手柄焦点网格跳转（Gamepad Focus Traversal）以及认知无障碍设计（Accessibility）。指导开发者构建“零学习成本、手柄键盘触控无缝兼容”的顶级交互体验。

---

## 1. 经典交互心理学与理论基石

### 1.1 经典书目
* **《The Gamer's Brain: How Neuroscience and UX Can Impact Video Game Design》—— Celia Hodent**
  * **核心价值**：由 Epic Games 前 UX 总监撰写，从人类认知负荷、工作记忆（Working Memory）、知觉预期（Perceptual Affordance）构建可用性与留存体系。
  * **设计准则**：
    * *消除无谓阻碍（Remove Friction）*：玩家的心理算力应当全部用于游戏机制对抗，而不是用于理解菜单层级。
    * *多模态提示（Multimodal Feedback）*：任何关键状态改变，必须由视效、音效、文字三重形式共同传达。
* **《Don't Make Me Think》（点石成金）—— Steve Krug**
  * **核心价值**：极简导航逻辑。任何面板的返回（Back/Cancel）键必须在物理逻辑上具备绝对一致性（如手柄 B 键 / 键盘 ESC / 触控左上角返回）。

### 1.2 工业标准与白皮书
* **《Gamepad Navigation in Modern Game UIs: Focus Management and Safe Areas》**
  * **网格焦点算法（Focus Traversal）**：手柄十字键（D-Pad）在二维空间寻找“距离最近且方向匹配”的下一个焦点元素，杜绝焦点丢失或跳跃混乱。
  * **安全区（Overscan Safe Zones）**：电视屏幕与各色手机屏幕均存在 5%~10% 的边缘裁剪或刘海/药丸挖孔区。所有核心 HUD 必须严格保持在 90% 内侧安全边界。
* **《Game Accessibility Guidelines》（游戏无障碍指南）**
  * 支持自定义改键或默认双方案映射。
  * 字体对比度满足 WCAG AA 级以上标准，提供色弱/高对比度滤镜。
  * 杜绝强制 QTE 快速连击，提供“长按替代连续狂按”的无障碍辅助选项。

---

## 2. 屏幕自适应与安全区架构 (Multi-Aspect Ratio)

游戏界面切忌使用固定绝对像素绝对定位。推荐采用**锚点锁定 + 逻辑虚拟分辨率缩放**模式：

```
+-----------------------------------------------------------+
| [Top-Left Anchor]                   [Top-Right Anchor]    |
| (玩家头像/血条)                          (设置/暂停/金币)      |
|                                                           |
|                  +---------------------+                  |
|                  |                     |                  |
|                  |    90% 核心战斗区    |                  |
|                  |   (Safe Zone 90%)   |                  |
|                  |                     |                  |
|                  +---------------------+                  |
|                                                           |
| [Bottom-Left Anchor]                [Bottom-Right Anchor] |
| (虚拟摇杆/聊天)                         (技能槽/攻击大键)    |
+-----------------------------------------------------------+
```

### CSS 安全区与动态视口注入
```css
/* 适配移动端刘海与底部手势条 */
.game-hud-container {
  padding-top: env(safe-area-inset-top, 16px);
  padding-bottom: env(safe-area-inset-bottom, 16px);
  padding-left: env(safe-area-inset-left, 16px);
  padding-right: env(safe-area-inset-right, 16px);
}
```

---

## 3. 手柄与键盘焦点管理系统 (Spatial Focus Navigation)

纯 Web 游戏原生 `tabindex` 往往只能按 DOM 树顺序线性跳转，手柄的方向控制需要真正的**二维空间最近距离探测算法**：

```typescript
export interface NavigableElement {
  id: string;
  rect: DOMRect;
  element: HTMLElement;
}

export function findNextFocusable(
  current: NavigableElement,
  candidates: NavigableElement[],
  direction: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'
): NavigableElement | null {
  let bestCandidate: NavigableElement | null = null;
  let minDistance = Infinity;

  const cCenterX = current.rect.left + current.rect.width / 2;
  const cCenterY = current.rect.top + current.rect.height / 2;

  for (const item of candidates) {
    if (item.id === current.id) continue;

    const tCenterX = item.rect.left + item.rect.width / 2;
    const tCenterY = item.rect.top + item.rect.height / 2;

    const dx = tCenterX - cCenterX;
    const dy = tCenterY - cCenterY;

    // 方向过滤
    if (direction === 'UP' && dy >= -5) continue;
    if (direction === 'DOWN' && dy <= 5) continue;
    if (direction === 'LEFT' && dx >= -5) continue;
    if (direction === 'RIGHT' && dx <= 5) continue;

    // 曼哈顿与欧几里得混合惩罚：垂直于前进方向的偏移给予更大权重
    const primaryDist = direction === 'UP' || direction === 'DOWN' ? Math.abs(dy) : Math.abs(dx);
    const secondaryDist = direction === 'UP' || direction === 'DOWN' ? Math.abs(dx) : Math.abs(dy);
    const score = primaryDist + secondaryDist * 1.8;

    if (score < minDistance) {
      minDistance = score;
      bestCandidate = item;
    }
  }

  return bestCandidate;
}
```

---

## 4. 交互自检清单 (UX Audit Checklist)

* [ ] **盲按可达性**：在手柄或键盘模式下，按方向键是否会出现焦点丢失、卡在某个元素动弹不得的情况？
* [ ] **焦点视觉明显**：当前处于高亮焦点的按钮，是否具备醒目的外边框光环、微放大（Scale 1.05）以及音效？
* [ ] **双模无缝感知**：当玩家晃动鼠标时立刻显示鼠标指针；当按下手柄按键或手势开局时，立即隐藏光标并启用对应按键提示图标（如显示 A/B 键提示而非“点击”）。
* [ ] **防误触手势过滤**：移动端边缘滑入或手势识别防抖，避免由于微小抖动误触游戏暂停或技能按钮。
