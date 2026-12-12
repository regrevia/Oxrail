# Oxrail-dsh

让 agent 直接操作你原本就登录好的 Chrome。

```bash
dsh plugin --profile desktop add oxrail-dsh   # 桌面版
dsh plugin --profile web add oxrail-dsh       # dsh web
npx oxrail-mcp                                # 同一个服务器，不装插件
```

不开第二个浏览器，不复制 profile，不用导 cookie：它向 Chrome 要一个标签页，放在名为 `Oxrail` 的可见标签组里，按字符预算读页面，按读出来的编号点击。四十个工具，装完即用。

## 对你的 Chrome 做什么

在你调用工具之前什么都不做。第一次调用时，它在一个名为 `Oxrail` 的可见标签组里开一个自己的标签页，之后每次都复用这个页。它不碰不是它开的标签页：导航、读取、点击、输入、关闭都只落在自己的页里，对别的页的请求会被明确拒绝，不会改道过去。

标签页通过 Oxrail 扩展打开。扩展没连上时，工具会直接说明并给出修法，而不是悄悄再开一个空浏览器。

## 预算是重点

一个有 65 000 个 DOM 节点的页面，读出来是 112 个字符，而不是 65 022 个。读取会按问题过滤、把一串几乎一样的控件折成一行、到上限就停。读取过程不点击、不输入、不导航。

控件一行一个，写成 `[12] button "Sign in"`；一整串会变成 `[0]-[39] button "Item 0" .. "Item 39" (40 controls, one line)`，区间里每个编号都能用。

## 工具

MCP 上四十个工具，挂成 `oxrail` 服务器。常用的这些：

| 工具              | 作用                                           |
| ----------------- | ---------------------------------------------- |
| `browser_open`    | 向 Chrome 要一个标签页打开 URL，返回读到的内容 |
| `browser_view`    | 把当前页读成带编号控件的文本                   |
| `browser_read`    | 读正文、读结构图，或按问题取相关段落           |
| `browser_find`    | 找一个控件或一段话，不用先读整页               |
| `browser_extract` | 按一条 CSS 选择器把行取回来                    |
| `browser_click`   | 按编号点一个控件                               |
| `browser_type`    | 往输入框里打字，可直接回车提交                 |
| `browser_hover`   | 打开一个只有悬停才展开的菜单                   |
| `browser_select`  | 在下拉里选一项                                 |
| `browser_drag`    | 把一个东西拖到另一个上                         |
| `browser_upload`  | 给文件输入框塞文件，不弹选择框                 |
| `browser_check`   | 把勾选框或开关设成想要的状态                   |
| `browser_do`      | 一整串动作一次调用跑完                         |
| `browser_wait`    | 等文字出现、等文字消失、等地址或等页面静止     |
| `browser_scroll`  | 按像素滚动，懒加载的列表靠它出来               |
| `browser_look`    | 把画布或图表读成色块网格，不花图片 token       |
| `browser_grab`    | 把页面上的图存下来                             |
| `browser_shot`    | 存一张截图并给出路径                           |
| `browser_pdf`     | 把页面打印成 PDF                               |
| `browser_console` | 页面自己打了什么日志                           |
| `browser_network` | 页面发了哪些请求、什么状态码                   |
| `browser_eval`    | 跑一句表达式，取读取看不见的事实               |
| `browser_cookie`  | 读、写或清 cookie                              |
| `browser_tabs`    | 列出、切换或关掉标签页                         |
| `browser_state`   | 报告当前通道、标签页和空闲时钟                 |
| `browser_close`   | 放开这个标签页，你的 Chrome 照常开着           |

## 前提

- Oxrail 仓库已构建：`pnpm build`。服务入口是其中的 `dist/browser-control/mcp.mjs`。
- Google Chrome。
- 别的都不用。启动时服务器自己把扩展交给 Chrome：打包扩展，往 Chrome profile 写 `External Extensions/mjghldhbchillpfmfaghaiagmlgpijok.json`，再从本机回环桥把压缩包发出去，Chrome 无需点击即装上。这个文件只在 Chrome 启动时读，所以 Chrome 要重启一次。profile 不可写时（macOS 上日常用的 Chrome 通常如此）它会打印写这个文件的命令；只有这一步也走不通，才退回从 `~/.oxrail/browser-control/extension` 点「加载已解压的扩展程序」。

patch 会自己找到仓库：从包在 profile 里的位置开始往上走，直到看见 `dist/browser-control/mcp.mjs`；找不到再退到 Host 的工作目录。仓库完全在别处时，在 patch 的 `env` 里设 `OXRAIL_ROOT`。

## 设置

| 变量                       | 默认     | 含义                                                       |
| -------------------------- | -------- | ---------------------------------------------------------- |
| `OXRAIL_BROWSER_IDLE_MS`   | `300000` | 空闲标签页存活多久后关闭（60000–900000）                   |
| `OXRAIL_BROWSER_TRANSPORT` | `attach` | `attach` 经扩展使用你的 Chrome；`owned` 另起一个独立浏览器 |

## 不做的事

它不是 Computer Use provider，不是它的回退，也看不到 Hook。它只驱动自己的标签页，从不回放原生指针或键盘动作。

## 同一套里的其余部分

四个插件是一起用的，一次装上：

```bash
dsh plugin --profile desktop add dsh-regrevia   # 桌面端
dsh plugin --profile web add dsh-regrevia       # dsh web
```

装上会带 `envoy-dsh`（视频、PDF、要登录的页面读成可定位材料）、`dsh-unlag`（改完插件直接生效）、`dsh-inner-browser-use`（App 里一个页签，不开另一个浏览器窗口），再加这个包。每个也都能单独装。

这里发布的全部插件与各自的安装行：<https://regrevia.com/plugins/>

## 许可

Apache-2.0，见 [LICENSE](LICENSE)。
