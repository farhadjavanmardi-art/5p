// Embeds i18n/de.json and i18n/en.json into app.html (between /*I18N_START*/ and /*I18N_END*/).
// Keys are the Persian texts as written in the code; edit the JSON files, then run: npm run build
import fs from "node:fs";
const here = (p) => new URL(p, import.meta.url);
const de = JSON.parse(fs.readFileSync(here("./de.json"), "utf8"));
const en = JSON.parse(fs.readFileSync(here("./en.json"), "utf8"));
const app = fs.readFileSync(here("../app.html"), "utf8");
const block = `/*I18N_START*/const I18N=${JSON.stringify({ de, en })};/*I18N_END*/`;
const out = app.replace(/\/\*I18N_START\*\/[\s\S]*?\/\*I18N_END\*\//, () => block);
if (out === app && !app.includes(block)) throw new Error("I18N markers not found in app.html");
fs.writeFileSync(here("../app.html"), out);
console.log(`app.html: ${Object.keys(de).length} German and ${Object.keys(en).length} English texts`);
