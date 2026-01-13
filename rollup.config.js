const pluginCommonjs = require("@rollup/plugin-commonjs")

const pkg = require("./package.json")

module.exports = {
    input: "./src/index.js",
    output: {
        name: 'xhtmlToJson',
        file: "./dist/xhtmlToJson.js",
        format: "umd",
        banner: `/*!
 * xhtmlToJson v${pkg.version}
 * git+https://github.com/oi-contrib/xhtmlToJson.git
 */`
    },
    plugins: [
        pluginCommonjs()
    ]
}
