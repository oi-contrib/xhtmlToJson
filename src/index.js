const { blanksReg } = require('./RegExp.js');
const nextTagFun = require('./nextTag.js');
const analyseDeep = require('./analyseDeep.js');

// 获取一棵DOM树
// noIgnore 为 true 时保留注释等内容
exports.parseTemplate = function (template, noIgnore) {

    if (typeof template !== 'string') throw new Error('Template must be a String!');

    // 模板本身可以有多个顶层结点，analyseDeep 会自动补一个根结点把它们挂起来
    let nextTag = nextTagFun(template.replace(/^\ufeff/, '').trim());

    let tokens = [], tag = nextTag();
    while (tag !== null) {

        if (tag.type === 'textcode') {

            // 文本结点里残留的 \r 统一去掉
            tag.tagName = tag.tagName.replace(/\r/g, '');

            // 只包含空白字符的文本没有意义
            if (!blanksReg.test(tag.tagName)) {
                tokens.push(tag);
            }

        } else if (tag.type === 'comment') {

            // 注释默认忽略，除非显式声明不忽略
            if (noIgnore) tokens.push(tag);

        } else {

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
                    }
                }
                return nodeobjs;
            })(nodes[0].childNodes);
        }
    };

};
