// The command of the Agent Skill. `npm run build:skill` bundles it with its dependencies into one file.
import { checkWithAgent } from "../lib/agent.ts";

const [document, rules, folder] = process.argv.slice(2);
try {
  if (!folder) throw new Error("Usage: node check.mjs <document.docx> <rules.txt> <work folder>");
  console.log(await checkWithAgent(document, rules, folder));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
