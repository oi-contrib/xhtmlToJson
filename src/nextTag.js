const { blankReg, blanksReg, tagStartReg } = require('./RegExp.js');
const analyseTag = require('./analyseTag.js');

// 需要整段原文读取的特殊标签（里面的内容不做标签解析）
const SPECIAL_TAGS = ['script', 'pre', 'style', 'code'];

/**
 * 把模板字符串切成一个一个的标签对象：
 *
 * 1.<tag-name>       { type:'beginTag', tagName:'tag-name', attrs:{} }   开始标签
 * 2.</tag-name>      { type:'endTag',   tagName:'tag-name' }             结束标签
 * 3.<tag-name />     { type:'fullTag',  tagName:'tag-name', attrs:{} }   自闭合标签
 * 4.text             { type:'textcode', tagName:'text' }                 文本结点
 * 5.<!-- text -->    { type:'comment',  tagName:'text' }                 注释
 * 6.<!DOCTYPE text>  { type:'DOCTYPE',  tagName:'DOCTYPE text' }         声明
 */
module.exports = function (template) {

    // 统一换行符，后面的空白判断就可以只看 \n
    template = template.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    let pos = 0,
        len = template.length,

        // 正在读取原文内容的特殊标签名（小写），null 表示当前没有
        specialTag = null;

    // 判断某个位置的 '<' 是否真的开启了一个标签
    // 文本里出现的 '<'（比如 a < b）不应该被当成标签
    let isTagOpen = function (index) {
        if (template[index] !== '<') return false;
        let nextChar = template[index + 1];
        if (nextChar === '/') return tagStartReg.test(template[index + 2] || '');
        if (nextChar === '!' || nextChar === '?') return true;
        return tagStartReg.test(nextChar || '');
    };

    // 寻找特殊标签的结束位置，即 '</script' 这类（后面必须是空白、'/' 或 '>'）
    let findSpecialEnd = function (name) {
        let reg = new RegExp('</' + name + '(?=[\\s/>])', 'ig');
        reg.lastIndex = pos;
        let match = reg.exec(template);
        return match === null ? -1 : match.index;
    };

    // 读取一个开始标签或自闭合标签
    let readTag = function () {

        let start = pos; // 指向 '<'
        pos += 1;        // 跳过 '<'

        // 一直读到 '>' 为止，引号里面的 '>' 不算结束
        let quote = null;
        while (pos < len) {
            let currentChar = template[pos];
            if (quote !== null) {
                if (currentChar === quote) quote = null;
            } else if (currentChar === '"' || currentChar === "'") {
                quote = currentChar;
            } else if (currentChar === '>') {
                break;
            }
            pos += 1;
        }

        // 没有闭合的 '>' 时，整段当作标签内容处理到结尾
        let raw = template.slice(start + 1, pos);
        if (pos < len) pos += 1; // 跳过 '>'

        // 是否自闭合（<br />）
        let selfClosing = false;
        if (/\/$/.test(raw)) {
            selfClosing = true;
            raw = raw.replace(/\/$/, '');
        }

        // 标签名：从开头一直取到第一个空白为止
        let tagName = "", i = 0;
        while (i < raw.length && !blankReg.test(raw[i]) && raw[i] !== '/') {
            tagName += raw[i];
            i += 1;
        }

        let attrString = raw.slice(i);

        let tagObj = {
            type: selfClosing ? 'fullTag' : 'beginTag',
            tagName: tagName,
            attrs: blanksReg.test(attrString) ? {} : analyseTag(attrString)
        };

        // 记录特殊标签，下次读取时需要整段抓取原文
        if (!selfClosing && SPECIAL_TAGS.indexOf(tagName.toLowerCase()) > -1) {
            specialTag = tagName.toLowerCase();
        }

        return tagObj;
    };

    return function () {

        if (pos >= len) return null;

        // ---------- 1、特殊标签的原文内容 ----------
        if (specialTag !== null) {
            let end = findSpecialEnd(specialTag);
            let content = end === -1 ? template.slice(pos) : template.slice(pos, end);
            pos = end === -1 ? len : end;
            specialTag = null;
            return { type: 'textcode', tagName: content };
        }

        // ---------- 2、文本结点 ----------
        // '<' 后面不是合法的标签起始字符时，这个 '<' 属于文本
        if (!isTagOpen(pos)) {
            let start = pos;
            pos += 1;
            while (pos < len && !isTagOpen(pos)) pos += 1;
            return { type: 'textcode', tagName: template.slice(start, pos) };
        }

        // ---------- 3、注释 ----------
        if (template.slice(pos, pos + 4) === '<!--') {
            let end = template.indexOf('-->', pos + 4);
            let content = end === -1 ? template.slice(pos + 4) : template.slice(pos + 4, end);
            pos = end === -1 ? len : end + 3;
            return { type: 'comment', tagName: content };
        }

        // ---------- 4、声明（DOCTYPE、<![CDATA[]]>、<?xml?> 等） ----------
        if (template[pos + 1] === '!' || template[pos + 1] === '?') {
            let end = template.indexOf('>', pos + 2);
            let content = end === -1 ? template.slice(pos + 2) : template.slice(pos + 2, end);
            pos = end === -1 ? len : end + 1;
            return { type: 'DOCTYPE', tagName: content };
        }

        // ---------- 5、结束标签 ----------
        if (template[pos + 1] === '/') {
            let end = template.indexOf('>', pos + 2);
            let tagName = (end === -1 ? template.slice(pos + 2) : template.slice(pos + 2, end)).trim();
            pos = end === -1 ? len : end + 1;
            return { type: 'endTag', tagName: tagName };
        }

        // ---------- 6、开始标签 / 自闭合标签 ----------
        return readTag();

    };

};
