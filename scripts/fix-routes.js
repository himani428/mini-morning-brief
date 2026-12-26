// Next.js needs a page.tsx per route. This adds a one-line one that points at your renamed file.
const fs = require("fs");
const path = require("path");
const app = path.join(__dirname, "..", "apps", "web", "src", "app");

for (const [folder, pattern] of [["", /^dashboard[ _-]?page\.tsx$/i], ["insights", /^insights?[ _-]?page\.tsx$/i]]) {
  const dir = path.join(app, folder);
  const route = path.join(dir, "page.tsx");
  const found = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
    .filter((f) => pattern.test(f))
    .sort((a, b) => fs.statSync(path.join(dir, b)).mtimeMs - fs.statSync(path.join(dir, a)).mtimeMs)[0];
  if (!found) {
    console.log(`/${folder}: ${fs.existsSync(route) ? "page.tsx present, no change" : "NO PAGE FILE FOUND in " + dir}`);
    continue;
  }
  if (fs.existsSync(route)) fs.copyFileSync(route, route + ".bak");
  fs.writeFileSync(route, `export { default } from "./${found.slice(0, -4)}";\n`);
  console.log(`/${folder}: now loads "${found}"`);
}
