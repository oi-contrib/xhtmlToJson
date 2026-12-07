const { blankReg } = require('./RegExp.js');

// 分析结点的属性
//
// 采用单遍扫描，覆盖下面几种写法：
// 1.name="value"    双引号包裹
// 2.name='value'    单引号包裹
// 3.name=value      直接暴露在外面（可以出现在标签末尾）
// 4.name            只有属性名（布尔属性）
// 5.name=""         属性值为空
//
// 属性之间以空白字符分隔；同名属性保留第一次出现的值（和浏览器保持一致）。
module.exports = function (attrString) {

    let attr = {}, i = 0, len = attrString.length;

    // 跳过空白字符
    let skipBlank = function () {
        while (i < len && blankReg.test(attrString[i])) i += 1;
    };

    while (i < len) {

        skipBlank();
        if (i >= len) break;

        // ---------- 1、读取属性名 ----------
        let attrName = "";
        while (i < len && !blankReg.test(attrString[i]) && attrString[i] !== '=') {
            attrName += attrString[i];
            i += 1;
        }

        // ---------- 2、读取属性值 ----------
        let attrValue = "";

        // 属性名和等号之间允许有空格（<div a = "1">），这里先跳过
        skipBlank();

        if (i < len && attrString[i] === '=') {

            i += 1; // 跳过等号
            skipBlank(); // 等号和值之间同样允许有空格

            // 值可以被引号包裹，也可以直接暴露
            let quote = null;
            if (i < len && (attrString[i] === '"' || attrString[i] === "'")) {
                quote = attrString[i];
                i += 1;
            }

            if (quote !== null) {

                // 引号包裹：一直读到对应的引号为止（引号没有闭合时就读到结尾）
                while (i < len && attrString[i] !== quote) {
                    attrValue += attrString[i];
                    i += 1;
                }
                if (i < len) i += 1; // 跳过结束引号

            } else {

                // 直接暴露：读到下一个空白或结尾为止
                while (i < len && !blankReg.test(attrString[i])) {
                    attrValue += attrString[i];
                    i += 1;
                }

            }

        }

        // ---------- 3、记录属性 ----------
        // 属性名为空（比如畸形的 =""）没有意义，直接跳过
        if (attrName !== "" && !Object.prototype.hasOwnProperty.call(attr, attrName)) {
            attr[attrName] = attrValue.trim();
        }

    }

    return attr;
};
