# AGENT.md

本文件为 AI 编码代理提供本仓库的开发指引。修改项目规范时请同步维护本文件。

## 项目概览

- 网址导航静态站点，基于 Astro 5 + Tailwind CSS 4（Vite 插件）+ TypeScript（strict），包管理器为 pnpm。
- 默认零 JS 输出，仅搜索、筛选、主题切换、侧边栏等交互使用客户端脚本。
- 站点数据、文章与页面全部在构建期生成，最终静态产物位于 `dist/`。
- 界面语言与内容均为中文（`<html lang="zh-CN">`）。

## 常用命令

```bash
pnpm install   # 安装依赖
pnpm dev       # 子集化字体/图标后启动 Astro 开发服务器
pnpm build     # 子集化字体/图标后构建静态站点到 dist/
pnpm preview   # 本地预览 dist/
pnpm subset    # 仅执行字体与 FontAwesome 图标子集化
pnpm check     # Astro / TypeScript 类型检查
```

- 仓库没有 lint 或测试脚本；改动后至少运行 `pnpm check`，涉及样式或数据时再运行 `pnpm build` 验证。
- `dev` 与 `build` 会先执行 `scripts/subset-fonts.mjs`：扫描 `src/` 与 `data/` 中实际出现的字符和图标，生成 `public/fonts/*.woff2`、`src/styles/fonts.css`、`src/styles/icons.css`。
- 首次子集化需要联网从 CDN 下载 Noto Sans SC 源字体，缓存位于 `.cache/fonts/`。

## 目录与职责

- `data/config.json`：站点名称/描述/作者、导航菜单（`nav`）、搜索标签与引擎（`heroTabs`）、页脚链接与友情链接。
- `data/sites.yaml`：分组（`groups`）与分类（`sections`）定义，`group.sections` 引用 section 的 `id`。
- `data/links.json`：以 section `id` 为键的站点条目列表，条目可选 `target`（默认 `_blank`）。
- `data/pages.yaml`：分类页面定义（`slug`、`title`、`description`、`icon` 与引用的 `sections`），由 `src/pages/[slug].astro` 生成对应页面。
- `src/content/posts/*.md`：文章 Markdown，frontmatter 由 `src/content.config.ts` 约束（`title`、`description`、`date`、`tags`）。
- `src/pages/`：`index.astro`（首页与交互脚本）、`about.astro`、`posts/index.astro`、`posts/[slug].astro`、`[slug].astro`（分类页面模板，侧边栏展示当前页面目录）。
- `src/layouts/Base.astro`：HTML 外壳、主题初始化内联脚本（18:00–06:00 自动暗色，手动选择存于 `localStorage` 的 `yunli-theme`）。
- `src/components/`：`Header`、`Sidebar`、`Hero`、`Section`、`SiteCard`、`FriendLinks`、`FloatingActions`。
- `src/lib/data.ts`：构建期读取 `data/` 的类型与函数（`getConfig`、`getSites`、`getLinks`、`getPages`、`getSectionsWithLinks`、`iconClass`、`formatDate`）。
- `src/lib/ui.ts`：客户端 UI 初始化（主题切换、侧边栏、悬浮按钮）。
- `src/styles/global.css`：Tailwind 入口、暗色变体、主题色变量与自定义工具类。
- `astro.config.mjs`：站点地址 `site`、HTML 压缩、内联样式与 Tailwind 插件配置。

## 约定与注意事项

- 自动生成的文件不要手动修改：`src/styles/fonts.css`、`src/styles/icons.css`、`public/fonts/`、`.astro/`、`dist/`、`.cache/`。
- `data/` 文件在模块加载时通过 `fs` 读取并缓存；修改数据后若开发服务器未刷新，请重启 `pnpm dev`。
- 图标使用 FontAwesome Free：在 `icon` / `brand` 字段中填写图标名，或在模板中写 `fa-solid fa-*` 类名；新增图标或汉字后需重新执行 `pnpm subset`（`dev`/`build` 会自动执行）。
- `getSectionsWithLinks()` 会过滤掉没有条目的分类与分组；修改 `sites.yaml` 的引用关系后请检查首页展示。
- 样式优先复用 `global.css` 中的语义色 token（`bg-page`、`bg-card`、`text-ink`、`text-muted`、`border-line`、`bg-brand` 等）与现有 Tailwind 写法，避免硬编码颜色。
- 暗色模式通过 `data-theme="dark"` 属性与 `@custom-variant dark` 实现，不要改用媒体查询或 Tailwind 默认暗色策略。
- 项目使用相对路径导入（如 `../lib/data`），未配置路径别名；TypeScript 为 strict 模式。
- 链接打开方式由 `data/config.json` 的全局 `target` 与条目级 `target` 控制（未设置时回退为 `_self`），模板统一通过 `getLinkTarget` / `getLinkRel` 读取；`target="_blank"` 时自动添加 `rel="noopener noreferrer"`；搜索框提交通过 `window.open(..., '_blank', 'noopener')`。
- 现有交互逻辑直接写在页面的 `<script>` 或 `src/lib/ui.ts` 中，新增交互应保持轻量、静态优先，避免引入不必要的框架或运行时依赖。
- 部署时执行 `pnpm build` 后将 `dist/` 发布到任意静态托管平台，站点地址在 `astro.config.mjs` 的 `site` 字段中设置。
