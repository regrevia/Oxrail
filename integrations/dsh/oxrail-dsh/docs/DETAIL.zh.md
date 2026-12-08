![你自己的 Chrome 让出一个标签页，页面带着编号控件回来](preview.svg)

# Oxrail 浏览器控制

MCP stdio 上四十个工具。它不启动浏览器：它向你原本就登录好的 Chrome 要一个标签页，
按字符预算读页面，按读出来的编号点击。

标签页放在名为 `Oxrail` 的可见标签组里。导航、读取、点击、关闭都只落在它自己开的页里；
指向别的标签页的请求会被明确拒绝，不会改道，所以你自己的窗口不会被碰到。

## 预算是重点

一个有 65 000 个 DOM 节点的页面，读出来是 112 个字符，而不是 65 022 个。读取会按问题
过滤、把一串几乎一样的控件折成一行、到上限就停。读取过程不点击、不输入、不导航。

控件一行一个，写成 `[12] button "Sign in"`；一整串会变成
`[0]-[39] button "Item 0" .. "Item 39" (40 controls, one line)`，区间里每个编号都能用。

## 工具

| 工具              | 作用                                                                     |
| ----------------- | ------------------------------------------------------------------------ |
| `browser_open`    | 向 Chrome 要一个标签页打开 URL。`transport: owned` 另起一个独立浏览器。   |
| `browser_view`    | 读当前页；`mode` 可收窄成 `links` 或 `forms`。                            |
| `browser_read`    | 只读需要的：`article`、`map`、`query` 或 `changed`。                      |
| `browser_find`    | 找一个控件或一段话，不用先读整页。                                        |
| `browser_extract` | 按一条 CSS 选择器把行取回来。                                             |
| `browser_look`    | 把画布或图表读成色块网格，不花图片 token。                                |
| `browser_click`   | 按 `ref` 或按文字点一个控件。                                             |
| `browser_type`    | 往输入框里打字，可直接提交。                                              |
| `browser_key`     | 按一个键。                                                                |
| `browser_scroll`  | 滚动，懒加载的列表靠它出来。                                              |
| `browser_wait`    | 等文字出现、等文字消失、等地址变化，或等页面静止。                        |
| `browser_nav`     | 打开、后退、前进、刷新。                                                  |
| `browser_shot`    | 存一张截图并给出路径。                                                    |
| `browser_state`   | 报告是否有标签页开着，以及多久后放开。                                    |
| `browser_login`   | 报告当前 profile 下存着的登录态。                                         |
| `browser_close`   | 放开标签页；你的 Chrome 照常开着。                                        |

`browser_do`、`browser_hover`、`browser_check`、`browser_select`、`browser_drag`、
`browser_upload`、`browser_grab`、`browser_eval`、`browser_tabs`、`browser_cookie`、
`browser_clipboard`、`browser_console`、`browser_network`、`browser_failed`、
`browser_downloads`、`browser_media`、`browser_pdf`、`browser_prepare`、`browser_mode`、
`browser_ask`、`browser_review`、`browser_review_verdict`、`browser_resume` 用法见包内
`docs/DETAIL.md`。

## 设置

`OXRAIL_BROWSER_TRANSPORT` —— `attach`（默认）向你的 Chrome 借一个标签页；`owned`
另起一个带自己 profile 的独立浏览器。

`OXRAIL_BROWSER_IDLE_MS` —— 标签页放开前的空闲时间，60 000 到 900 000。本包设成
900 000，长页面不会在两次调用之间被收走。

## 依赖

MCP 服务器和 Chrome 扩展都在包里：`runtime/mcp.mjs` 与 `chrome-extension/`。tarball
以外的任何东西都不需要，安装时不跑构建。如果 Chrome 拒绝自动接收扩展，第一次调用会
把交给 Chrome 的那一条命令直接打出来。
