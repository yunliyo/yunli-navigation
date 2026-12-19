# 网址导航

一个轻巧、干净、响应式的网址导航，基于 Astro + TailwindCSS 构建，收录科研办公、开发设计、悠闲娱乐等常用站点。

## 特性

- 响应式设计，适配手机 / 平板 / 电脑
- 默认零 JS，静态输出，打包体积小巧
- 字体与 FontAwesome 图标按源码实际用到的字符做子集化，按需加载
- 根据时间自动切换暗夜模式，也可手动切换并记住选择
- 无第三方统计与追踪

## 技术栈

- [Astro](https://astro.build) + [TailwindCSS](https://tailwindcss.com) + TypeScript
- 包管理工具：pnpm
- 站点分组用 YAML（`data/sites.yaml`），链接数据用 JSON（`data/links.json`、`data/config.json`），文章用 Markdown（`src/content/posts/`）
- 图标：FontAwesome 离线子集

## 快速开始

需要 Node.js 18+（推荐 20+）与 pnpm。

```bash
pnpm install
pnpm dev      # 启动开发服务器
pnpm build    # 构建静态站点到 dist/
pnpm preview  # 本地预览构建结果
pnpm subset   # 仅执行字体/图标子集化
pnpm check    # Astro 类型检查
```

> `dev` 与 `build` 会先运行 `scripts/subset-fonts.mjs`，扫描 `src/`、`data/` 中用到的字符与图标，生成 `public/fonts/` 下的字体文件。首次运行需要联网下载 Noto Sans SC 源字体，缓存位于 `.cache/fonts/`。

## 自定义内容

| 文件 | 说明 |
| --- | --- |
| `data/config.json` | 站点名称/描述/作者、链接打开方式 `target`、导航、搜索框引擎、页脚与友情链接 |
| `data/sites.yaml` | 分组（`groups`）与分类（`sections`）定义 |
| `data/links.json` | 各分类下的站点条目，键名对应 `sections` 的 `id`，支持可选 `target`（默认 `_blank`） |
| `data/pages.yaml` | 分类页面定义，由 `src/pages/[slug].astro` 动态生成 |
| `src/content/posts/` | 文章 Markdown，支持 `title`、`description`、`date`、`tags` |
| `src/styles/fonts.css` | 字体声明，子集化后自动生成，勿手改 |
| `src/styles/icons.css` | 图标声明，子集化后自动生成，勿手改 |

## 部署

执行 `pnpm build` 后将 `dist/` 部署到任意静态托管平台（Cloudflare Pages、Vercel、GitHub Pages、Nginx 等）。站点地址在 `astro.config.mjs` 的 `site` 字段中配置。

![预览](./preview.png)

## 开源许可

MIT License
