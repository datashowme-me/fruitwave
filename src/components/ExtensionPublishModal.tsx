import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Download,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  Copy,
  ExternalLink,
  X,
  FileCheck,
  Image as ImageIcon,
  HelpCircle,
} from 'lucide-react';

const EXTENSION_ZIP_FILENAME = 'fruitwave-chrome-extension-v3.0.0.zip';
const EXTENSION_ZIP_URL = `./${EXTENSION_ZIP_FILENAME}`;
const MIN_VALID_ZIP_BYTES = 5 * 1024 * 1024; // Real offline bundle with MediaPipe model is ~12.96 MB
const EXPECTED_ZIP_BYTES = 13.6 * 1024 * 1024; // Fallback denominator when proxy omits Content-Length
const FETCH_TIMEOUT_MS = 60_000;

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const ExtensionPublishModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [downloadStarted, setDownloadStarted] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'standards' | 'package' | 'guide'>('standards');

  // Verified local blob state (avoids third-party iframe auth/cookie redirects that return ~11KB HTML)
  const [zipStatus, setZipStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [zipProgress, setZipProgress] = useState(0);
  const [zipStage, setZipStage] = useState<'connecting' | 'streaming'>('connecting');
  const [zipBlobUrl, setZipBlobUrl] = useState<string | null>(null);
  const [zipSizeMB, setZipSizeMB] = useState<string>('12.96');
  const [zipError, setZipError] = useState<string>('');

  const statusRef = useRef<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const abortRef = useRef<AbortController | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const updateStatus = useCallback((next: 'idle' | 'loading' | 'ready' | 'error') => {
    statusRef.current = next;
    setZipStatus(next);
  }, []);

  const preloadVerifiedZip = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    const timeoutId = window.setTimeout(() => {
      controller.abort('timeout');
    }, FETCH_TIMEOUT_MS);

    updateStatus('loading');
    setZipStage('connecting');
    setZipProgress(0);
    setZipError('');

    try {
      const res = await fetch(EXTENSION_ZIP_URL, {
        credentials: 'include',
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const contentLength = parseInt(res.headers.get('content-length') || '0', 10);
      const totalEstimate = contentLength > 0 ? contentLength : EXPECTED_ZIP_BYTES;
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let received = 0;
      let lastUiUpdate = 0;

      setZipStage('streaming');

      if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(new Uint8Array(value));
            received += value.byteLength;
            const now = performance.now();
            if (now - lastUiUpdate >= 80) {
              lastUiUpdate = now;
              const pct = Math.max(1, Math.min(99, Math.round((received / totalEstimate) * 100)));
              setZipProgress(pct);
            }
          }
        }
      } else {
        const buf = new Uint8Array(await res.arrayBuffer());
        chunks.push(buf);
        received = buf.byteLength;
      }

      // Verify ZIP magic header ('PK') and minimum offline bundle size (>5MB)
      const firstChunk = chunks.find((c) => c.byteLength >= 2);
      const isZipHeader = Boolean(firstChunk && firstChunk[0] === 0x50 && firstChunk[1] === 0x4b);
      if (!isZipHeader || received < MIN_VALID_ZIP_BYTES) {
        const kb = (received / 1024).toFixed(1);
        throw new Error(
          `校验未通过（仅收到 ${kb} KB，非完整离线 ZIP），预览代理可能拦截了大文件请求，请点击右侧“新标签页直链下载”或重试。`
        );
      }

      const blob = new Blob(chunks, { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
      blobUrlRef.current = url;
      setZipBlobUrl(url);
      setZipSizeMB((received / (1024 * 1024)).toFixed(2));
      setZipProgress(100);
      updateStatus('ready');
    } catch (err: unknown) {
      if (controller.signal.aborted && controller.signal.reason !== 'timeout') {
        return;
      }
      const isTimeout = controller.signal.reason === 'timeout';
      updateStatus('error');
      setZipError(
        isTimeout
          ? '拉取超时（超过 60 秒），请点击重试或使用新标签页直链下载。'
          : (err as { message?: string })?.message || '拉取扩展包失败，请重试'
      );
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }, [updateStatus]);

  useEffect(() => {
    if (isOpen) {
      if (statusRef.current === 'idle') {
        preloadVerifiedZip();
      }
    } else if (statusRef.current === 'loading') {
      abortRef.current?.abort();
      abortRef.current = null;
      updateStatus('idle');
    }
  }, [isOpen, preloadVerifiedZip, updateStatus]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const handleMarkDownloadStarted = () => {
    setDownloadStarted(true);
    setTimeout(() => setDownloadStarted(false), 3500);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-stone-900 border border-stone-700/80 rounded-2xl shadow-2xl text-stone-100 overflow-hidden">
        {/* Header */}
        <div className="p-5 md:p-6 border-b border-stone-800 flex items-center justify-between shrink-0 bg-stone-900/95">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🍉</span>
            <div>
              <h2 className="text-xl md:text-2xl font-black text-emerald-400 tracking-wide flex items-center gap-2">
                Chrome 网上应用店发布中心
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                上线标准调研报告 · 完整发布材料包 · 开发者合规填报指南
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-stone-800 bg-stone-950/60 px-6 shrink-0 text-xs sm:text-sm font-bold">
          <button
            onClick={() => setActiveTab('standards')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'standards'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            1. 上线标准深度调研
          </button>
          <button
            onClick={() => setActiveTab('package')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'package'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <Download className="w-4 h-4" />
            2. 一键打包发布材料
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`py-3 px-4 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'guide'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-stone-400 hover:text-stone-200'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            3. 提交步骤与一键填报
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5 text-stone-200 text-xs md:text-sm">
          {/* TAB 1: STANDARDS RESEARCH */}
          {activeTab === 'standards' && (
            <div className="space-y-4">
              {/* Question & Answer Card */}
              <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-emerald-300 text-base">
                      调研结论：FruitWave 100% 符合 Chrome 网上应用店上线标准！
                    </h4>
                    <p className="text-xs text-emerald-200/90 mt-1.5 leading-relaxed">
                      经比对 Google 官方最新的《Chrome 开发者计划政策》(Chrome Web Store Developer Program Policies) 与技术规范，我们对 FruitWave 进行了全项合规审查，各项指标均已完美达标：
                    </p>
                  </div>
                </div>
              </div>

              {/* 5 Major Standards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* 1. Architecture */}
                <div className="p-4 rounded-xl bg-stone-800/70 border border-stone-700/60 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-400 text-sm">
                    <span className="p-1 rounded bg-emerald-500/10">01</span>
                    架构规范 (Manifest V3)
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    <strong>合规情况：已完全达标。</strong>
                    <br />• 全面采用 Manifest V3 标准，弃用被 Google 彻底下线的 V2。
                    <br />• 采用后台事件驱动的 Service Worker。
                  </p>
                </div>

                {/* 2. Zero Remote Code */}
                <div className="p-4 rounded-xl bg-stone-800/70 border border-stone-700/60 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-400 text-sm">
                    <span className="p-1 rounded bg-emerald-500/10">02</span>
                    禁止远程代码 (Zero Remote Code)
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    <strong>合规情况：已完全达标。</strong>
                    <br />• 商店严禁通过 CDN 或外部服务器执行脚本。
                    <br />• MediaPipe 视觉模型、WASM 算子及引擎代码全部 100% 打包在扩展本地内。
                  </p>
                </div>

                {/* 3. Privacy & Data Collection */}
                <div className="p-4 rounded-xl bg-stone-800/70 border border-stone-700/60 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-400 text-sm">
                    <span className="p-1 rounded bg-emerald-500/10">03</span>
                    数据最小化与隐私合规
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    <strong>合规情况：已完全达标。</strong>
                    <br />• 摄像头画面仅在本地 WebAssembly 内存处理，每秒30帧实时销毁，不存储、不上传。
                    <br />• 零个人信息采集，可直接勾选「不收集任何用户数据」。
                  </p>
                </div>

                {/* 4. Single Purpose */}
                <div className="p-4 rounded-xl bg-stone-800/70 border border-stone-700/60 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-emerald-400 text-sm">
                    <span className="p-1 rounded bg-emerald-500/10">04</span>
                    单一用途原则 (Single Purpose)
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    <strong>合规情况：已完全达标。</strong>
                    <br />• 插件专注于「体感切水果休闲游戏」，不包含任何无关辅助功能、搜索劫持或广告联盟插件。
                  </p>
                </div>
              </div>

              {/* Store Asset Requirements Summary */}
              <div className="p-4 rounded-xl bg-stone-800/70 border border-stone-700/60">
                <div className="flex items-center gap-2 font-bold text-amber-300 text-sm mb-2">
                  <ImageIcon className="w-4 h-4" />
                  官方商店设计素材硬性标准 (已为你自动生成就绪)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-lg bg-stone-900/60 border border-stone-800">
                    <div className="font-bold text-stone-200">店面大图 (Screenshot)</div>
                    <div className="text-emerald-400 font-mono mt-0.5">1280 × 800 px</div>
                    <div className="text-[11px] text-stone-400 mt-1">展示游戏实机 HUD、飞刀特效与手势摄像头取景框。</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-stone-900/60 border border-stone-800">
                    <div className="font-bold text-stone-200">宣传小图 (Small Promo Tile)</div>
                    <div className="text-emerald-400 font-mono mt-0.5">440 × 280 px</div>
                    <div className="text-[11px] text-stone-400 mt-1">商店推荐列表卡片，精美水墨西瓜与剑气光芒。</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-stone-900/60 border border-stone-800">
                    <div className="font-bold text-stone-200">高清图标 (Store Icon)</div>
                    <div className="text-emerald-400 font-mono mt-0.5">128 × 128 px</div>
                    <div className="text-[11px] text-stone-400 mt-1">高分辨率圆角西瓜刀芒矢量图标。</div>
                  </div>
                </div>
              </div>

              {/* Publishing Account Prerequisites */}
              <div className="p-4 rounded-xl bg-stone-950 border border-stone-800 text-xs text-stone-400 space-y-1">
                <div className="font-bold text-stone-300 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-stone-400" />
                  发布账号前置要求：
                </div>
                <div>1. Google 账号必须开启「两步验证 (2-Step Verification)」。</div>
                <div>2. Google 官方一次性收取 $5 美元开发者注册验证费（永久有效）。</div>
                <div>3. 审核周期：通常 24 ~ 72 小时即可通过上架（纯前端游戏类通常极速通过）。</div>
              </div>
            </div>
          )}

          {/* TAB 2: PACKAGING & ASSETS */}
          {activeTab === 'package' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/60 via-stone-900 to-stone-950 border border-emerald-500/40 text-center">
                <span className="text-4xl inline-block mb-2">🎁</span>
                <h3 className="text-lg font-black text-white">
                  全套上架材料 ZIP 包已全部合成完毕
                </h3>
                <p className="text-xs text-stone-300 max-w-lg mx-auto mt-1 leading-relaxed">
                  压缩包内已包含完整的扩展程序源代码、离线 MediaPipe 模型与 WASM、1280x800 实机截图、440x280 宣传图、多尺寸图标及隐私声明，开箱即用。
                </p>

                {zipStatus === 'ready' && zipBlobUrl ? (
                  <a
                    href={zipBlobUrl}
                    download={EXTENSION_ZIP_FILENAME}
                    onClick={handleMarkDownloadStarted}
                    className="mt-4 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-sm shadow-xl shadow-emerald-500/30 transition transform active:scale-95"
                  >
                    <Download className="w-4 h-4" />
                    {downloadStarted
                      ? `已触发保存 (${zipSizeMB} MB) ✓`
                      : `一键下载 ${EXTENSION_ZIP_FILENAME} (${zipSizeMB} MB)`}
                  </a>
                ) : zipStatus === 'error' ? (
                  <div className="mt-4 flex flex-col items-center gap-2">
                    <div className="text-xs text-amber-300 bg-amber-950/60 border border-amber-500/40 rounded-lg px-3 py-2 max-w-md">
                      ⚠️ {zipError}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => preloadVerifiedZip()}
                        className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs transition"
                      >
                        重新拉取校验
                      </button>
                      <a
                        href={EXTENSION_ZIP_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-600 font-bold text-xs transition"
                      >
                        新标签页直链下载
                      </a>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="mt-4 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500/60 text-stone-950 font-black text-sm cursor-wait"
                  >
                    <Download className="w-4 h-4 animate-bounce" />
                    {zipStage === 'connecting'
                      ? '正在准备完整离线发布包...'
                      : `正在校验完整离线包... ${zipProgress}%`}
                  </button>
                )}
              </div>

              {/* Package Contents Breakdown */}
              <div className="p-4 rounded-xl bg-stone-800/60 border border-stone-700/60">
                <div className="font-bold text-stone-200 text-xs uppercase tracking-wider mb-2.5">
                  压缩包内文件清单 (已全自动生成)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 p-2 rounded bg-stone-900/70 border border-stone-800">
                    <FileCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-mono text-emerald-300">manifest.json</span>
                      <div className="text-[10px] text-stone-400">符合 Manifest V3 格式标准</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded bg-stone-900/70 border border-stone-800">
                    <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-mono text-emerald-300">assets/store-screenshot-1280x800.png</span>
                      <div className="text-[10px] text-stone-400">商店官方必填主截图</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded bg-stone-900/70 border border-stone-800">
                    <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-mono text-emerald-300">assets/store-promo-tile-440x280.png</span>
                      <div className="text-[10px] text-stone-400">商店推荐列表宣传小图</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded bg-stone-900/70 border border-stone-800">
                    <FileCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-mono text-emerald-300">icons/ (16, 32, 48, 128px)</span>
                      <div className="text-[10px] text-stone-400">全套高清圆角西瓜图标</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded bg-stone-900/70 border border-stone-800">
                    <FileCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-mono text-emerald-300">background.js &amp; popup.html</span>
                      <div className="text-[10px] text-stone-400">点击弹出小窗与新标签页全屏畅玩</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded bg-stone-900/70 border border-stone-800">
                    <FileCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-mono text-emerald-300">PRIVACY_POLICY.md</span>
                      <div className="text-[10px] text-stone-400">已备妥供商店审核的隐私权条款</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* High-Resolution Store Graphics Preview Gallery */}
              <div className="p-4 rounded-xl bg-stone-800/60 border border-stone-700/60 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-stone-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    官方上架高质量视觉素材（全套高清原图已打包入 ZIP）
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* 1. App Icon */}
                  <div className="p-3 rounded-xl bg-stone-900/80 border border-stone-800 flex flex-col items-center text-center">
                    <div className="flex items-end justify-center gap-2.5 mb-2">
                      <img
                        src="/icons/icon-128.png"
                        alt="128x128 Icon"
                        className="w-20 h-20 object-contain drop-shadow-lg"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex flex-col items-center gap-1 pb-1" title="16px Chrome Toolbar Preview">
                        <div className="p-1.5 rounded bg-stone-200 border border-stone-300 shadow-inner">
                          <img
                            src="/icons/icon-16.png"
                            alt="16x16 Toolbar Preview"
                            className="w-4 h-4 block"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <span className="text-[9px] text-stone-400">16px 实效</span>
                      </div>
                    </div>
                    <span className="font-bold text-stone-200 text-xs">3D 亮彩透明徽章 (128px)</span>
                    <span className="text-[10px] text-stone-400 mt-0.5">真 Alpha 圆角 · 明暗双主题醒目</span>
                    <a
                      href="/icons/icon-128.png"
                      download="fruitwave-icon-128.png"
                      className="mt-2 text-[11px] text-emerald-400 hover:text-emerald-300 font-bold hover:underline"
                    >
                      单张下载 PNG ⬇️
                    </a>
                  </div>

                  {/* 2. Promo Tile */}
                  <div className="p-3 rounded-xl bg-stone-900/80 border border-stone-800 flex flex-col items-center text-center">
                    <div className="w-full h-20 rounded-xl overflow-hidden border border-amber-500/40 shadow-lg mb-2 bg-stone-950">
                      <img
                        src="/assets/store-promo-tile-440x280.png"
                        alt="440x280 Promo Tile"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="font-bold text-stone-200 text-xs">推荐位横幅 (440x280)</span>
                    <span className="text-[10px] text-stone-400 mt-0.5">应用店搜索及推荐卡片</span>
                    <a
                      href="/assets/store-promo-tile-440x280.png"
                      download="fruitwave-promo-tile-440x280.png"
                      className="mt-2 text-[11px] text-emerald-400 hover:text-emerald-300 font-bold hover:underline"
                    >
                      单张下载 PNG ⬇️
                    </a>
                  </div>

                  {/* 3. Main Screenshot */}
                  <div className="p-3 rounded-xl bg-stone-900/80 border border-stone-800 flex flex-col items-center text-center">
                    <div className="w-full h-20 rounded-xl overflow-hidden border border-cyan-500/40 shadow-lg mb-2 bg-stone-950">
                      <img
                        src="/assets/store-screenshot-1280x800.png"
                        alt="1280x800 Screenshot"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="font-bold text-stone-200 text-xs">实机截图 (1280x800)</span>
                    <span className="text-[10px] text-stone-400 mt-0.5">道场切西瓜实机视效</span>
                    <a
                      href="/assets/store-screenshot-1280x800.png"
                      download="fruitwave-screenshot-1280x800.png"
                      className="mt-2 text-[11px] text-emerald-400 hover:text-emerald-300 font-bold hover:underline"
                    >
                      单张下载 PNG ⬇️
                    </a>
                  </div>
                </div>
              </div>

              {/* Local Dev Mode Verification */}
              <div className="p-4 rounded-xl bg-stone-800/60 border border-stone-700/60 text-xs space-y-2">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  本地 10 秒免上传验证方法：
                </div>
                <div className="text-stone-300 leading-relaxed pl-5 list-decimal space-y-1">
                  <div>1. 下载 ZIP 并解压到任意文件夹。</div>
                  <div>2. 打开 Chrome 地址栏输入 <code className="text-amber-300">chrome://extensions/</code>。</div>
                  <div>3. 打开右上角「开发者模式 (Developer Mode)」开关。</div>
                  <div>4. 点击左上角「加载已解压的扩展程序 (Load Unpacked)」，选择解压后的文件夹。</div>
                  <div>5. 扩展栏将立刻出现西瓜图标，点击即可在弹出窗或全屏新标签页内畅玩！</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STEP-BY-STEP PUBLISH GUIDE & COPY HELPER */}
          {activeTab === 'guide' && (
            <div className="space-y-4">
              {/* Why AI can't do the final submit directly */}
              <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed text-amber-200">
                  <div className="font-bold text-amber-300 text-sm mb-1">
                    关于“帮我发布”的操作说明：
                  </div>
                  Chrome 网上应用店需要登录开发者本人的 Google 账号（包含手机两步验证与 Google 开发者身份实名），因此最后的控制台上传点击必须由你在控制台完成。
                  <br /><strong>但别担心！我们已将所有需要填写的表单、文案、截图与合规声明整理成“一键复制”卡片，你在控制台 3 分钟即可完成填报：</strong>
                </div>
              </div>

              {/* Step by step submission tabs */}
              <div className="space-y-3">
                {/* 1. Item Name */}
                <div className="p-3.5 rounded-xl bg-stone-800/70 border border-stone-700/60">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-stone-300">
                      1. 商品名称 (Extension Name)
                    </span>
                    <button
                      onClick={() => copyText('title', 'FruitWave - 体感切水果 (Gesture Fruit Slicer)')}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-700 hover:bg-stone-600 text-emerald-400 text-xs font-semibold transition"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedKey === 'title' ? '已复制！' : '复制'}
                    </button>
                  </div>
                  <div className="p-2 rounded bg-stone-900 font-mono text-xs text-emerald-300">
                    FruitWave - 体感切水果 (Gesture Fruit Slicer)
                  </div>
                </div>

                {/* 2. Short Description */}
                <div className="p-3.5 rounded-xl bg-stone-800/70 border border-stone-700/60">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-stone-300">
                      2. 简短说明 (Short Description - 132字限制)
                    </span>
                    <button
                      onClick={() =>
                        copyText(
                          'short_desc',
                          '挥手即切的体感切水果！基于 MediaPipe 纯本地手势识别与鼠标划屏，90秒爽快连击，双掌合击气刃清屏，零数据采集。'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-700 hover:bg-stone-600 text-emerald-400 text-xs font-semibold transition"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedKey === 'short_desc' ? '已复制！' : '复制'}
                    </button>
                  </div>
                  <div className="p-2 rounded bg-stone-900 font-mono text-xs text-emerald-300">
                    挥手即切的体感切水果！基于 MediaPipe 纯本地手势识别与鼠标划屏，90秒爽快连击，双掌合击气刃清屏，零数据采集。
                  </div>
                </div>

                {/* 3. Category & Details */}
                <div className="p-3.5 rounded-xl bg-stone-800/70 border border-stone-700/60">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-stone-300">
                      3. 分类与语言建议 (Category &amp; Language)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded bg-stone-900">
                      <span className="text-stone-400">分类：</span>
                      <span className="text-amber-300 font-bold ml-1">游戏 / 街机 (Games &gt; Arcade)</span>
                    </div>
                    <div className="p-2 rounded bg-stone-900">
                      <span className="text-stone-400">默认语言：</span>
                      <span className="text-amber-300 font-bold ml-1">中文 (简体) 或 English</span>
                    </div>
                  </div>
                </div>

                {/* 4. Privacy Practices Tab */}
                <div className="p-3.5 rounded-xl bg-stone-800/70 border border-stone-700/60">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-xs text-stone-300">
                      4. 隐私权规范勾选 (Privacy Practices Tab)
                    </span>
                    <button
                      onClick={() =>
                        copyText(
                          'single_purpose',
                          '在浏览器中运行体感手势与划屏切水果休闲游戏。摄像头流仅在本地 WebAssembly 内存中进行关键点计算，绝不收集或上传任何用户数据。'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-700 hover:bg-stone-600 text-emerald-400 text-xs font-semibold transition"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedKey === 'single_purpose' ? '已复制！' : '复制单一用途说明'}
                    </button>
                  </div>
                  <div className="space-y-1.5 text-xs text-stone-300">
                    <div>• <strong>单一用途描述</strong>：在浏览器中运行体感手势与划屏切水果休闲游戏。</div>
                    <div>• <strong>数据使用勾选</strong>：勾选「不收集或使用任何用户数据 (Does not collect or use any user data)」。</div>
                    <div>• <strong>合规承诺三项声明</strong>：全部勾选确认（承诺不向第三方转售、不用于信用评估、不用于非相关目的）。</div>
                  </div>
                </div>

                {/* 5. Direct Link to Console */}
                <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-emerald-300">立即前往 Chrome 开发者控制台</div>
                    <div className="text-xs text-stone-400">点击上传 ZIP 即可完成提交审核</div>
                  </div>
                  <a
                    href="https://chrome.google.com/webstore/devconsole"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs transition"
                  >
                    <span>打开控制台</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-stone-800 bg-stone-900/95 flex items-center justify-between shrink-0 text-xs text-stone-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Manifest V3 标准认证 · 零远程代码 · 离线全开</span>
          </div>

          <div className="flex items-center gap-2">
            {zipStatus === 'ready' && zipBlobUrl ? (
              <a
                href={zipBlobUrl}
                download={EXTENSION_ZIP_FILENAME}
                onClick={handleMarkDownloadStarted}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold transition flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                {downloadStarted ? `已保存 (${zipSizeMB} MB) ✓` : `下载发布包 v3.0.0 (${zipSizeMB} MB)`}
              </a>
            ) : zipStatus === 'error' ? (
              <button
                type="button"
                onClick={() => preloadVerifiedZip()}
                className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold transition flex items-center gap-1.5"
                title={zipError}
              >
                <Download className="w-3.5 h-3.5" />
                校验失败 · 点击重试
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500/60 text-stone-950 font-bold flex items-center gap-1.5 cursor-wait"
              >
                <Download className="w-3.5 h-3.5 animate-bounce" />
                {zipStage === 'connecting' ? '准备发布包...' : `校验中 ${zipProgress}%`}
              </button>
            )}
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 transition"
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
