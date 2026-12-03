(function () {

    var $ = function (selector) { return document.querySelector(selector); };

    /* ============================================================
       1、复制按钮
       ============================================================ */
    document.addEventListener('click', function (event) {
        var button = event.target.closest('.copy-btn');
        if (!button) return;

        var text = button.getAttribute('data-copy');
        var done = function () {
            var old = button.textContent;
            button.textContent = '已复制';
            button.setAttribute('data-done', '1');
            setTimeout(function () {
                button.textContent = old;
                button.removeAttribute('data-done');
            }, 1500);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, done);
        } else {
            var area = document.createElement('textarea');
            area.value = text;
            document.body.appendChild(area);
            area.select();
            document.execCommand('copy');
            document.body.removeChild(area);
            done();
        }
    });

    /* ============================================================
       2、目录高亮
       ============================================================ */
    var links = Array.prototype.slice.call(document.querySelectorAll('#toc a'));
    var sections = links.map(function (link) {
        return document.querySelector(link.getAttribute('href'));
    }).filter(Boolean);

    var spy = function () {
        var current = sections[0];
        sections.forEach(function (section) {
            if (section.getBoundingClientRect().top <= 140) current = section;
        });
        links.forEach(function (link) {
            link.classList.toggle('active', link.getAttribute('href') === '#' + current.id);
        });
    };

    window.addEventListener('scroll', spy, { passive: true });
    spy();

    /* ============================================================
       3、JSON 高亮
       ============================================================ */
    var escapeHtml = function (text) {
        return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    };

    var highlightJson = function (raw) {
        var out = '', last = 0;
        var reg = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?/g;
        var match;

        while ((match = reg.exec(raw)) !== null) {
            out += escapeHtml(raw.slice(last, match.index));

            if (match[1]) {
                if (match[2]) {
                    out += '<span class="tk-key">' + escapeHtml(match[1]) + '</span>'
                        + '<span class="tk-p">' + escapeHtml(match[2]) + '</span>';
                } else {
                    out += '<span class="tk-str">' + escapeHtml(match[1]) + '</span>';
                }
            } else {
                out += '<span class="tk-num">' + escapeHtml(match[0]) + '</span>';
            }

            last = reg.lastIndex;
        }

        return out + escapeHtml(raw.slice(last));
    };

    /* ============================================================
       4、树视图
       ============================================================ */
    var renderTree = function (nodes) {
        var html = '';

        nodes.forEach(function (node, index) {
            var indent = (node.__deep__ - 1) * 16;

            var label = node.type === 'tag' ? node.name : '';
            var extra = '';
            var meta = '↑' + (node.parentNode === null ? '-' : node.parentNode)
                + '  ←' + (node.preNode === null ? '-' : node.preNode)
                + '  →' + (node.nextNode === null ? '-' : node.nextNode);

            if (node.type === 'tag') {
                var keys = Object.keys(node.attrs);
                if (keys.length > 0) {
                    extra = '<span class="tree-attr">' + escapeHtml(JSON.stringify(node.attrs)) + '</span>';
                }
            } else {
                var content = String(node.content);
                if (content.length > 46) content = content.slice(0, 46) + '…';
                extra = '<span class="tree-content">' + escapeHtml(JSON.stringify(content)) + '</span>';
            }

            html += '<div class="tree-row" style="padding-left:' + indent + 'px">'
                + '<span class="tree-idx">#' + index + '</span>'
                + '<span class="tree-kind kind-' + node.type + '">' + node.type + '</span>'
                + (label ? '<span class="tree-name">' + escapeHtml(label) + '</span>' : '')
                + extra
                + '<span class="tree-meta">' + meta + '</span>'
                + '</div>';
        });

        return html === '' ? '<div class="tree-row"><span class="tree-idx">—</span>模板是空的</div>' : html;
    };

    /* ============================================================
       5、在线体验
       ============================================================ */
    var input = $('#pg-input');
    var output = $('#pg-out');
    var stat = $('#pg-stat');
    var time = $('#pg-time');

    var optionIds = ['noIgnore', 'decodeEntities', 'trimText', 'commentToJson'];
    var currentTab = 'tree';

    var render = function () {

        var options = {};
        optionIds.forEach(function (id) {
            options[id] = document.getElementById('pg-' + id).checked;
        });

        var started = performance.now();

        try {
            var domTree = xhtmlToJson.parseTemplate(input.value, options);
            var nodes = domTree.valueOf();

            if (currentTab === 'tree') {
                output.innerHTML = renderTree(nodes);
            } else {
                output.innerHTML = '<pre>' + highlightJson(JSON.stringify(domTree.toJson(), null, 2)) + '</pre>';
            }

            var count = nodes.length - 1; // 去掉 root
            var tags = nodes.filter(function (n) { return n.type === 'tag' && n.name !== 'root'; }).length;
            var texts = nodes.filter(function (n) { return n.type === 'text'; }).length;
            var comments = nodes.filter(function (n) { return n.type === 'comment'; }).length;

            stat.textContent = count + ' 个结点 · ' + tags + ' 个元素 · ' + texts + ' 个文本 · ' + comments + ' 个注释';
        } catch (error) {
            output.innerHTML = '<pre style="color:#b91c1c">' + escapeHtml(error.message) + '</pre>';
            stat.textContent = '解析失败';
        }

        time.textContent = (performance.now() - started).toFixed(2) + ' ms';
    };

    input.addEventListener('input', render);

    optionIds.forEach(function (id) {
        document.getElementById('pg-' + id).addEventListener('change', render);
    });

    Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (button) {
        button.addEventListener('click', function () {
            currentTab = button.getAttribute('data-tab');
            Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (item) {
                item.classList.toggle('on', item === button);
            });
            render();
        });
    });

    input.addEventListener('keydown', function (event) {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            render();
        }
    });

    /* ============================================================
       6、支持 ?tab=json 直接看 JSON（方便分享和截图）
       ============================================================ */
    if (/tab=json/.test(window.location.search)) {
        currentTab = 'json';
        Array.prototype.forEach.call(document.querySelectorAll('.tabs button'), function (item) {
            item.classList.toggle('on', item.getAttribute('data-tab') === 'json');
        });
    }

    render();

    /* ============================================================
       7、带着锚点打开时直接定位过去，不要从首屏一路滚下来
       ============================================================ */
    if (window.location.hash) {
        var anchor = document.querySelector(window.location.hash);
        if (anchor) {
            document.documentElement.style.scrollBehavior = 'auto';
            anchor.scrollIntoView();
            setTimeout(function () {
                document.documentElement.style.scrollBehavior = '';
            }, 300);
        }
    }

})();
