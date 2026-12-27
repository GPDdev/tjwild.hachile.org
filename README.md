# 同济野史

<div align="center"><img alt="Pages 构建检查" src="https://github.com/GPDdev/tjwild.hachile.org/actions/workflows/pages.yml/badge.svg"> <img alt="Code MIT" src="https://img.shields.io/badge/code-MIT-green"> <img alt="Version 1.0.0" src="https://img.shields.io/badge/version-1.0.0-blue"> <img alt="简体中文" src="https://img.shields.io/badge/language-简体中文-b4533e"></div>

同济大学民间资料站。八个栏目收录 26 篇专题长文，另有 1551 则事件条目，其中 1545 则为校园野史。全站引用 1566 份公开资料。[阅读专题野史](https://tjwild.hachile.org/lore/)

首页从四篇精选开始。你可以在[时间线](https://tjwild.hachile.org/timeline/)看校史大事，在[人物与地标索引](https://tjwild.hachile.org/entities/#li-guohao)找提到李国豪的文章，也可以直接读[学运现场](https://tjwild.hachile.org/lore/#student-action)。[有争议的记载](https://tjwild.hachile.org/lore/#disputed)单独列出，每篇保留证据说明。

[浏览检索](https://tjwild.hachile.org/archive/?era=1940s&column=student-action)支持关键词与栏目、年代、文体、置信度组合筛选。同组勾选多个标签时，符合任意一个即可。不同组的条件须同时满足。事件按条目标注年份归类，部分取自报道刊出日。专题按所跨年代归类，同一篇可列在多个年代。人物和地标的数字按提及该名称的篇目去重。

12 月 27 日新增 [1000 则校园掌故](https://tjwild.hachile.org/editions/2026-12-27/)，引用 1002 份公开资料，原文刊于 2003 至 2026 年。可以从[台风天搬到嘉定的学生](https://tjwild.hachile.org/stories/campus-2005-tai-feng-tian-ban-jia-qing-chen-wu-b6128/)读起，也可以看[国豪书院学生怎样给自己出期末考题](https://tjwild.hachile.org/stories/campus-2026-xi-nan-lou-4002-de-qi-0b87c/)。本辑按报道刊出日期编排，具体经过见正文。874 则标为正史，105 则标为较可信，21 则标为当事人回忆。

12 月 12 日新设「校刊与广播」「校务与学生参与」「学运现场」「赛道与车队」四栏。32 则掌故和 8 篇专题引用 42 份资料，包括学生编辑的报纸、1947 年的连续报道、学生车队手记和德国赛会成绩原表。专题逐段标明讲述者、出处和置信度。[本辑目录与八篇专题](https://tjwild.hachile.org/editions/2026-12-12/)

12 月 11 日新增 300 则校园掌故，逐段引用 282 份中、英、德文资料。四篇专题分别跟读交换生的课表、学生提案与答复、甜爱路宿舍传出的学生刊物，以及测量学生从架仪器到交图的经历。[本辑目录与四篇专题](https://tjwild.hachile.org/editions/2026-12-11/)

11 月 29 日新增 100 则，涵盖吴淞学生运动、李庄求学、校园生活和历届学代会提案。每篇按段列出来源，本辑共用到 99 份资料。[本辑目录](https://tjwild.hachile.org/editions/2026-11-29/)

[本地运行](#本地运行) / [公开资料](#公开资料) / [补充与勘误](#补充与勘误) / [发布](#发布) / [授权](#授权)

## 本地运行

使用 Node.js 22 或更新版本，无需安装第三方依赖。预览命令使用 Python 3。

```sh
npm test
python -m http.server 8000 --bind 127.0.0.1 --directory _site
```

打开 `http://127.0.0.1:8000/`。首页、长文、栏目、事件和来源索引均生成独立 HTML。按 Ctrl/⌘ K 查标题，回车可检索全文。长文目录在宽屏右侧，手机上可在提要下展开。明暗模式与正文字号保存在当前浏览器。页面布局参考[中大野史](https://cuhkwild.com/)。

各辑目录可同时筛选关键词和置信度。例如在[本辑搜索「嘉定 返校」](https://tjwild.hachile.org/editions/2026-12-27/?q=嘉定%20返校)，结果须同时匹配两个词。检索范围包括条目、栏目、发布者与来源标题。筛选条件保存在网址中，可直接分享。页面提供七种其他语言版本，标有机器翻译的页面请对照中文原文和出处阅读。

## 公开资料

| 路径 | 内容 |
| --- | --- |
| `content/articles.json`、`content/editions/YYYY-MM-DD.json` | 已核准公开的条目、正文、分段来源及置信度说明。按期收录的条目同时生成当期目录 |
| `content/features.json` | 专题长文、阅读题材、各段注释和讲述者、章节关联事件与证据说明 |
| `content/columns.json` | 栏目名称、简介及全部事件的栏目归属 |
| `content/sources.json` | 来源名称、发布者、原文语言和链接 |
| `scripts/catalog.mjs` | 事件资料验证、重大事件与图片署名 |
| `scripts/features.mjs` | 栏目和长文的校验、段落注号、引文回跳与关联事件 |
| `scripts/discovery.mjs` | 首页精选、卷宗、人物和地标索引、时间线与检索标签 |
| `localization/` | 八种语言的页面、语言切换和按需加载的标题索引 |
| `scripts/build.mjs` | 生成首页、全部条目、野史目录、来源页和各文章页 |
| `scripts/check.mjs` | 检查发布文件清单、链接、锚点、引文和可见范围 |
| `assets/` | 本地样式、交互、“同舟共济会”手写标识、浏览器图标和四张已授权照片 |

正文有两套独立标注。校史、野史描述内容类型；正史、较可信、当事人回忆、有争议说明材料能支持到哪一步。条目使用稳定地址，例如 [李庄电报考证](https://tjwild.hachile.org/stories/sixteen-character-telegram/)。

原有四栏为「迁校与旧址」「食住与通信」「社团与舞台」「课堂与街坊」。通信篇把学生邮局、电话亭和限时小程序放在同一条线上。新设的「校刊与广播」则从一张点播唱片追到学生广播员的换班。点击段末注号可核对原文，展开章节末尾可阅读相关事件，事件页也能返回引用它的章节。[阅读通信专题](https://tjwild.hachile.org/lore/everyday/campus-message/) / [阅读广播站专题](https://tjwild.hachile.org/lore/campus-press/record-library/)

11 月 26 日收录的六篇专题，分段标注具体讲述者或记录者、置信度与出处。可沿[校园传闻](https://tjwild.hachile.org/lore/#campus-lore)、[校政争议](https://tjwild.hachile.org/lore/#campus-governance)、[学生运动](https://tjwild.hachile.org/lore/#student-movements)三条路径选读。

## 补充与勘误

同济大学校史、精神与文化交流群 同舟共济会QQ群1101135584

请将条目名称、建议更改处和可核对的来源发送至 anontjer@outlook.com。普通公开勘误也可提交 PR。私人资料请勿贴入公开 Issue、PR 或提交历史。暂缓材料保存在维护者本地的仓库外目录。确认可公开后，另写有来源的正文，再加入公开条目文件。

## 发布

推送至 `main` 后，GitHub Actions 运行 `npm test`，将新生成的 `_site/` 作为唯一的 Pages 发布目录。PR 运行相同检查。构建只读取指定的公开内容文件并复制明确列出的资源，非公开文章会使构建失败。自定义域名为 `tjwild.hachile.org`。

## 授权

页首使用站点维护者提供的“同舟共济会”手写标识。浏览器图标保留相同的五字题字和配色。[页首原图](assets/tongzhou-gongjihui.jpg) / [浏览器图标](assets/icon.png)

站点代码采用 [MIT](LICENSE)，原创条目文字采用 [CC BY-NC-SA 4.0](content/LICENSE.md)。报道和馆藏原文保留各自权利。前三张校园照片已缩放并转为 WebP。李庄照片采用共享资源提供的 JPEG 预览图。四张照片各自沿用原许可。

| 照片及原件 | 作者 | 许可 |
| --- | --- | --- |
| [文远楼正面](https://commons.wikimedia.org/wiki/File:Wenyuan_Building_Front.jpg) | Qiu Chaofan | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [三好坞的鹅](https://commons.wikimedia.org/wiki/File:三好坞的鹅_-_panoramio.jpg) | LGN | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [冰霜覆盖的大礼堂](https://commons.wikimedia.org/wiki/File:冰霜覆盖的大礼堂_-_panoramio.jpg) | LGN | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [李庄禹王宫](https://commons.wikimedia.org/wiki/File:Lizhuang_Yuwang_Temple_(20250118093723).jpg) | N509FZ | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
