const { blanksReg, entityReg } = require('./RegExp.js');
const nextTagFun = require('./nextTag.js');
const analyseDeep = require('./analyseDeep.js');

// 常见字符实体，decodeEntities 开启时才会用到
// 这里只收录最常用的一批，不是完整的 HTML5 实体表
let ENTITIES = {
    nbsp: ' ',
    ensp: ' ',
    emsp: ' ',
    thinsp: ' ',
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    laquo: '«',
    raquo: '»',
    ldquo: '“',
    rdquo: '”',
    lsquo: '‘',
    rsquo: '’',
    hellip: '…',
    mdash: '—',
    ndash: '–',
    middot: '·',
    copy: '©',
    reg: '®',
    trade: '™',
    deg: '°',
    plusmn: '±',
    times: '×',
    divide: '÷',
    sup2: '²',
    sup3: '³',
    micro: 'µ',
    para: '¶',
    sect: '§',
    cent: '¢',
    pound: '£',
    yen: '¥',
    euro: '€',
    larr: '←',
    rarr: '→',
    uarr: '↑',
    darr: '↓'
};

// 选项默认值
let DEFAULT_OPTIONS = {
    noIgnore: false,       // true 表示保留注释等默认会被忽略的内容
    decodeEntities: false, // true 表示把 &nbsp; 这类字符实体解码成真实字符
    trimText: false,       // true 表示裁剪文本结点首尾的空白
    commentToJson: false   // true 表示 toJson() 保留注释结点
};

// 解码字符实体
let decodeEntities = function (text) {
    return text.replace(entityReg, function (all, code) {
        if (code[0] === '#') {
            let num = code[1] === 'x' || code[1] === 'X'
                ? parseInt(code.slice(2), 16)
                : parseInt(code.slice(1), 10);
            if (isNaN(num) || num < 0 || num > 0x10FFFF) return all;
            return String.fromCodePoint(num);
        }
        let lowerCode = code.toLowerCase();
        return ENTITIES[lowerCode] === undefined ? all : ENTITIES[lowerCode];
    });
};

// 整理选项
// 为了兼容老版本，第二个参数依旧可以直接传 noIgnore 布尔值
let normalizeOptions = function (options) {

    let result = {};
    Object.keys(DEFAULT_OPTIONS).forEach(key => { result[key] = DEFAULT_OPTIONS[key]; });

    if (options === undefined || options === null) return result;

    if (typeof options === 'boolean') {
        result.noIgnore = options;
        return result;
    }

    if (typeof options !== 'object') {
        throw new Error('Options must be a Boolean or a Object!');
    }

    Object.keys(options).forEach(key => {
        if (!Object.prototype.hasOwnProperty.call(DEFAULT_OPTIONS, key)) {
            throw new Error('Unknown option: "' + key + '"');
        }
        if (typeof options[key] !== 'boolean') {
            throw new Error('Option "' + key + '" must be a Boolean!');
        }
        result[key] = options[key];
    });

    return result;
};

// 获取一棵DOM树
exports.parseTemplate = function (template, options) {

    if (typeof template !== 'string') throw new Error('Template must be a String!');

    let opts = normalizeOptions(options);

    // 模板本身可以有多个顶层结点，analyseDeep 会自动补一个根结点把它们挂起来
    let nextTag = nextTagFun(template.replace(/^\ufeff/, '').trim());

    let tokens = [], tag = nextTag();
    while (tag !== null) {

        if (tag.type === 'textcode') {

            let content = tag.tagName;
            if (opts.decodeEntities) content = decodeEntities(content);
            if (opts.trimText) content = content.trim();

            // 裁剪以后如果什么都不剩，就没有必要保留了
            if (!blanksReg.test(content)) {
                tokens.push({ type: 'textcode', tagName: content });
            }

        } else if (tag.type === 'comment') {

            // 注释默认忽略，除非显式声明不忽略
            if (opts.noIgnore) tokens.push(tag);

        } else if (tag.type === 'DOCTYPE') {

            // 声明不属于元素树（和浏览器的树结构一致），统一忽略

        } else {

            // 属性值也支持实体解码
            if (opts.decodeEntities && tag.attrs) {
                let attrs = {};
                Object.keys(tag.attrs).forEach(key => { attrs[key] = decodeEntities(tag.attrs[key]); });
                tag.attrs = attrs;
            }

            tokens.push(tag);

        }

        tag = nextTag();
    }

    // 分析层次，得到带关系属性的一整棵树
    let nodes = analyseDeep(tokens);

    /**
     * 模仿浏览器构建的一棵树，每个结点有如下属性：
     *
     * 1.parentNode index|null  父结点
     * 2.childNodes []          孩子结点
     * 3.preNode    index|null  前一个兄弟结点
     * 4.nextNode   index|null  后一个兄弟结点
     *
     * 5.type                   节点类型（tag、text、comment）
     * 6.name                   元素名称（tag 结点）
     * 7.attrs:{}               当前结点的属性（tag 结点）
     * 8.content                文本或注释的内容（text、comment 结点）
     *
     * 9.__deep__               结点层级（根结点为 1）
     * 10.__tagType__           标签写法（double 成对、single 自闭合）
     *
     * 需要注意的是：如果一个文本结点内容只包含回车、tab、空格等空白字符，会直接被忽视
     */
    return {
        valueOf() {
            return nodes;
        },
        toJson() {
            return (function resolveNodes(childNodes) {
                let nodeobjs = [];
                for (let j = 0; j < childNodes.length; j++) {
                    let nodeItem = nodes[childNodes[j]];
                    if (nodeItem.type === 'text') {
                        nodeobjs.push(nodeItem.content);
                    } else if (nodeItem.type === 'tag') {
                        nodeobjs.push({
                            name: nodeItem.name,
                            attr: nodeItem.attrs,
                            children: resolveNodes(nodeItem.childNodes)
                        });
                    } else if (nodeItem.type === 'comment' && opts.commentToJson) {
                        nodeobjs.push({
                            type: 'comment',
                            content: nodeItem.content
                        });
                    }
                }
                return nodeobjs;
            })(nodes[0].childNodes);
        }
    };

};
