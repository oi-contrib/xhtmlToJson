const { readFileSync } = require("fs");
const { join } = require("path");
// const { parseTemplate } = require("../src/index.js");
const { parseTemplate } = require("../dist/xhtmlToJson.js");

let template = readFileSync(join(__dirname, "./template.html"), {
    encoding: "utf8"
});
console.log(template);

let domTree = parseTemplate(template,false);

let xhtmlValue = domTree.valueOf();
console.log(xhtmlValue);

let xhtmlJson = domTree.toJson();
console.log(JSON.stringify(xhtmlJson, null, 2));