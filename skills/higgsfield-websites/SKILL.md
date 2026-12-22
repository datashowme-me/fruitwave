---
name: higgsfield-websites
description: >
  Web game asset bundling, multi-platform publishing, sprite sheet packing, audio sprites,
  progressive preloading pipelines, Service Worker offline caching, and automated deployment.
---

# Higgsfield Websites (素材与搭建：游戏素材、浏览器游戏、部署流程)

本技能覆盖现代浏览器游戏与交互站点的资产生产工程、预加载管线、离线离线化封装（PWA / WebExtension / 独立网页）与自动化持续集成（CI/CD）部署全流程。

---

## 1. 经典工程体系与专著

### 1.1 经典书目
* **《Building Front-End Web Apps with Plain JavaScript》—— Gerd Wagner**
  * **核心价值**：去重型框架化的轻量状态管理、原生 DOM 与 Canvas 无损渲染，降低网页游戏加载的初始 JS 启动负担（Time-to-Interactive, TTI）。
* **《Web 性能权威指南》（High Performance Browser Networking）—— Ilya Grigorik**
  * **核心价值**：精通 HTTP/2 资源多路复用、CDN 边缘缓存失效控制、资源提示符（`preload`, `prefetch`, `preconnect`）、WebAssembly 流式编译实例化（`WebAssembly.instantiateStreaming`）。

### 1.2 工业界素材与打包优化实践
* **《Asset Loading Strategies for HTML5 Games: Preloading, Spritesheets, and Audio Sprites》**
  * **雪碧图合图（Sprite Sheets）**：将成百上千个小水果/技能小图标打合进单张 2048x2048 贴图，将百次 HTTP 请求与 GPU 纹理切换降为 1 次。
  * **音频雪碧图（Audio Sprites）**：将挥砍、爆炸、得分数十种短音效合并为一个 `.m4a` / `.webm` 文件，利用时间戳段落（Start/End）切片播放，彻底规避 iOS Safari 移动端音频并发限制与加载锁。
* **《Automating Web Game Deployment with GitHub Actions and Cloudflare Pages / Vercel》**
  * **自动化发布管线**：实现代码提交 -> 代码检查/编译 -> 静态资产压缩 -> WebAssembly 优化（wasm-opt）-> 生成离线 Zip 插件包 -> 部署至边缘节点的全自动闭环。

---

## 2. 渐进式资源加载器 (Progressive Asset Preloader)

保证用户在游戏可玩前不会面对黑屏或缺失素材：

```typescript
export interface AssetManifest {
  images?: Record<string, string>;
  audio?: Record<string, string>;
}

export class AssetPreloader {
  public loadedCount = 0;
  public totalCount = 0;
  public imageCache = new Map<string, HTMLImageElement>();
  public audioBufferCache = new Map<string, AudioBuffer>();

  constructor(private audioContext?: AudioContext) {}

  public async preload(
    manifest: AssetManifest,
    onProgress?: (progress: number) => void
  ): Promise<void> {
    const images = Object.entries(manifest.images || {});
    const audios = Object.entries(manifest.audio || {});
    this.totalCount = images.length + audios.length;
    this.loadedCount = 0;

    if (this.totalCount === 0) {
      onProgress?.(1.0);
      return;
    }

    const imagePromises = images.map(([key, url]) =>
      new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          this.imageCache.set(key, img);
          this.loadedCount++;
          onProgress?.(this.loadedCount / this.totalCount);
          resolve();
        };
        img.onerror = () => reject(new Error(`Failed to load image asset: ${url}`));
        img.src = url;
      })
    );

    const audioPromises = audios.map(async ([key, url]) => {
      if (!this.audioContext) return;
      try {
        const res = await fetch(url);
        const arrayBuf = await res.arrayBuffer();
        const decoded = await this.audioContext.decodeAudioData(arrayBuf);
        this.audioBufferCache.set(key, decoded);
      } catch (err) {
        console.warn(`Audio preload fallback: ${url}`, err);
      } finally {
        this.loadedCount++;
        onProgress?.(this.loadedCount / this.totalCount);
      }
    });

    await Promise.all([...imagePromises, ...audioPromises]);
  }
}
```

---

## 3. Chrome 扩展与浏览器全平台打包发布流程

### 3.1 零外部依赖离线架构纪律
1. **沙盒安全性（Content Security Policy）**：
   - 杜绝引用外部公共 CDN（如 `cdnjs.cloudflare.com`、`unpkg.com`）。
   - 所有 MediaPipe WASM 模型、字体、声音、图标均置于本地构建产物 `dist/` 或静态资源目录。
2. **多语言与应用商店规范**：
   - 提取 `_locales/<lang>/messages.json`，在扩展清单 `manifest.json` 中使用 `__MSG_` 变量。
   - 准备好标准规格素材：图标（128x128）、宣传小横幅（440x280）、应用截图（1280x800）。

### 3.2 自动化打包脚本标准模式 (Node.js + JSZip)
```javascript
// scripts/pack-extension.mjs 范式
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

const zip = new JSZip();
// 递归注入 dist 静态产物、manifest.json、本地 WASM 模型与 _locales 语言包
// 输出为生产环境即发 Zip 包: public/fruitwave-chrome-extension-v2.2.0.zip
```

---

## 4. 站点部署与上线清单 (Deployment Checklist)

* [ ] **首屏加载控制**：首屏初始 JS Bundle gzip 压缩后控制在合理区间，非核心音视频实行延迟加载（Lazy Loading）。
* [ ] **Cache-Control 头配置**：带哈希指纹的静态文件启用永久强缓存（`public, max-age=31536000, immutable`）；`index.html` 启用弱缓存（`no-cache`）。
* [ ] **PWA / 离线就绪**：配置 Service Worker 实现离线游玩与“添加到桌面”支持。
* [ ] **跨平台全屏 API**：兼容 `document.documentElement.requestFullscreen()` 及 iOS Safari 滚动锁，避免游玩时误触浏览器下拉刷新。
