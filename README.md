<p align="center">
    <img src="docs/images/logo.png" width="104" height="104" alt="xhtmlToJson">
</p>

<h1 align="center"><a href="https://github.com/oi-contrib/xhtmlToJson">xhtmlToJson</a></h1>

<p align="center"><strong>把一段 xhtml 模板字符串，解析成一棵可以按数组下标自由穿行的树。</strong></p>

<p align="center">
    <a href="https://www.npmjs.com/package/xhtml-to-json">
        <img src="https://img.shields.io/npm/v/xhtml-to-json.svg" alt="npm">
    </a>
    <a href="https://zxl20070701.github.io/toolbox/#/npm-download?packages=xhtml-to-json&interval=7">
        <img src="https://img.shields.io/npm/dm/xhtml-to-json.svg" alt="downloads">
    </a>
    <a href="https://github.com/oi-contrib/xhtmlToJson">
        <img alt="GitHub repo stars" src="https://img.shields.io/github/stars/oi-contrib/xhtmlToJson?style=social">
    </a>
    <img src="https://img.shields.io/badge/gzip-2.4KB-0f766e" alt="size">
    <img src="https://img.shields.io/badge/dependencies-0-0f766e" alt="dependencies">
</p>

![xhtmlToJson：把 xhtml 模板变成可以自由遍历的树](docs/images/docs.png)

## 为什么需要它

要分析模板、要写模板引擎，第一件事都是「先把字符串拆成结构」。

浏览器里有 `DOMParser`，但它跑不进 Node；为了解析一段模板去引入 jsdom，又太重。

xhtmlToJson 只做一件事：**把字符串变成树**。零依赖、纯字符串处理、Node 与浏览器通用，压缩后约 2.4KB。

- **模板静态分析**：扫出用了哪些标签、哪些属性、有没有漏掉闭合
- **轻量模板引擎**：把 `z-if`、`z-for` 这类指令挂在结点上，渲染逻辑自己写
- **存量 HTML 清洗**：按结构做校验、抽取、替换
- **教学演示**：讲 DOM 树、讲父子兄弟关系，随手跑一段就能看到结果

## 特点

| | |
| --- | --- |
| **零依赖** | 不依赖 DOM、不依赖浏览器，也不引入任何第三方库 |
| **关系完整** | 每个结点都记录父结点、孩子结点、前一个/后一个兄弟结点 |
| **两种视角** | `valueOf()` 给扁平数组，`toJson()` 给可序列化的嵌套 JSON |
| **容错** | 未闭合标签、多余闭合标签、文本里的 `<`、`script` 里的代码，都按浏览器的方式处理 |
| **类型友好** | 自带 TypeScript 声明，`tsc --strict` 下可直接使用 |
| **足够小** | 5.5KB，gzip 后约 2.4KB，37 条用例覆盖 |

## 安装

```bash
npm install --save xhtml-to-json
```

不装依赖、直接在浏览器里用，走 jsDelivr：

```html
<script src="https://cdn.jsdelivr.net/npm/xhtml-to-json"></script>
<script>
    var domTree = xhtmlToJson.parseTemplate("<div>你好</div>");
    console.log(domTree.toJson());
</script>
```

要锁定版本就写 `https://cdn.jsdelivr.net/npm/xhtml-to-json@0.3.0`。

## 5 分钟上手

```js
const { parseTemplate } = require("xhtml-to-json");

const template = `
<article class="card" data-id=7>
    <h2>今天的天气</h2>
    <p>晴，气温 23℃</p>
    <img src=./sunny.png alt="晴">
</article>
`;

const tree = parseTemplate(template);

// 视角一：扁平结点数组，结点之间靠下标互相指向
const nodes = tree.valueOf();

// 视角二：嵌套 JSON，适合序列化、传输、比对
const json = tree.toJson();
```

`json` 的真实输出：

```json
[
    {
        "name": "article",
        "attr": {
            "class": "card",
            "data-id": "7"
        },
        "children": [
            {
                "name": "h2",
                "attr": {},
                "children": [
                    "今天的天气"
                ]
            },
            {
                "name": "p",
                "attr": {},
                "children": [
                    "晴，气温 23℃"
                ]
            },
            {
                "name": "img",
                "attr": {
                    "src": "./sunny.png",
                    "alt": "晴"
                },
                "children": []
            }
        ]
    }
]
```

## valueOf()：扁平数组 + 关系下标

`valueOf()` 返回一个数组，第一个元素固定是自动补上的 `root`，其余是模板里的结点。结点之间不靠嵌套，而是靠**下标**互相指向，所以遍历、跳转都只是数组取值。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `type` | `'tag' \| 'text' \| 'comment'` | 结点类型 |
| `parentNode` | `number \| null` | 父结点的下标 |
| `childNodes` | `number[]` | 孩子结点的下标 |
| `preNode` | `number \| null` | 前一个兄弟结点的下标 |
| `nextNode` | `number \| null` | 后一个兄弟结点的下标 |
| `name` | `string` | 标签名（`tag` 结点） |
| `attrs` | `Record<string, string>` | 属性表（`tag` 结点） |
| `content` | `string` | 文本内容（`text` / `comment` 结点） |
| `__deep__` | `number` | 层级，根结点为 `1` |
| `__tagType__` | `'double' \| 'single'` | 成对标签，还是自闭合标签 |

还是上面那段模板，`nodes` 的全部内容是（数字均为真实下标）：

| # | 类型 | 内容 | parent | pre | next | deep |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | tag | `root` | null | null | null | 1 |
| 1 | tag | `article` | 0 | null | null | 2 |
| 2 | tag | `h2` | 1 | null | 4 | 3 |
| 3 | text | `"今天的天气"` | 2 | null | null | 4 |
| 4 | tag | `p` | 1 | 2 | 6 | 3 |
| 5 | text | `"晴，气温 23℃"` | 4 | null | null | 4 |
| 6 | tag | `img` | 1 | 4 | null | 3 |

拿到 `nodes` 之后，常见的操作都很直接：

```js
const root = nodes[0];         // 自动补上的根结点
const firstChild = nodes[1];   // 模板里的第一个顶层结点

// 顺着孩子往下走
const walk = (index, depth) => {
    const node = nodes[index];
    if (node.type === "tag") {
        console.log("  ".repeat(depth) + "<" + node.name + ">");
        node.childNodes.forEach(child => walk(child, depth + 1));
    } else if (node.type === "text") {
        console.log("  ".repeat(depth) + node.content);
    }
};

walk(0, 0);
```

## toJson()

把树摊成嵌套 JSON：文本结点直接变成字符串，元素结点变成 `{ name, attr, children }`。

```js
tree.toJson();
```

`root` 只存在于扁平数组里，`toJson()` 不会输出它；需要输出注释结点时，要同时打开 `noIgnore` 和 `commentToJson`（见下一节）。

## 选项

`parseTemplate(template, options)` 的第二个参数是对象，四个选项默认全部为 `false`：

| 选项 | 默认 | 说明 |
| --- | --- | --- |
| `noIgnore` | `false` | 保留注释等默认会被忽略的内容 |
| `decodeEntities` | `false` | 解码字符实体，文本与属性值都生效 |
| `trimText` | `false` | 裁剪文本结点首尾的空白 |
| `commentToJson` | `false` | `toJson()` 输出注释结点，需同时开启 `noIgnore` |

为了兼容老版本，第二个参数直接传布尔值时等同于 `noIgnore`：

```js
parseTemplate(template, true);                  // 等价于 { noIgnore: true }
parseTemplate(template, { decodeEntities: true });
```

同一段模板（`<div><p>5 &lt; 8 &amp; 9 &gt; 2&nbsp;OK</p><!-- 备注 --></div>`）在几种选项下的真实差异：

```js
parseTemplate(tpl).toJson();                                          // 默认：实体原样保留，注释被丢弃
parseTemplate(tpl, { decodeEntities: true }).toJson();                // 实体变成真实字符
parseTemplate(tpl, { noIgnore: true, commentToJson: true }).toJson();  // 注释以结点形式出现
```

```text
// 默认
{ "name": "div", "attr": {}, "children": [
    { "name": "p", "attr": {}, "children": ["5 &lt; 8 &amp; 9 &gt; 2&nbsp;OK"] }
] }

// decodeEntities
{ "name": "div", "attr": {}, "children": [
    { "name": "p", "attr": {}, "children": ["5 < 8 & 9 > 2 OK"] }
] }

// noIgnore + commentToJson
{ "name": "div", "attr": {}, "children": [
    { "name": "p", "attr": {}, "children": ["5 &lt; 8 &amp; 9 &gt; 2&nbsp;OK"] },
    { "type": "comment", "content": " 备注 " }
] }
```

`trimText` 处理的是文本首尾空白，不是每个换行：

```js
parseTemplate("<div>  hi  </div>").toJson();                   // ["  hi  "]
parseTemplate("<div>  hi  </div>", { trimText: true }).toJson(); // ["hi"]
```

> 实体解码内置约 40 个常用命名实体和数字实体（`&amp;`、`&nbsp;`、`&#20013;`、`&#x4e2d;` 等），**不是完整的 HTML5 实体表**；遇到未收录的写法会原样保留。

## 容错：不规范的 xhtml 也能读

模板经常是人手写的、机器拼的，闭合不闭合都说不准。解析器的处理方式尽量贴近浏览器：

| 写法 | 解析结果 |
| --- | --- |
| `<div><span>x</div>` | 未闭合的 `span` 在 `div` 结束时自动收尾 |
| `</div>` 多余的结束标签 | 直接忽略，不会打乱已建好的树 |
| `<p>a < b</p>` | 文本里的 `<` 不会被当成标签开始 |
| `<img src=./a.png>` | 裸值属性正常解析 |
| `<input hidden>` | 布尔属性，值为空字符串 `""` |
| `<div a = "1">` | 属性名与等号、等号与值之间允许空格 |
| `<script>if (a < b) { x(); }</script>` | `script` / `style` / `pre` / `code` 内容按原文整段保留 |
| `<img src=./a.png />` | 自闭合标签，`__tagType__` 为 `single` |
| `<!DOCTYPE html>` | 始终忽略，与浏览器构建的树结构保持一致 |
| Windows 换行 `\r\n` | 统一成 `\n` |
| 只含空格/回车/tab 的文本结点 | 直接丢弃，不进树 |

## 在线体验

文档站里内置了一个 playground：左边改模板、右边实时出结果，四个选项可以随便勾，树视图和 JSON 视图能对照看。

![在线体验：树视图，行末的 ↑ ← → 指向父结点与兄弟结点](docs/images/playground.png)

![在线体验：同一段模板的 JSON 视图](docs/images/json.png)

页面里的解析库按环境自动选源：本地打开时用仓库里 `dist` 的构建产物，线上访问时从 jsDelivr 加载 `https://cdn.jsdelivr.net/npm/xhtml-to-json`，两者都是同一份源码。直接用浏览器打开仓库里的 `docs/index.html` 即可；加上 `?lib=cdn` 可以强制走线上，方便核对线上版本的行为。

## 兼容性

- **Node.js**：`require("xhtml-to-json")`，CommonJS 直接可用
- **浏览器**：`dist/xhtmlToJson.js` 是 UMD，全局变量为 `xhtmlToJson`
- **打包工具**：webpack / vite / rollup 都能直接引入，`sideEffects: false` 支持 tree-shaking
- **TypeScript**：`types/index.d.ts` 随包发布，`parseTemplate` 提供对象选项与布尔选项两种重载

## 性能

| 场景 | 耗时 |
| --- | --- |
| 2000 层嵌套 | 约 3ms |
| 5000 个兄弟结点 | 约 3ms |

## 开发

```bash
npm install

npm test        # 构建 + 跑 37 条用例
npm run build   # 生成 dist/xhtmlToJson.js 与 dist/xhtmlToJson.min.js
npm run docs    # 构建，并把产物同步到 docs/js
```

## 版权

MIT License

Copyright (c) [zxl20070701](https://zxl20070701.github.io/notebook/home.html) 走一步，再走一步
