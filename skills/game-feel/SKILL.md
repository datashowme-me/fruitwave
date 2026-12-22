---
name: game-feel
description: >
  Game feel and juice: hitstop (freeze frames), directional screen shake, squash and stretch physics,
  audio ducking, particle bursts, controller haptics, and instant tactile feedback engineering.
---

# Game Feel (打击手感：命中停顿、镜头震动、声量反馈)

本技能覆盖游戏“手感与汁水（Juice）”的物理声光工程实现。指导开发者如何将枯燥的代码判定打磨为肉眼可见、耳朵可听、指尖可感知的爽快打击感。

---

## 1. 经典手感圣经与理论研究

### 1.1 经典书目
* **《Game Feel: A Game Designer's Guide to Virtual Sensation》—— Steve Swink**
  * **核心价值**：游戏手感开山之作。将玩家虚拟感觉解构为**操作输入映射（Control）**、**物理空间模拟（Simulation）** 与 **感知反馈（Feedback）** 的即时闭环。
  * **核心度量**：输入响应延迟在 50ms 以内产生“手指直接连接屏幕实体”的拟真错觉；超过 100ms 就会产生明显的粘滞阻断感。
* **《The Animator's Survival Kit》（原画师生存手册）—— Richard Williams**
  * **核心法则在游戏中的落地**：
    * **挤压与拉伸（Squash & Stretch）**：物体在撞击或跳跃落地瞬间压扁 15%~30%，随后反弹拉长，赋予其生命动能而非生硬刚体。
    * **预备动作（Anticipation）**：重击挥砍前 2-4 帧的微弱反向蓄力，让最终的劈砍产生爆发力。
    * **缓入缓出（Slow In & Slow Out）**：所有位移动画均遵循非线性贝塞尔缓动。

### 1.2 经典演讲与工程法则
* **《Juice It or Lose It》（Martin Jonasson & Petri Purho）**
  * **核心论断**：机制相同的极简打砖块游戏，仅仅通过增加简单的补间微抖、撞击挤压、飞溅碎片、渐进音阶与微小停顿，其吸引力和留存率便能产生天壤之别。
* **《The Art of Screenshake》（Jan Willem Nijman / Vlambeer）**
  * **震屏（Screenshake）配比原则**：
    * *不要用纯随机噪声震屏*：方向性震屏（Directional Shake）沿攻击劈砍方向冲出并弹性衰减回位，比杂乱的随机抖动更具打击方向感。
    * *非线性衰减*：震动幅度应随时间指数级衰减（$Amplitude = e^{-\lambda t}$）。
    * *命中停顿（Hitstop / Freeze Frame）*：在致命暴击或强力切割击中的瞬间，**将整个游戏时间完全暂停 3~6 帧（约 50~100ms）**。这一刹那的凝固是大脑处理“毁灭性重击”的关键认知信号！

---

## 2. 打击感三剑客实战代码工程

### 2.1 命中定格（Hitstop）控制器
```typescript
export class HitstopController {
  private freezeFramesRemaining = 0;

  public trigger(frames = 4) {
    // 30fps 下约 66ms, 60fps 下约 66ms (以帧为单位)
    this.freezeFramesRemaining = Math.max(this.freezeFramesRemaining, frames);
  }

  public shouldSkipUpdate(): boolean {
    if (this.freezeFramesRemaining > 0) {
      this.freezeFramesRemaining--;
      return true; // 跳过本帧物理位置推进，但保持渲染层粒子/闪光
    }
    return false;
  }
}
```

### 2.2 方向性平滑阻尼震屏系统 (Trauma-based Camera Shake)
采用基于“创伤值（Trauma）”的平方衰减模型：

```typescript
export class CameraShaker {
  private trauma = 0; // 0 到 1 之间
  private maxOffset = 18; // 最大偏移像素
  private maxAngle = 0.05; // 最大旋转弧度 (约 2.8 度)
  public offset = { x: 0, y: 0, rotation: 0 };

  public addTrauma(amount: number) {
    this.trauma = Math.min(1.0, this.trauma + amount);
  }

  public update(dt: number) {
    if (this.trauma <= 0.001) {
      this.trauma = 0;
      this.offset = { x: 0, y: 0, rotation: 0 };
      return;
    }

    // 采用 trauma 的平方或立方，使得轻微震动很柔和，强烈震动极其震撼
    const shakePower = this.trauma * this.trauma;
    const time = performance.now() * 0.03;

    this.offset.x = (Math.sin(time * 1.5) + (Math.random() - 0.5) * 0.5) * this.maxOffset * shakePower;
    this.offset.y = (Math.cos(time * 1.7) + (Math.random() - 0.5) * 0.5) * this.maxOffset * shakePower;
    this.offset.rotation = (Math.sin(time) * 0.8) * this.maxAngle * shakePower;

    // 线性阻尼衰减
    this.trauma = Math.max(0, this.trauma - dt * 2.5);
  }
}
```

### 2.3 声音闪避与音调阶梯（Audio Ducking & Pitch Climbing）
连续连击时，单调重复的声音会令人厌烦。动态升调与音量闪避规则：
```typescript
export function playComboJuiceSound(audioCtx: AudioContext, baseBuffer: AudioBuffer, comboCount: number) {
  const source = audioCtx.createBufferSource();
  source.buffer = baseBuffer;

  // 每一连击让音调提升半音 (半音系数约为 1.05946)
  // 最高限制在 2 个八度以内，防止刺耳
  const semitones = Math.min(18, comboCount * 1.5);
  source.playbackRate.value = Math.pow(2, semitones / 12);

  const gain = audioCtx.createGain();
  gain.gain.value = Math.min(1.0, 0.4 + comboCount * 0.05);

  source.connect(gain);
  gain.connect(audioCtx.destination);
  source.start(0);
}
```

---

## 3. 打击手感调校法则 (Feel Polish Checklist)

1. **白闪（Flash White）**：受击实体全身变纯白 1 帧（16ms），立即给予最直接的光子确认。
2. **碎片飞溅方向性**：水果或敌人切碎时，飞溅残片的速度矢量必须合成“原有速度 + 刀刃划过切线方向”，符合动量守恒。
3. **触觉马达震动（Haptics）**：在支持 `navigator.vibrate` 或手柄 Gamepad Haptic Actuator 的环境中，轻击 `[15]`ms，重击 `[40, 20, 60]`ms，唤醒触觉记忆。
