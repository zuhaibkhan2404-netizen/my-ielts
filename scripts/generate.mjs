// Usage: npm run generate -- reading 3   (writes 3 new original tests with Claude)
import fs from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { validate } from "./validate.mjs";

const [module, count = "1"] = process.argv.slice(2);
if (!["listening", "reading", "writing", "speaking"].includes(module)) {
  console.error("Usage: npm run generate -- <listening|reading|writing|speaking> [count]");
  process.exit(1);
}
const client = new Anthropic();
const dir = `content/${module}`;

for (let i = 0; i < Number(count); i++) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
  const next = Math.max(0, ...files.map((f) => Number(f.match(/\d+/)?.[0] ?? 0))) + 1;
  const used = files.map((f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8")).topic).join("; ");
  const example = fs.readFileSync(`${dir}/test-1.json`, "utf8");
  let feedback = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    const msg = await client.messages.stream({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 32000,
      messages: [{ role: "user", content:
        `Write a brand new, completely original IELTS-style ${module} test. Never copy or adapt any published test, book or article. ` +
        `Use new topics, different from: ${used}. Use the same JSON structure and difficulty as this example and title it "${module[0].toUpperCase() + module.slice(1)} Test ${next}". ` +
        `Reading and listening need exactly 40 questions numbered 1-40, and every gap answer must appear word for word in its text. ` +
        `Reply with JSON only.\n${feedback}\n<example>${example}</example>` }],
    }).finalMessage();
    try {
      const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
      const test = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
      const errors = validate(module, test);
      if (errors.length) throw new Error(errors.join("; "));
      fs.writeFileSync(`${dir}/test-${next}.json`, JSON.stringify(test, null, 1));
      console.log(`Wrote ${dir}/test-${next}.json. Read it once to check the answers before publishing.`);
      break;
    } catch (e) {
      console.warn(`Attempt ${attempt} rejected: ${e.message}`);
      feedback = `A previous attempt was rejected: ${e.message}`;
    }
  }
}
