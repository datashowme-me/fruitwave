---
name: game-design-theory
description: >
  Gameplay design theory and systems planning: core gameplay loops, dynamic difficulty adjustment (DDA),
  flow state balancing, reward schedules, progression curves, and the MDA (Mechanics-Dynamics-Aesthetics) framework.
  Use when designing game rules, leveling pacing, player retention mechanics, or difficulty curves.
---

# Game Design Theory (玩法策划：难度曲线、成长奖励、核心循环)

本技能为游戏设计理论与玩法策划系统指南。基于业界经典博弈理论、心流心理学与数值规划体系，指导如何在游戏中设计富有吸引力、自洽且具备长期留存粘性的核心玩法机制。

---

## 1. 核心理论体系与权威专著

### 1.1 核心参考书目
* **《游戏设计艺术》（The Art of Game Design: A Book of Lenses）—— Jesse Schell**
  * **核心价值**：建立系统化的多维度审视透镜（Lenses）。从玩家动机、心流、时间体验、规则自洽、平衡性到情感弧线提供 100+ 检视透镜。
  * **实战运用**：
    * *Lens of the Core Loop*：明确每一个 5 秒、30 秒、3 分钟与 1 天的行为循环。
    * *Lens of Endowed Progress*：赋予初始微小进度激发玩家完成动机。
* **《游戏设计快乐理论》（A Theory of Fun for Game Design）—— Raph Koster**
  * **核心价值**：阐明“乐趣来源于模式识别与大脑学习”（Fun is the emotional response to learning）。
  * **实战运用**：当玩家掌握并穷尽某种模式（无新学习点）时游戏会变无聊；当模式过于混乱随机（无法理解）时会产生挫败感。好设计的本质是持续、阶梯式地提供“可解读的新模式”。

### 1.2 经典论文与 GDC 研究
* **《MDA: A Formal Approach to Game Design and Game Research》（Robin Hunicke, Marc LeBlanc, Robert Zubek）**
  * **Mechanics（机制）**：代码、规则、数据结构、物理碰撞。
  * **Dynamics（动态）**：玩家运行时输入与系统机制交互产生的实时涌现行为。
  * **Aesthetics（体验美学）**：玩家最终产生的情感反应（感官、幻想、叙事、挑战、团契、探索、自我表达、消遣）。
  * **设计视角逆转**：开发者通常自底层 Mechanics 编写向上，但必须从玩家视角反向以 Aesthetics（想要引发的心流体验）为目标反推 Dynamics 与 Mechanics。
* **《Designing for Flow: Finding the Balance Between Boredom and Anxiety》（Jenova Chen / 陈星汉）**
  * **核心价值**：动态难度调节（Dynamic Difficulty Adjustment, DDA）。
  * **心流通道（Flow Channel）**：维持挑战难度（Challenge）与玩家技巧能力（Skill）的平衡。避免落入无聊区（Boredom：挑战 < 技能）或焦虑挫败区（Anxiety：挑战 > 技能）。

---

## 2. 核心循环与系统规划 (Core Loop & Systems)

### 2.1 三层循环架构
```
[微观循环: 0.1s - 3s] -> 动作与即时反馈 (输入 -> 挥砍/闪避 -> 打击音效与粒子 -> 获得分数)
          ↓
[中观循环: 30s - 3min] -> 局内阶段挑战 (关卡推进 -> 遭遇精英怪/炸弹密集潮 -> 释放大招/清屏 -> 结算星级)
          ↓
[宏观循环: 局外成长]  -> 收集与解锁 (消耗金币/碎片 -> 升级技能/更换武器外观/解锁高难模式)
```

### 2.2 动态难度调节 (DDA) 算法实现参考
在休闲与体感游戏中，硬编码线性加速往往会导致新手迅速挫败或高手乏味。采用窗口衰减的 DDA 逻辑：

```typescript
export interface DDAParameters {
  baseSpeed: number;
  currentSpeed: number;
  missStreak: number;
  comboStreak: number;
  adaptiveFactor: number; // 0.8 (宽容) - 1.3 (严苛)
}

export function calculateAdaptiveSpawnRate(params: DDAParameters): number {
  // 当玩家连续失误时，轻微降低生成速度与下落频率，提供喘息窗口
  if (params.missStreak >= 2) {
    const mercyReduction = Math.min(0.25, params.missStreak * 0.08);
    return Math.max(0.6, params.currentSpeed * (1 - mercyReduction));
  }
  // 当玩家打出超高连击（如 10+ 连击进入心流狂热），阶梯式增加刺激感与得分收益
  if (params.comboStreak >= 10) {
    const feverBonus = Math.min(0.35, Math.floor(params.comboStreak / 5) * 0.05);
    return params.currentSpeed * (1 + feverBonus);
  }
  return params.currentSpeed;
}
```

---

## 3. 数值曲线与成长激励法则

1. **变比强化日程（Variable Ratio Reinforcement Schedule）**：
   - 固定的掉落缺乏期待感。稀有物品/高分奖励（如金色大西瓜、双倍狂热道具）应当基于伯努利分布或保底伪随机（PRD，Pseudo-Random Distribution）机制生成，保持多巴胺波动。
2. **风险与收益对等（Risk vs Reward）**：
   - 高分项必然伴随高风险。例如：贴近炸弹的高分水果、最后 0.2 秒的极限格挡连击。
3. **即时无障碍宽容设计（Forgiveness Mechanics）**：
   - 边缘判定保护（Coyote Time）：离开平台后仍给予 5-8 帧跳跃宽限。
   - 误触缓冲区（Input Buffering）：提前几帧输入的动作指令在判定点自动生效。

---

## 4. 玩法策划审查清单

* [ ] **核心循环闭环验证**：玩家在无教程情况下，能否在 15 秒内理解“主要输入 -> 消除/得分 -> 规避惩罚”的规则？
* [ ] **技能成长可感知**：玩家分数的提升主要是因为数值碾压，还是因为自身操作技巧和反应节奏的提升？
* [ ] **正反馈覆盖**：任意一次精准输入是否有即时的视听回馈（视效、音调递增、震动）？
* [ ] **失误归因自省**：玩家 Game Over 时是否认同“是自己失误而非系统恶意暗算”？
