// 分析层次：把线性的标签流还原成一棵树
//
// 这里用「栈」记录还没有闭合的标签：
// 1.遇到开始标签，入栈
// 2.遇到结束标签，从栈顶往下找同名的标签，找到后把它上面的标签一起闭合并出栈
// 3.遇到栈里找不到的结束标签（多余的 </xxx>），直接忽略
//
// 返回的数组里，0 号是自动添加的根结点（代表整个模板），其余结点都带有：
// parentNode / childNodes / preNode / nextNode 四个关系属性
module.exports = function (tokenArray) {

    let nodes = [];

    // 创建一个结点（只负责基础字段和关系字段的初始化）
    let createNode = function (node) {
        node.parentNode = null;
        node.preNode = null;
        node.nextNode = null;
        node.childNodes = [];
        nodes.push(node);
        return nodes.length - 1;
    };

    // 根结点
    createNode({
        type: 'tag',
        name: 'root',
        attrs: {},
        __deep__: 1,
        __tagType__: 'double'
    });

    // 还没有闭合的标签结点下标栈，栈底固定是根结点
    let stack = [0];

    // 把一个结点挂到当前打开的标签下面
    let appendChild = function (node) {

        let parentIndex = stack[stack.length - 1];
        let parent = nodes[parentIndex];

        node.__deep__ = parent.__deep__ + 1;

        let index = createNode(node);
        let item = nodes[index];

        // 父子关系
        item.parentNode = parentIndex;
        parent.childNodes.push(index);

        // 兄弟关系
        let preIndex = parent.childNodes.length > 1 ? parent.childNodes[parent.childNodes.length - 2] : null;
        item.preNode = preIndex;
        if (preIndex !== null) nodes[preIndex].nextNode = index;

        return index;
    };

    tokenArray.forEach(token => {

        // 开始标签
        if (token.type === 'beginTag') {

            let index = appendChild({
                type: 'tag',
                name: token.tagName,
                attrs: token.attrs || {},
                __tagType__: 'double'
            });

            stack.push(index);

        }

        // 自闭合标签
        else if (token.type === 'fullTag') {

            appendChild({
                type: 'tag',
                name: token.tagName,
                attrs: token.attrs || {},
                __tagType__: 'single'
            });

        }

        // 结束标签
        else if (token.type === 'endTag') {

            let matchIndex = -1;
            for (let i = stack.length - 1; i > 0; i--) {
                if (nodes[stack[i]].name.toLowerCase() === token.tagName.toLowerCase()) {
                    matchIndex = i;
                    break;
                }
            }

            // 没有匹配的结束标签 → 当成独立的自闭合标签输出
            if (matchIndex === -1) {
                appendChild({
                    type: 'tag',
                    name: token.tagName,
                    attrs: {},
                    __tagType__: 'single'
                });
                return;
            }

            // 匹配上以后，它上面那些没有闭合的标签也被顺带闭合
            stack.length = matchIndex;

        }

        // 文本结点
        else if (token.type === 'textcode') {
            appendChild({ type: 'text', content: token.tagName });
        }

        // 注释结点
        else if (token.type === 'comment') {
            appendChild({ type: 'comment', content: token.tagName });
        }

    });

    return nodes;

};
