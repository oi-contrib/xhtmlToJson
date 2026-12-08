// 空白字符:http://www.w3.org/TR/css3-selectors/#whitespace
exports.blankReg = /[\x20\t\r\n\f]/;

// 完全由空白字符组成的字符串
exports.blanksReg = /^[\x20\t\r\n\f]*$/;

// 标签名允许的起始字符：< 后面紧跟字母才算标签，其它情况（比如 a < b）按文本处理
exports.tagStartReg = /[a-zA-Z]/;

// 字符实体：&nbsp; &#160; &#xA0;
exports.entityReg = /&(#\d+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g;
