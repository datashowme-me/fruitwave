---
name: game-developer
description: >
  Game systems engineering, architectural design patterns (ECS, State Machines, Object Pools, Command Pattern),
  garbage collection (GC) avoidance, draw call batching, memory profiling, and cross-platform performance optimization.
---

# Game Developer (系统开发：架构模式、玩法实现、性能优化)

本技能覆盖现代游戏系统工程的软件架构设计、实体系统分解与性能调优规范。指导开发者编写高内聚、低耦合、内存友好且极易扩展的玩法代码。

---

## 1. 经典工程体系与权威参考

### 1.1 经典书目
* **《游戏编程模式》（Game Programming Patterns）—— Robert Nystrom**
  * **核心价值**：针对游戏运行环境深度定制的 13 种经典设计模式。
  * **关键模式实战**：
    * **组件模式（Component Pattern）**：用“实体拥有组件”替代传统深层继承树（避免 `Monster -> FlyingMonster -> BossFlyingMonster` 的死板结构）。
    * **对象池模式（Object Pool）**：重复复用粒子、投掷物、伤害飘字，根治 GC 卡顿。
    * **状态模式（State Pattern）**：用有限状态机（FSM）精准建模角色行动（Idle -> Windup -> Slash -> Cooldown -> Stun）。
    * **脏标记模式（Dirty Flag）**：仅在底层几何或属性变更时重新计算世界变换矩阵或网格。
* **《Unity 游戏优化》（Unity Game Optimization）—— Chris Dickinson**
  * **核心价值**：系统拆解 CPU 瓶颈、GPU 瓶颈、Draw Call 合批、内存抖动与 Profiler 分析方法。

### 1.2 权威技术专栏与实战手册
* **《Component-Based Architecture in Game Development》（Evolve Your Hierarchy）**
  * **数据局部性（Data Locality）**：让 CPU 缓存行（Cache Line）友好加载连续数组，减少指针跳转带来的缓存未命中（Cache Miss）。
* **Unity / Unreal 官方技术手册《Memory Management and Profiling Guide》**
  * **垃圾回收（GC）根治**：定位每帧临时堆分配，消除闭包捕获、隐式装箱（Boxing）与频繁集合扩容。

---

## 2. 核心架构模式实现模版

### 2.1 高性能对象池（Object Pool）
避免任何在战斗运行时的 `new` 分配与垃圾回收：

```typescript
export class ObjectPool<T> {
  private available: T[] = [];
  private active: T[] = [];

  constructor(
    private factory: () => T,
    private resetFn: (item: T) => void,
    initialCapacity = 100
  ) {
    for (let i = 0; i < initialCapacity; i++) {
      this.available.push(this.factory());
    }
  }

  public acquire(): T {
    const item = this.available.length > 0 ? this.available.pop()! : this.factory();
    this.resetFn(item);
    this.active.push(item);
    return item;
  }

  public release(item: T) {
    const index = this.active.indexOf(item);
    if (index !== -1) {
      // 快速删除：用末尾元素覆盖当前索引，避免数组移动
      const last = this.active.pop()!;
      if (index < this.active.length) {
        this.active[index] = last;
      }
      this.available.push(item);
    }
  }

  public getActiveItems(): readonly T[] {
    return this.active;
  }

  public clear() {
    while (this.active.length > 0) {
      this.available.push(this.active.pop()!);
    }
  }
}
```

### 2.2 角色有限状态机（Finite State Machine, FSM）
```typescript
export interface State<TContext> {
  enter(ctx: TContext): void;
  update(ctx: TContext, dt: number): void;
  exit(ctx: TContext): void;
}

export class StateMachine<TContext> {
  private currentState: State<TContext> | null = null;

  constructor(private context: TContext) {}

  public transitionTo(newState: State<TContext>) {
    if (this.currentState) {
      this.currentState.exit(this.context);
    }
    this.currentState = newState;
    this.currentState.enter(this.context);
  }

  public update(dt: number) {
    if (this.currentState) {
      this.currentState.update(this.context, dt);
    }
  }
}
```

---

## 3. 性能排查与优化纪律 (Performance Checklists)

1. **CPU 侧优化**：
   - 杜绝在热循环（Update）中调用昂贵的查询 API（如 DOM 操作、射线全场景遍历、正则表达式）。
   - 将复杂计算分帧处理（Time-slicing）或平摊至 Web Worker 线程。
2. **GPU 侧优化与 Draw Call 控制**：
   - 合并材质与纹理：使用纹理图集（Texture Atlas / Sprite Sheet），将数十次 Draw Call 压缩至 1-2 次。
   - 几何体实例化（Instanced Rendering）：同一模型成百上千次渲染（如草丛、子弹、飘落金币）采用单一 Instanced Draw Call。
3. **内存与 GC 诊断**：
   - 使用 Chrome DevTools Memory Timeline 或 Unity Profiler 观察堆内存锯齿波形。
   - 锯齿越频繁，意味着运行时临时对象创建越多，必然导致周期性数十毫秒的 GC 掉帧停顿。
