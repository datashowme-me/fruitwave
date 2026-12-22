---
name: game-ui-design
description: >
  Game UI design principles: diegetic vs non-diegetic interfaces, health bars, visual information hierarchy,
  inventory systems, cooldown radial sweeps, emotional visual feedback, and combat readability.
---

# Game UI Design (界面设计：菜单、血条、背包、冷却提示)

本技能覆盖游戏视觉用户界面（Game UI）的艺术规范、信息层级传达与战斗可读性设计。指导开发者构建兼具高审美、低视觉疲劳与沉浸式反馈的游戏界面系统。

---

## 1. 经典理论体系与专著

### 1.1 经典书目
* **《Game UI Discoveries: The Design of Game User Interfaces》—— David Lightbown**
  * **核心价值**：系统解析视线焦点管理、视觉对比度梯度、信息分级（Primary vs Ambient Information）。
  * **设计准则**：UI 不应与核心战场抢夺视觉焦点。战场是前景主角，UI 是背景管家，只有当状态突变（如残血、大招充能完毕）时，UI 才通过微动效与亮度脉冲“闪现”捕获玩家余光。
* **《游戏情感设计》（Designing Games for Emotion）—— Katherine Isbister**
  * **核心价值**：UI 是游戏情感触达的延伸。
  * **情感投射**：
    * *危机感*：暗红心跳边框、剧烈脉动血条、裂纹材质。
    * *力量感*：冷却完毕时的金色扫光、能量满载时的火花溢出效果。
    * *从容感*：整洁对称的背包网格、通透的半透明磨砂材质。

### 1.2 经典论文与工业界实战
* **《User Interface Design in Games: Diegetic vs Non-Diegetic》（Fagerholt & Lorentzon 经典分类法）**
  1. **叙事内 UI（Diegetic）**：游戏世界内真实存在且角色可见的 UI（如《死亡空间》主角背脊上的脊椎氧气/血条，腕表全息投影）。
  2. **空间式 UI（Spatial）**：存在于 3D 游戏空间中，但世界内角色无法感知的 UI（如角色头顶伤害跳字、地面投射的攻击警戒圈）。
  3. **非叙事 UI（Non-Diegetic）**：传统纯 2D 贴屏幕 HUD（如屏幕角落固定的生命球、小地图、得分计数）。
  4. **元界面 UI（Meta）**：在屏幕空间呈现，但具有某种拟真沉浸感的 UI（如屏幕边缘沾染的鲜血、护目镜上的雨滴刮痕）。
* **《Cooldown Icons and Visual Feedback in Fast-Paced Combat》（Riot Games）**
  * **技能 CD 与状态可读性**：
    * *灰阶遮罩 + 径向扫光（Radial Sweep）*：精准传递剩余时间百分比。
    * *最后 0.3 秒高亮弹跳（Ping/Pulse）*：在 CD 归零瞬间触发一次快速缩放（Scale 1.0 -> 1.15 -> 1.0）与闪白，不用低头看数字即可感知技能就绪。

---

## 2. 核心 HUD 界面组件实战模式

### 2.1 高辨识度血条与伤害缓冲条（Ghost Bar）
即时扣血容易让人眼花，必须加入滞后衰减条（Ghost / Delay Bar）让玩家清晰感知“刚刚这一击掉了多少血”：

```tsx
import React, { useEffect, useState } from 'react';

interface HealthBarProps {
  currentHp: number;
  maxHp: number;
}

export const CombatHealthBar: React.FC<HealthBarProps> = ({ currentHp, maxHp }) => {
  const [ghostHp, setGhostHp] = useState(currentHp);
  const percentage = Math.max(0, Math.min(100, (currentHp / maxHp) * 100));
  const ghostPercentage = Math.max(0, Math.min(100, (ghostHp / maxHp) * 100));

  useEffect(() => {
    // 延迟 400ms 后平滑追赶真实血量
    const timer = setTimeout(() => {
      setGhostHp(currentHp);
    }, 400);
    return () => clearTimeout(timer);
  }, [currentHp]);

  const isCritical = percentage < 25;

  return (
    <div className="relative w-64 h-5 bg-neutral-900/90 rounded border border-white/20 overflow-hidden shadow-2xl">
      {/* 伤害缓冲白/黄条 */}
      <div
        className="absolute top-0 bottom-0 left-0 bg-amber-400/80 transition-all duration-500 ease-out"
        style={{ width: `${ghostPercentage}%` }}
      />
      {/* 实时血量条 */}
      <div
        className={`absolute top-0 bottom-0 left-0 transition-all duration-150 ease-out ${
          isCritical ? 'bg-red-600 animate-pulse' : 'bg-emerald-500'
        }`}
        style={{ width: `${percentage}%` }}
      />
      {/* 纹理高光层 */}
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-transparent to-black/30 pointer-events-none" />
      <span className="absolute inset-0 flex items-center justify-center text-xs font-black tracking-wider text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
        {Math.ceil(currentHp)} / {maxHp}
      </span>
    </div>
  );
};
```

### 2.2 技能冷却环（Radial Cooldown Sweep）
通过 CSS `conic-gradient` 或 SVG `strokeDasharray` 渲染无锯齿的技能冷却遮罩：
```tsx
export const CooldownButton = ({
  icon,
  remainingSeconds,
  totalCooldown,
  onTrigger,
}: {
  icon: string;
  remainingSeconds: number;
  totalCooldown: number;
  onTrigger: () => void;
}) => {
  const isReady = remainingSeconds <= 0;
  const progress = isReady ? 1 : 1 - remainingSeconds / totalCooldown;
  const degrees = progress * 360;

  return (
    <button
      onClick={onTrigger}
      disabled={!isReady}
      className={`relative w-14 h-14 rounded-xl overflow-hidden border-2 flex items-center justify-center transition-transform active:scale-95 ${
        isReady ? 'border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.5)]' : 'border-neutral-700 opacity-80'
      }`}
    >
      <img src={icon} alt="skill" className="w-full h-full object-cover" />
      {!isReady && (
        <div
          className="absolute inset-0 bg-black/60 pointer-events-none"
          style={{
            background: `conic-gradient(transparent ${degrees}deg, rgba(0, 0, 0, 0.75) ${degrees}deg 360deg)`,
          }}
        />
      )}
      {!isReady && (
        <span className="absolute text-sm font-black text-white drop-shadow font-mono">
          {remainingSeconds.toFixed(1)}s
        </span>
      )}
    </button>
  );
};
```

---

## 3. UI 视觉纪律与规范

1. **零杂音原则（Signal-to-Noise Ratio）**：
   - 绝不使用纯白色 `#FFFFFF` 作为大面积背景，统一采用深灰 `#111827`、板岩色 `#0f172a` 或半透明压暗叠加。
2. **伤害飘字排版规律（Floating Combat Text, FCT）**：
   - 普通伤害：居中小字，向上微抛物线平滑淡出。
   - 暴击伤害：先瞬间放大到 1.5 倍停顿 0.1s，金黄色粗体，伴随轻微下沉震颤。
3. **颜色语义标准化**：
   - 绿色/青色：治愈、安全、连接就绪。
   - 红色：危险、受伤、扣血、炸弹警告。
   - 金色/亮黄：高分、连击、稀有掉落、技能就绪。
   - 亮蓝/紫色：充能、魔法、无敌护盾、冰冻控制。
