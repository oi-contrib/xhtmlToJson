// 分析结点的属性
//
// 目前只认引号包裹的写法：
// 1.name="value"    双引号包裹
// 2.name='value'    单引号包裹
//
// 只有属性名的写法（布尔属性）先当作空值处理，
// 直接暴露在外面的裸值（比如 <img src=./logo.png>）暂时还解析不出来。
module.exports = function (attrString) {

    let attr = {},
        attrReg = /([^\x20\t\r\n\f=]+)(?:=("([^"]*)"|'([^']*)'))?/g,
        match = null;

    while ((match = attrReg.exec(attrString)) !== null) {
        let attrName = match[1];

        // 没有等号的，说明是布尔属性
        if (match[2] === undefined) {
            attr[attrName] = "";
        } else {
            attr[attrName] = match[3] !== undefined ? match[3] : match[4];
        }
    }

    return attr;
};
