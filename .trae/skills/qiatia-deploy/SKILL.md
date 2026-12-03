---
name: "qiatia-deploy"
description: "Builds and publishes the QiaTia home-page (Preact + Vite) to qiatia.traesite.cn and GitHub Pages, then verifies live assets. Invoke when asked to deploy/release/publish this site."
---

# QiaTia home-page 发布流程

把 `/workspace`（GitHub 仓库 `QiaTia/home-page`，Preact + Vite 8）的改动发布到两个线上环境：

- Traesite 静态站：`https://qiatia.traesite.cn`（Site ID `37k9cbzutygwlcspgdd`）
- GitHub Pages：`https://qiatia.github.io/home-page/`

两个环境构建 base 不同，必须分别构建，不能复用同一份 `dist`。

## 适用场景

- 用户说「发布 / 部署到 qiatia.traesite.cn」「同步 GitHub Pages」「上线这个改动」。
- 只做构建、只做本地预览时不使用本 Skill。

## 0. 前置检查

```bash
cd /workspace
git status -sb
git log --oneline -2
ls -d node_modules >/dev/null 2>&1 || pnpm install --frozen-lockfile
```

- 环境可能在两次会话之间重置 `node_modules`，缺失时先执行 `pnpm install --frozen-lockfile`。
- 若工作区仍有未提交改动，需要先提交（见第 3 步；Traesite 部署本身只依赖 `dist`）。
- 类型检查基线：`npx tsc --noEmit | grep -v "map.tsx"`，`map.tsx` 的 AMap 类型报错是历史遗留，不作为阻塞。

## 1. 发布 Traesite

```bash
# 1.1 构建（base 必须为 /）
npx vite build --base=/

# 1.2 校验站点身份
sh "/data/user/plugins/trae-remote-official/deployment/0.0.43/skills/deployment/scripts/trae-deploy" \
  sites get --site-id 37k9cbzutygwlcspgdd

# 1.3 确认没有进行中的部署（status=9 表示成功）
sh "/data/user/plugins/trae-remote-official/deployment/0.0.43/skills/deployment/scripts/trae-deploy" \
  deployments list --site-id 37k9cbzutygwlcspgdd

# 1.4 准备临时上传目录（不要污染工作区）
source_dir="$(mktemp -d "${TMPDIR:-/tmp}/trae-deploy.XXXXXX")"
mkdir -p "$source_dir/public"
cp -R dist/. "$source_dir/public/"
echo '{}' > "$source_dir/execution-config.json"

# 1.5 创建部署
sh "/data/user/plugins/trae-remote-official/deployment/0.0.43/skills/deployment/scripts/trae-deploy" \
  deployments create \
  --site-id 37k9cbzutygwlcspgdd \
  --title "<本次改动标题>" \
  --description "源码 /workspace（tia-home）。<本次改动说明>。重建静态产物发布。" \
  --type static-web \
  --source-dir "$source_dir" \
  --execution-config "$source_dir/execution-config.json" \
  --app-tags 101,123,289

# 1.6 等待终态（status=9 成功）
sh "/data/user/plugins/trae-remote-official/deployment/0.0.43/skills/deployment/scripts/trae-deploy" \
  deployments wait --deployment-id <deployment_id>
```

要点：

- 静态限制：≤99 个文件、≤50 MiB。当前 `dist` 约 8.7 MB / 78 个文件，正常。
- `--app-tags` 分类：101 教育、123 效率工具、289 开发技术（个人站按实际内容选择）。
- 部署成功后必须调用一次 `show_deployment_card`（sites 数组包含 site_id/name/url/visibility），卡片失败不重试、保留部署成功结论。
- Site 可见性为 `public`（所有人可见）。

## 2. 同步 GitHub Pages

```bash
# 2.1 用默认 base 重新构建（vite.config.ts 中 base=/home-page/）
npx vite build

# 2.2 确认改动已提交（若为 agent 分支，合并到 main 后推送）
git status --short
git checkout main
git merge --ff-only <当前分支>
git push origin main

# 2.3 轮询新入口，直到 200（Pages 构建通常 20–60 秒）
entry=$(basename $(ls dist/assets/entry-*.js | head -1))
for i in 1 2 3 4 5 6 7; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "https://qiatia.github.io/home-page/assets/$entry")
  echo "try $i: $code"
  [ "$code" = "200" ] && break
  sleep 20
done
```

注意：

- **不要**把 Traesite 的 `--base=/` 产物推给 Pages，反之亦然；每次切换环境都要重新构建。
- `dist` 不提交（仅源码与 `public/` 资源入库）。
- 直接推送 `main` 即触发 Pages 发布；不要强推。

## 3. 线上校验

```bash
for base in "https://qiatia.traesite.cn" "https://qiatia.github.io/home-page"; do
  echo "== $base"
  curl -s -o /dev/null -w "root=%{http_code}\n" "$base/"
  # 从页面 HTML 中取出本环境实际入口
  curl -s "$base/" | grep -o 'assets/entry-[^"]*\.js' | head -1
done
```

- 两站入口 JS 与共享 chunk（如 `assets/i18n-*.js`、`assets/hooks-*.js`）都应返回 200。
- 需要交互验证时，用 Browser 工具打开：
  - Traesite：`https://qiatia.traesite.cn/#/webitem`
  - Pages：`https://qiatia.github.io/home-page/#/webitem`
  - 检查导航/工具列表/页脚、`document.title`、`<html lang>`、刷新后语言持久化。
- 若用户仍看到旧版本：提示强制刷新（Ctrl/Cmd+Shift+R）或等 Service Worker 自动更新。

## 常见问题

| 现象 | 处理 |
|---|---|
| `vite build` 报找不到 `vite` / `preact` | `node_modules` 被重置，执行 `pnpm install --frozen-lockfile` |
| 旧页面加载 `assets/xxx.js` 404 | PWA 已启用 `skipWaiting` + `controllerchange` 自动刷新；确认新入口已 200 |
| Traesite 打开是旧版 | 确认构建用了 `--base=/` 且部署 status=9；强刷页面 |
| Pages 入口一直 404 | 等待 60–120 秒；确认提交确实推到 `main` 且构建完成 |
| 部署 `SERVICE_993511` | 与本站无关（API 站环境变量命名限制）；静态站发布不需要环境变量 |

## 完成标准

1. Traesite 部署 `status=9`，入口与共享 chunk 均 200。
2. GitHub Pages 新入口 200，`main` 已包含本次提交。
3. 给出两站地址、部署 ID、提交哈希、可见性，并说明已做的线上校验。
