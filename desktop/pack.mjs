import ts from "typescript";
import { readFileSync } from "node:fs";

// Keep the app self-contained. No local server or file-origin module loading.
const garden = readFileSync("style.css", "utf8").replace(/url\((node_modules[^)]+)\)/g,
  (_, path) => "url(data:font/woff2;base64," + readFileSync(path, "base64") + ")");
console.log(`<!doctype html><meta charset="utf-8"><style>
${garden}
${readFileSync("desktop/ring.css", "utf8")}
</style><canvas width="170" height="144"></canvas><div id="actions" hidden></div><script>
const modules = {};
function require(path) { return modules[path] }
`);
for (const name of ["pixel", "charms", "art", "icons", "desktop"]) {
  const source = readFileSync(name + ".ts", "utf8");
  const code = ts.transpile(source, {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS});
  console.log(`(function(exports){\n${code}\n})(modules["./${name}.js"] = {});`);
}
console.log("</script>");
