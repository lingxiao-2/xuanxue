# 玄澈每日簿 · 部署与安装

这是一个纯前端的网页应用（PWA）：没有服务器、没有账号，所有档案和记录只存在你自己手机的浏览器里。
部署只是把打包好的网页放到一个能访问的网址上；装到手机主屏幕后，断网也能打开。

---

## 一、选哪种部署

| | GitHub Pages | Vercel |
|---|---|---|
| 费用 | 免费 | 免费（个人用） |
| 需要做的 | 仓库里已经配好自动发布，只要在设置里点一下 | 用 GitHub 登录 Vercel，导入仓库 |
| 网址 | `https://lingxiao-2.github.io/xuanxue/` | `https://xxx.vercel.app` |
| 国内访问 | 能打开，有时慢 | `vercel.app` 在国内多数网络打不开，要自己绑域名 |

**建议用 GitHub Pages。** 网速慢只影响第一次打开和更新；装到主屏幕以后，页面都缓存在手机里，平时打开不走网络。

> 注意：仓库是公开的，发布出去的网址任何人都能打开。别人打开看到的是一个空白的新应用，**看不到你手机里的记录**，因为数据只存在你自己的浏览器里。
> 但代码里「我」的默认出生信息（`src/lib/profile.ts` 的 `defaultMe`）和测试用的命盘导出文件（`src/lib/parsers/__tests__/fixtures/`）是跟着仓库公开的。介意的话可以把仓库改成私有（GitHub Pages 私有仓库需要付费账号），或者把默认值清空、第一次打开时自己填。

---

## 二、GitHub Pages（推荐）

仓库里已经有 `.github/workflows/pages.yml`：每次 `main` 分支有新代码，GitHub 会自动跑测试、打包、发布。

1. **把开发分支合并到 `main`**
   打开仓库 → **Pull requests** → **New pull request** → base 选 `main`，compare 选 `claude/xuanche-chart-import-fortune-tpqc82` → **Create pull request** → **Merge pull request**。
2. **打开 Pages**
   仓库 → **Settings** → 左边 **Pages** → **Build and deployment** 下的 **Source** 选 **GitHub Actions**。
3. **等它发布**
   仓库 → **Actions**，看到 “Deploy to GitHub Pages” 变成绿色对勾（大约 1–2 分钟）。
   第一次如果是在第 2 步之前跑的、失败了，进去点 **Re-run all jobs** 就行。
4. 打开 `https://lingxiao-2.github.io/xuanxue/`。

以后改了代码、合进 `main`，会自动重新发布。

---

## 三、Vercel（备选）

1. 打开 vercel.com，用 GitHub 账号登录。
2. **Add New… → Project**，选 `xuanxue` 仓库 → **Import**。
3. Framework 会自动识别成 **Vite**，构建命令 `npm run build`、输出目录 `dist` 都不用改。**不要**设置 `BASE` 环境变量（Vercel 部署在根路径）。
4. **Deploy**。完成后给出 `xxx.vercel.app` 网址。
5. 国内要能稳定打开，需要在 **Settings → Domains** 绑一个自己的域名。

---

## 四、添加到手机主屏幕

> **先添加到主屏幕，再开始记录。**
> iPhone 上，「Safari 里打开的网页」和「主屏幕上的图标」是两份分开的存储，在 Safari 里记的东西不会出现在主屏幕的应用里。

### iPhone / iPad

1. 用 **Safari** 打开网址（第一次打开等它完整加载出来）。
2. 点底部中间的 **分享** 按钮（方框加一个向上的箭头）。
3. 往下滑，点 **添加到主屏幕**。
4. 名字默认是「玄澈每日簿」，点右上角 **添加**。
5. 以后从主屏幕的图标打开：全屏显示，没有地址栏，断网也能用。

### 安卓

1. 用 **Chrome** 或 **Edge** 打开网址。
2. 点右上角 **⋮** → **添加到主屏幕** 或 **安装应用**（不同版本叫法不同）→ **安装**。
3. 华为、小米等手机自带浏览器有时只会加一个书签，不能离线；遇到这种情况换 Chrome / Edge。

---

## 五、数据与备份

- 所有档案、占卜记录、攒钱、打卡、饮食、心情都只存在这台手机上，不上传。
- **删除主屏幕图标、清除浏览器数据，记录会一起没掉。**
- 定期在 **我的 → 数据 → 导出备份** 存一个 JSON 文件（发给自己微信 / 存到网盘都行）。
- **换手机**：旧手机导出备份 → 把文件传到新手机 → 新手机先添加到主屏幕 → **我的 → 导入备份**。

---

## 六、更新

发布新版本后什么都不用做：每次打开或切回应用，它会自己检查新版本，下载好就自动刷新成新版（正在打字时不打断，等你离开应用再换）。
「我的」页面最下面能看到当前版本号（构建时间）。

---

## 七、常见问题

- **打开是白屏**：第一次打开需要联网把页面下载完整。网络不好时多等一会儿或刷新；GitHub Pages 偶尔慢，换个网络（比如从 Wi‑Fi 换成流量）再试。
- **大字不是宋体**：标题字体从 Google Fonts 加载，国内经常连不上，这时自动用手机自带的宋体，不影响使用。
- **更新了却没变**：要联网才能检查新版本；切出去再切回来等几秒。还不行就完全关掉再打开。

---

## 八、自己在电脑上跑

需要 Node.js 22 以上。

```bash
npm install
npm run dev        # 开发预览，终端会给出本机网址
npm test           # 跑单元测试
npm run build      # 打包到 dist/
BASE=/xuanxue/ npm run build   # 部署在子路径（GitHub Pages）时这样打包
npm run preview    # 预览打包结果
```
