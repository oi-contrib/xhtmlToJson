const { test } = require('node:test');
const assert = require('node:assert');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const { parseTemplate } = require('../src/index.js');

// 取 toJson 结果，方便断言
const json = (template, options) => parseTemplate(template, options).toJson();

// 取 valueOf 结果，方便断言
const nodes = (template, options) => parseTemplate(template, options).valueOf();

test('基础：多个顶层结点会被挂到自动添加的根结点下', () => {
    const result = nodes('<a>1</a><b>2</b>');
    assert.strictEqual(result.length, 5); // root + a + "1" + b + "2"
    assert.deepStrictEqual(result[0].name, 'root');
    assert.deepStrictEqual(result[0].childNodes, [1, 3]);
    assert.deepStrictEqual(result[1].nextNode, 3);
    assert.deepStrictEqual(result[3].preNode, 1);
});

test('基础：纯文本模板', () => {
    assert.deepStrictEqual(json('hello 世界'), ['hello 世界']);
});

test('基础：空模板', () => {
    assert.deepStrictEqual(json(''), []);
    assert.deepStrictEqual(json('   \n\t  '), []);
});

test('基础：模板不是字符串时抛错', () => {
    assert.throws(() => parseTemplate(123), /Template must be a String!/);
    assert.throws(() => parseTemplate(null), /Template must be a String!/);
});

test('基础：只包含空白字符的文本结点会被忽略', () => {
    assert.deepStrictEqual(json('<div>  \n\t  </div>'), [
        { name: 'div', attr: {}, children: [] }
    ]);
});

test('属性：双引号、单引号、无引号', () => {
    assert.deepStrictEqual(json('<div a="1" b=\'2\' c=3></div>')[0].attr, { a: '1', b: '2', c: '3' });
});

test('属性：标签末尾的无引号值不会丢失（bug 修复）', () => {
    assert.deepStrictEqual(json('<input type=text>')[0].attr, { type: 'text' });
    assert.deepStrictEqual(json('<img src=/a/b.png>')[0].attr, { src: '/a/b.png' });
});

test('属性：相邻属性之间没有空格（bug 修复）', () => {
    assert.deepStrictEqual(json('<div a="1"b="2">x</div>')[0].attr, { a: '1', b: '2' });
});

test('属性：等号两侧允许有空格', () => {
    assert.deepStrictEqual(json('<div a = "1" b= 2 >x</div>')[0].attr, { a: '1', b: '2' });
});

test('属性：布尔属性和空值属性', () => {
    assert.deepStrictEqual(json('<div disabled a="">x</div>')[0].attr, { disabled: '', a: '' });
});

test('属性：值里可以有空格、大于号、换行和等号', () => {
    const attr = json('<div a="x y" b="1>2" c="a=b" d="1\n2">x</div>')[0].attr;
    assert.deepStrictEqual(attr, { a: 'x y', b: '1>2', c: 'a=b', d: '1\n2' });
});

test('属性：中文属性名', () => {
    assert.deepStrictEqual(json('<div 数据="值">x</div>')[0].attr, { 数据: '值' });
});

test('属性：同名属性保留第一次出现的值', () => {
    assert.deepStrictEqual(json('<div a="1" a="2">x</div>')[0].attr, { a: '1' });
});

test('属性：制表符、换行都可以作为属性分隔符', () => {
    assert.deepStrictEqual(json('<div\ta="1"\nb="2">x</div>')[0].attr, { a: '1', b: '2' });
});

test('标签：标签名后直接跟制表符不会崩溃（bug 修复）', () => {
    assert.deepStrictEqual(json('<div\tclass="a">x</div>'), [
        { name: 'div', attr: { class: 'a' }, children: ['x'] }
    ]);
});

test('标签：标签名后直接回车', () => {
    assert.deepStrictEqual(json('<div\n class="a">x</div>'), [
        { name: 'div', attr: { class: 'a' }, children: ['x'] }
    ]);
});

test('标签：自闭合标签（带空格、带属性）', () => {
    assert.deepStrictEqual(json('<br />text'), [{ name: 'br', attr: {}, children: [] }, 'text']);
    assert.deepStrictEqual(json('<img src="a.png" />'), [{ name: 'img', attr: { src: 'a.png' }, children: [] }]);
});

test('标签：大写标签保持原样', () => {
    assert.deepStrictEqual(json('<DIV A="1">x</DIV>'), [
        { name: 'DIV', attr: { A: '1' }, children: ['x'] }
    ]);
});

test('标签：同名标签嵌套', () => {
    assert.deepStrictEqual(json('<div><div>x</div></div>'), [
        { name: 'div', attr: {}, children: [{ name: 'div', attr: {}, children: ['x'] }] }
    ]);
});

test('标签：特殊标签内部作为原文读取', () => {
    assert.deepStrictEqual(json('<style>a{content:"<b>"}</style>'), [
        { name: 'style', attr: {}, children: ['a{content:"<b>"}'] }
    ]);
    assert.deepStrictEqual(json('<script>if (a < b) {}</script>'), [
        { name: 'script', attr: {}, children: ['if (a < b) {}'] }
    ]);
    assert.deepStrictEqual(json('<pre>  <div> </pre>'), [
        { name: 'pre', attr: {}, children: ['  <div> '] }
    ]);
    assert.deepStrictEqual(json('<code>&lt;div&gt;</code>'), [
        { name: 'code', attr: {}, children: ['&lt;div&gt;'] }
    ]);
});

test('标签：script 内容里出现 </script> 字符串不会崩溃（bug 修复）', () => {
    // 和浏览器一致：脚本在第一个 </script> 处结束；
    // 末尾多出来的 </script> 找不到匹配 → 当作独立自闭合标签输出
    assert.deepStrictEqual(json('<script>var a="</script>";</script>'), [
        { name: 'script', attr: {}, children: ['var a="'] },
        '";',
        { name: 'script', attr: {}, children: [] }
    ]);
});

test('容错：多余的结束标签不会崩溃（bug 修复）', () => {
    // 多余的结束标签找不到匹配 → 当作独立自闭合标签输出
    assert.deepStrictEqual(json('<div>x</div></span>'), [
        { name: 'div', attr: {}, children: ['x'] },
        { name: 'span', attr: {}, children: [] }
    ]);
    assert.deepStrictEqual(json('</div>'), [
        { name: 'div', attr: {}, children: [] }
    ]);
});

test('结束标签独立化：</br> / </hr> / </div> 找不到匹配时当独立自闭合标签', () => {
    // 单独的 </xxx> 没有匹配的开始标签 → 独立自闭合
    assert.deepStrictEqual(json('</br>'), [
        { name: 'br', attr: {}, children: [] }
    ]);
    assert.deepStrictEqual(json('a</br>b'), [
        'a', { name: 'br', attr: {}, children: [] }, 'b'
    ]);
    assert.deepStrictEqual(json('</hr><ul>'), [
        { name: 'hr', attr: {}, children: [] },
        { name: 'ul', attr: {}, children: [] }
    ]);
    // <br>x</br> 中 </br> 能匹配到 <br>，所以只是正常闭合，不会额外产出独立 br
    assert.deepStrictEqual(json('<br>x</br>'), [
        { name: 'br', attr: {}, children: ['x'] }
    ]);
});

test('容错：开始标签和结束标签错配', () => {
    // </a> 匹配 <a>，<b> 被顺带闭合；</b> 找不到匹配 → 独立自闭合
    assert.deepStrictEqual(json('<a><b>x</a></b>'), [
        { name: 'a', attr: {}, children: [{ name: 'b', attr: {}, children: ['x'] }] },
        { name: 'b', attr: {}, children: [] }
    ]);
});

test('容错：未闭合的标签会自动闭合', () => {
    assert.deepStrictEqual(json('<div><span>x'), [
        { name: 'div', attr: {}, children: [{ name: 'span', attr: {}, children: ['x'] }] }
    ]);
});

test('容错：文本中的 < 不会被当成标签（bug 修复）', () => {
    assert.deepStrictEqual(json('<p>a < b</p>'), [
        { name: 'p', attr: {}, children: ['a < b'] }
    ]);
    assert.deepStrictEqual(json('<p>1 < 2 且 3>2</p>'), [
        { name: 'p', attr: {}, children: ['1 < 2 且 3>2'] }
    ]);
});

test('容错：没有闭合的引号', () => {
    // 和浏览器一致：引号没有闭合时，属性值一直读到模板结尾
    assert.deepStrictEqual(json('<a title="abc>x</a>'), [
        { name: 'a', attr: { title: 'abc>x</a>' }, children: [] }
    ]);
});

test('容错：没有闭合的标签结尾', () => {
    assert.deepStrictEqual(json('<div class="a"'), [{ name: 'div', attr: { class: 'a' }, children: [] }]);
});

test('容错：DOCTYPE 与注释默认被忽略', () => {
    assert.deepStrictEqual(json('<!DOCTYPE html><!-- c --><div>x</div>'), [
        { name: 'div', attr: {}, children: ['x'] }
    ]);
});

test('关系：parentNode、childNodes、preNode、nextNode 双向一致', () => {
    const result = nodes('<a><b>1</b><c><d>2</d></c></a><e/>');

    result.forEach((node, index) => {
        node.childNodes.forEach(childIndex => {
            assert.strictEqual(result[childIndex].parentNode, index, '父亲指向不一致');
        });
        if (node.preNode !== null) assert.strictEqual(result[node.preNode].nextNode, index, '前一个兄弟指向不一致');
        if (node.nextNode !== null) assert.strictEqual(result[node.nextNode].preNode, index, '后一个兄弟指向不一致');
    });

    // 根结点永远是 0 号
    assert.strictEqual(result[0].parentNode, null);
    assert.strictEqual(result[0].__deep__, 1);
    assert.deepStrictEqual(result[0].__tagType__, 'double');

    // 层级
    assert.strictEqual(result[1].__deep__, 2); // a
    assert.strictEqual(result[5].__deep__, 4); // b 下面的 text 是 4 层？这里取 c 的子结点 d
    assert.deepStrictEqual(result.filter(node => node.type === 'tag' && node.name === 'e')[0].__tagType__, 'single');
});

test('选项：第二个参数传布尔值时保持老版本的 noIgnore 语义', () => {
    assert.deepStrictEqual(json('<!--c--><div>x</div>', true).length, 1);
    assert.deepStrictEqual(nodes('<!--c--><div>x</div>', true).map(node => node.type), ['tag', 'comment', 'tag', 'text']);
    assert.deepStrictEqual(nodes('<!--c--><div>x</div>').map(node => node.type), ['tag', 'tag', 'text']);
});

test('选项：noIgnore 保留注释，commentToJson 让注释出现在 toJson 里', () => {
    assert.deepStrictEqual(json('<!--c--><div>a<!--in--></div>', {
        noIgnore: true,
        commentToJson: true
    }), [
        { type: 'comment', content: 'c' },
        { name: 'div', attr: {}, children: ['a', { type: 'comment', content: 'in' }] }
    ]);

    // 只开 noIgnore 时注释在树里，但不出现在 toJson 里
    assert.deepStrictEqual(json('<!--c--><div>a</div>', { noIgnore: true }), [
        { name: 'div', attr: {}, children: ['a'] }
    ]);
});

test('选项：decodeEntities 解码字符实体（文本和属性）', () => {
    assert.deepStrictEqual(json('<p>&nbsp;A&amp;B&#x4e2d;&#20013;&unknown;</p>', { decodeEntities: true }), [
        { name: 'p', attr: {}, children: [' A&B中中&unknown;'] }
    ]);

    assert.deepStrictEqual(json('<a title="x&amp;y">t</a>', { decodeEntities: true })[0].attr, { title: 'x&y' });

    // 默认不解码
    assert.deepStrictEqual(json('<p>&nbsp;</p>')[0].children, ['&nbsp;']);
});

test('选项：trimText 裁剪文本首尾空白', () => {
    assert.deepStrictEqual(json('<p>  x  </p>', { trimText: true })[0].children, ['x']);
    assert.deepStrictEqual(json('<p>  x  </p>')[0].children, ['  x  ']);
});

test('选项：未知选项和类型错误会抛出明确的错误', () => {
    assert.throws(() => parseTemplate('<div/>', { foo: true }), /Unknown option: "foo"/);
    assert.throws(() => parseTemplate('<div/>', { noIgnore: 'yes' }), /Option "noIgnore" must be a Boolean!/);
    assert.throws(() => parseTemplate('<div/>', 'abc'), /Options must be a Boolean or a Object!/);
});

test('真实模板：test/template.html 中的多行事件属性可以完整解析', () => {
    const template = readFileSync(join(__dirname, './template.html'), { encoding: 'utf8' });
    const result = json(template);

    const button = result.filter(item => item.name === 'button')[0];
    assert.strictEqual(button.attr['z-on:click'], "print($target,$event,'一个值','radioValue1='+radioValue1,'radioValue2='+radioValue2)");

    const input = result.filter(item => item.name === 'ul')[0].children[2].children[0];
    assert.deepStrictEqual(input.attr, { type: 'text' });
});

test('压力：深嵌套和大宽度的模板可以正常解析', () => {
    let deep = '';
    for (let i = 0; i < 1000; i += 1) deep += '<d>';
    deep += 'x';
    for (let i = 0; i < 1000; i += 1) deep += '</d>';

    const result = nodes(deep);
    assert.strictEqual(result.length, 1002);
    assert.strictEqual(Math.max(...result.map(node => node.__deep__)), 1002);

    let wide = '';
    for (let i = 0; i < 3000; i += 1) wide += '<li a="' + i + '">' + i + '</li>';
    assert.strictEqual(nodes(wide)[0].childNodes.length, 3000);
});

test('构建产物：dist 中的 umd 包可以正常使用', t => {
    let dist;
    try {
        dist = require('../dist/xhtmlToJson.js');
    } catch (error) {
        t.skip('dist 还没有构建，先执行 npm run build');
        return;
    }

    assert.deepStrictEqual(typeof dist.parseTemplate, 'function');
    assert.deepStrictEqual(dist.parseTemplate('<div a="1">x</div>').toJson(), [
        { name: 'div', attr: { a: '1' }, children: ['x'] }
    ]);
});
