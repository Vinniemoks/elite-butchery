/* Loads the site's own scripts in Node, with just enough of a browser around them. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const write = (f, s) => fs.writeFileSync(path.join(root, f), s);
function load() {
  const win = { document: { documentElement: { setAttribute() {}, removeAttribute() {} } }, fetch, AbortController, setTimeout, clearTimeout };
  win.window = win;
  vm.createContext(win);
  ["data", "live", "store", "catalog"].forEach((n) => vm.runInContext(read(`assets/js/${n}.js`), win));
  return win;
}
module.exports = { root, read, write, load };
