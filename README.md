# dsh-mic-dictation

DeepSeek Harness 原生客户端插件：在 Web 提问栏的 **Full access 左侧** 插入一个麦克风按钮，点一下直接说话，识别文字写进提问框。

- 浏览器原生 `SpeechRecognition`，中文识别（`zh-CN`）
- 无需外部 API Key
- 纯客户端插件：host 半是空 `apply`，浏览器半通过 `dsh.client` 清单发货
- 用 `MutationObserver` 盯住 DSH 的 React DOM，把按钮稳定地放在 Full access（访问模式）按钮左边

## 目录

```text
dsh-mic-dictation/
├── package.json        # 插件清单 + dsh.client / dsh.bundle 声明
├── cordis.patch.yml    # bundle patch：把本插件插入 web profile
├── lib/
│   ├── index.js        # host half（空 apply）
│   ├── index.d.ts
│   ├── client.js       # 浏览器 half（lazy-CJS factory bundle）
│   └── client.d.ts
├── README.md
└── LICENSE
```

## 安装到自己的 DeepSeek Harness

先发布到 npm 或 GitHub，然后用户在自己的终端里执行：

```bash
# 从 npm 安装
dsh plugin --profile web add dsh-mic-dictation

# 或从 GitHub 安装（pnpm 会直接安装该仓库）
dsh plugin --profile web add github:你的用户名/dsh-mic-dictation
```

重启 Web：

```bash
dsh web
```

刷新页面后，首次点麦克风并允许浏览器使用麦克风即可。

> 说明：当前 DSH 版本的「插件市场」是**只读清单**（设置 → 插件列表）；安装入口是 `dsh plugin --profile web add ...`。等官方市场 UI 上线后，只要这个包发布在 npm/GitHub，就能被市场检索到。

## 发布到 GitHub / npm

### GitHub

1. 把这个目录推到新仓库。
2. 用户安装：`dsh plugin --profile web add github:OWNER/dsh-mic-dictation`。
3. 仓库里必须保留 `cordis.patch.yml`、`lib/client.js` 和 `package.json`；它们是发布内容，不是构建产物。

### npm

```bash
npm login
npm publish --access public
```

之后用户直接 `dsh plugin --profile web add dsh-mic-dictation`。

## 工作原理

1. `cordis.patch.yml` 把 `dsh-mic-dictation` 作为一个 Loader entry 插进 profile。
2. host 扫描该 entry，读到 `package.json` 的 `dsh.client` 声明，把 `exports["./client"]`（`lib/client.js`）作为客户端 bundle 提供给浏览器。
3. 浏览器用 `window.__ModuleLoader__.load({ id, factory })` 注册这个 lazy-CJS 模块。
4. `apply(ctx)` 在页面启动后挂载一个 DOM controller，找到 `[data-composer-card]` 里的 Full access / 访问模式按钮，把麦克风按钮插到它前面。
5. 语音识别结果通过原生 value setter + `input` 事件写入 textarea，React 正常接管草稿。

## 限制

- 需要 Chrome / Edge / Safari（`SpeechRecognition` / `webkitSpeechRecognition`）。
- 需要页面运行在 localhost / 127.0.0.1（浏览器的安全上下文要求）。
- Chrome 的语音识别依赖 Google 语音服务，需要联网。
- 如果 DSH 前端升级改变了 `data-composer-card` 或访问模式按钮的 `aria-label`，需要同步调整 `lib/client.js` 里的选择器。
