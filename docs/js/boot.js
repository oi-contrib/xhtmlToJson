/* ============================================================
   解析库装载器：本地取 ../dist 构建产物，线上取 jsDelivr，
   拿到全局 xhtmlToJson 后再加载 ./js/main.js（playground 逻辑）。
   script.src 按页面地址解析，所以本文件放在 js/ 下不影响相对路径。
   ============================================================ */

/* ============================================================
   加载解析库
   本地打开：用仓库里 dist 的构建产物（../dist/xhtmlToJson.js）
   线上访问：用 npm 包，走 jsDelivr CDN
   两个地址都拿不到时给出提示，不让 playground 静默失效
   ============================================================ */
(function () {
    var local = '../dist/xhtmlToJson.js';
    var cdn = 'https://cdn.jsdelivr.net/npm/xhtml-to-json';

    // 按主机名选择本地库或 CDN
    var isLocal = window.location.protocol === 'file:'
        || window.location.hostname === 'localhost'
        || window.location.hostname === '127.0.0.1';
    var sources = isLocal ? [local] : [cdn];

    var failed = function () {
        var tip = document.createElement('div');
        tip.className = 'lib-error';
        tip.textContent = '解析库没有加载成功：本地打开请先执行 npm run build，线上访问请检查能否连通 cdn.jsdelivr.net';
        document.body.appendChild(tip);
    };

    var loadMain = function () {
        var script = document.createElement('script');
        script.src = './js/main.js';
        document.body.appendChild(script);
    };

    var loadLib = function (index) {
        if (index >= sources.length) {
            failed();
            return;
        }
        var settled = false;
        var script = document.createElement('script');

        var next = function () {
            if (settled) return;
            settled = true;
            loadLib(index + 1);
        };

        script.src = sources[index];
        script.onload = function () {
            if (settled) return;
            settled = true;
            if (window.xhtmlToJson) {
                loadMain();
            } else {
                loadLib(index + 1);
            }
        };
        script.onerror = next;

        document.head.appendChild(script);

        // 网络卡住时 onerror 不一定回来，兜一层超时，避免页面一直空着
        setTimeout(function () {
            if (!settled && !window.xhtmlToJson) next();
        }, 6000);
    };

    loadLib(0);
})();
