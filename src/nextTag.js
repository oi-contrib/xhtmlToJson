const { blankReg, blanksReg } = require('./RegExp.js');
const analyseTag = require('./analyseTag.js');

/**
 * 把模板字符串切成一个一个的标签对象：
 *
 * 1.<tag-name>       { type:'beginTag', tagName:'tag-name', attrs:{} }   开始标签
 * 2.</tag-name>      { type:'endTag',   tagName:'tag-name' }             结束标签
 * 3.<tag-name />     { type:'fullTag',  tagName:'tag-name', attrs:{} }   自闭合标签
 * 4.text             { type:'textcode', tagName:'text' }                 文本结点
 * 5.<!-- text -->    { type:'comment',  tagName:'text' }                 注释
 * 6.<!DOCTYPE text>  { type:'DOCTYPE',  tagName:'DOCTYPE text' }         声明
 *
 * 内部用游标 pos 在整段模板上向前推进，每调用一次返回下一个标签对象，
 * 和原来的逐个标签正则替换相比，模板只需要扫描一遍。
 */
module.exports = function (template) {

    let pos = 0,
        len = template.length;

    // 读取一个开始标签或自闭合标签
    let readTag = function () {

        let start = pos; // 指向 '<'
        pos += 1;        // 跳过 '<'

        // 一直读到 '>' 为止
        while (pos < len && template[pos] !== '>') pos += 1;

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
        while (i < raw.length && !blankReg.test(raw[i])) {
            tagName += raw[i];
            i += 1;
        }

        let attrString = raw.slice(i);

        return {
            type: selfClosing ? 'fullTag' : 'beginTag',
            tagName: tagName,
            attrs: blanksReg.test(attrString) ? {} : analyseTag(attrString)
        };
    };

    return function () {

        if (pos >= len) return null;

        // ---------- 1、文本结点 ----------
        // 一直取到下一个 '<'
        if (template[pos] !== '<') {
            let start = pos;
            while (pos < len && template[pos] !== '<') pos += 1;
            return { type: 'textcode', tagName: template.slice(start, pos) };
        }

        // ---------- 2、注释 ----------
        if (template.slice(pos, pos + 4) === '<!--') {
            let end = template.indexOf('-->', pos + 4);
            let content = end === -1 ? template.slice(pos + 4) : template.slice(pos + 4, end);
            pos = end === -1 ? len : end + 3;
            return { type: 'comment', tagName: content };
        }

        // ---------- 3、声明（DOCTYPE、<![CDATA[]]>、<?xml?> 等） ----------
        if (template[pos + 1] === '!' || template[pos + 1] === '?') {
            let end = template.indexOf('>', pos + 2);
            let content = end === -1 ? template.slice(pos + 2) : template.slice(pos + 2, end);
            pos = end === -1 ? len : end + 1;
            return { type: 'DOCTYPE', tagName: content };
        }

        // ---------- 4、结束标签 ----------
        if (template[pos + 1] === '/') {
            let end = template.indexOf('>', pos + 2);
            let tagName = (end === -1 ? template.slice(pos + 2) : template.slice(pos + 2, end)).trim();
            pos = end === -1 ? len : end + 1;
            return { type: 'endTag', tagName: tagName };
        }

        // ---------- 5、开始标签 / 自闭合标签 ----------
        return readTag();
    };

};
