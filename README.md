# dsh-plugin-react

DeepSeek Harness（DSH）插件脚手架：一条命令生成一个 **Vite + React (TSX)** 插件工程，
构建产物自动满足 DSH Web 客户端的 ModuleLoader 加载契约。

## 用法

```bash
pnpm dlx dsh-plugin-react my-widget
# 或
npm exec --yes -- dsh-plugin-react my-widget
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

## 生成的工程

```
index.js            宿主半边（Node）
src/client/main.tsx 浏览器半边：React 组件 + Slot 注册
src/shared/         两半共享的常量
vite.config.ts      产物格式适配（核心）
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
2. **React 外部化**：`react` / `react-dom` / `react/jsx-runtime` 标记 external，
   运行时 `require` 自宿主共享模块表；把 React 打进 bundle 会造成双实例、hooks 失效。
3. banner/footer 把编译产物包进懒工厂；模块体只在实际物化时执行。
4. 样式作为组件局部 React 元素渲染，卸载即移除；用 `currentColor` 继承宿主主题。
5. `scripts/check-bundle.mjs` 在 `pnpm verify` 里自动检查以上各条。

## 关于 `pnpm create`

npm 的 `create-*` 约定：`pnpm create foo` 实际执行 npm 包 `create-foo` 的 bin。
本包名叫 `dsh-plugin-react`，所以推荐用 `pnpm dlx dsh-plugin-react` 调用。
如果你想要 `pnpm create dsh-plugin-react` 的体验，发布一个 3 行的 shim 包即可：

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

- React 共享表版本以宿主为准：本模板按 **React 18** 的 API 编写
  （宿主内置客户端使用 react ^18.2）。不要使用 React 19 专有 API。
- 生成插件 `dsh.client` 声明里 `inject` 了 `@deepseek-ai/dsh-client-ui-conversation`
  （`conversation.composer.dock` slot 的宿主）。换目标 slot 时记得同步调整。
- 修改 package.json 的 `dsh.client`/exports 后，需要重启条目或宿主才会生效；
  只改 `src/` 并重新 build 则走 HMR，无需重启。

## License

MIT + NO CLAUDE License (MITNC-1.0)
