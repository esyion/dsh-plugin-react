# dsh-plugin-react

DeepSeek Harness（DSH）插件脚手架：一条命令生成一个 **Vite + React 19 (TSX)** 插件工程，
构建产物自动满足 DSH Web 客户端的 ModuleLoader 加载契约。

> **兼容范围**：生成的工程声明 `engines.dsh: "^0.2.3-alpha.2 || ^0.3.0-rc.1"`。
> 从 DSH 0.2.3-alpha.2 起 Web/Desktop 客户端运行 **React 19**（不再是 18），本脚手架按 React 19
> 类型编译。在旧版 DSH 上生成的插件会被 `incompatible-version` 拒绝加载。

## 用法

本包**尚未发布到 npm**，直接从仓库运行：

```bash
pnpm dlx git+https://github.com/esyion/dsh-plugin-react.git my-widget
# 或先克隆
git clone git@github.com:esyion/dsh-plugin-react.git
node dsh-plugin-react/bin.mjs my-widget
```

生成后：

```bash
cd my-widget
pnpm install
pnpm verify        # 类型检查 + 构建 + 产物契约自检
```

装进 DSH（三选一）：

- **Desktop 应用**：设置 → 插件 → 添加插件 → 选择该目录
- **Web/CLI profile**：`dsh plugin --profile web add link:<目录>`
- **DSH 会话里**：直接让 agent 用 `install_bundle` 安装该目录

开发循环：`pnpm dev`（watch 构建）→ 打开的 DSH 页面自动热替换插件。

## Flags

```
--name <pkg>       生成的插件包名（默认 @local/<id>）
--id <pluginId>    DSH 插件行 id（默认：目录名规范化）
--title <text>     英文显示标题
--title-zh <text>  中文显示标题
--slot <name>      注册的 Client Slot（默认 conversation.composer.dock）
--force            允许写入非空目录
```

换目标 slot 时注意注册参数随 slot 类型变化：**list** 需要 `{ id, order?, label? }`，
**keyed** 需要 `{ key }`。用 `cordis_inspect`（Client → `Slots.listSubTree`）读取目标 slot 的
`registration` 字段，再改 `src/client/main.tsx`。

## 生成的工程

```
index.js            宿主半边（Node）
src/client/main.tsx 浏览器半边：React 组件 + Slot 注册
src/shared/         两半共享的常量
vite.config.ts      产物格式适配（核心）
pnpm-workspace.yaml pnpm 11 的 onlyBuiltDependencies（放行 esbuild 构建脚本）
lib/client.js       构建产物（ModuleLoader 契约）——请提交到 git
scripts/check-bundle.mjs  产物契约自检
cordis.patch.yml    插件行补丁
locale/             展示元数据（en + zh）
docs/DETAIL.md      插件管理器详情页
icon.svg            插件图标
```

## 产物契约（vite.config.ts 里已处理）

DSH 只加载这种形状的浏览器 bundle：

```js
window.__ModuleLoader__.load({
  id: "<包名>",
  factory(require) {
    /* 编译后的模块体；require("react") 由宿主共享模块表解析 */
    return { inject: ['slots'], apply(ctx) { /* ... */ } };
  },
});
```

模板的约定：

1. **CJS 单文件** `lib/client.js`，禁止动态 `import()`（DSH 的 chunk 用的是自家
   `require.async` 约定，普通 ESM chunk 不会被执行）。
2. **React 外部化**：`react` / `react/jsx-runtime` / `react-dom` / `react-dom/client` 标记 external，
   运行时 `require` 自宿主共享模块表。把 React 打进 bundle 会造成双实例、hooks 失效。
3. banner/footer 把编译产物包进懒工厂；模块体只在实际物化时执行。
4. 样式作为组件局部 React 元素渲染，卸载即移除；用 `currentColor` 和 `--dsw-alias-*` 主题变量继承宿主主题。
5. `emptyOutDir: false`：`lib/` 可以同时放宿主的 ESM 模块（`index.js` 引用它们），构建只覆盖 `client.js`。
6. `scripts/check-bundle.mjs` 在 `pnpm verify` 里自动检查以上各条。

## 不要做的事

- **不要 `require('@deepseek-ai/dsh-client-ui-primitives')` 或任何 Harness Client 包**。它们随时变化，
  组件抛错会让你的 slot 条目整块空白（控制台：`slot entry crashed in '<slot>'`）。需要控件时复制
  primitives 的 `src/*.tsx` + `*.module.css`，把类名改成你的插件前缀。
- 不要用 React 19 已移除的 API（`ReactDOM.render`、`findDOMNode`、字符串 ref、函数组件 `defaultProps`）。
- 不要在 `document.body` 上写 DOM；不要 serve 一个 HTML 页面再塞进 iframe（拿不到主题和 locale）。

## 关于 `pnpm create`

npm 的 `create-*` 约定：`pnpm create foo` 实际执行 npm 包 `create-foo` 的 bin。
本包名叫 `dsh-plugin-react`，所以推荐用 `pnpm dlx` 调用。如果你想要 `pnpm create dsh-plugin-react`
的体验，发布一个 3 行的 shim 包即可：

```json
// create-dsh-plugin-react/package.json
{ "name": "create-dsh-plugin-react", "version": "0.1.0",
  "bin": { "create-dsh-plugin-react": "index.mjs" } }
```

```js
// create-dsh-plugin-react/index.mjs
import 'dsh-plugin-react/bin.mjs'
```

（或者直接把本包改名为 `create-dsh-plugin-react`。）

## 兼容性说明

- React 共享表版本以宿主为准：DSH ≥ 0.2.3-alpha.2 提供 **React 19.3**，本模板按 `@types/react ~19.3` 编译。
- `dsh.client.inject` 只用于排序激活，不改变可用服务；模板代码只需要 `slots`，所以不再声明。
- Slot 组件会收到框架标准 props（`useTheme`、`useMediaQuery`、`useMobile` 等）；读主题用 `useTheme(selector)`。
- 修改 package.json 的 `dsh.client`/exports 后，需要重启条目或宿主才会生效；
  只改 `src/` 并重新 build 则走 HMR，无需重启。
- pnpm 11 不再读取 package.json 里的 `pnpm.onlyBuiltDependencies`，模板改用 `pnpm-workspace.yaml`；
  否则 esbuild 构建脚本被拦，`pnpm verify` 会在预安装阶段直接失败。

## License

MIT
