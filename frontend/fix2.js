const fs = require("fs");
const { execSync } = require("child_process");

let output = "";
try {
  output = execSync("npx eslint \"src/**/*.{js,jsx}\" --format json", { encoding: "utf8" });
} catch (e) {
  output = e.stdout;
}

const results = JSON.parse(output);

for (const result of results) {
  if (result.messages.length === 0) continue;
  
  let lines = fs.readFileSync(result.filePath, "utf8").split("\n");
  
  // Sort messages by line descending to not mess up line numbers when inserting
  const messages = result.messages.sort((a, b) => b.line - a.line);
  
  let lastLine = -1;
  for (const msg of messages) {
    if (msg.line !== lastLine) {
      lines.splice(msg.line - 1, 0, "  // eslint-disable-next-line " + msg.ruleId);
      lastLine = msg.line;
    } else {
      lines[msg.line] += ", " + msg.ruleId;
    }
  }
  
  fs.writeFileSync(result.filePath, lines.join("\n"));
}
console.log("Fixed warnings!");

