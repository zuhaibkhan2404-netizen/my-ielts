import fs from "node:fs";
import { validate } from "./validate.mjs";

let bad = 0, total = 0;
for (const module of ["listening", "reading", "writing", "speaking"])
  for (const file of fs.readdirSync(`content/${module}`).filter((f) => f.endsWith(".json"))) {
    total++;
    for (const e of validate(module, JSON.parse(fs.readFileSync(`content/${module}/${file}`, "utf8")))) {
      console.error(`${module}/${file}: ${e}`);
      bad++;
    }
  }
console.log(`Checked ${total} tests, ${bad} problem(s).`);
process.exit(bad ? 1 : 0);
