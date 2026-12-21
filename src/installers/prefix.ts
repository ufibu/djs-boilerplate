import path from "path";
import fs from "fs-extra";
import type { InstallerFn } from "../types.js";
import { copyExtras, patch } from "../utils.js";

export const prefixInstaller: InstallerFn = (projectDir, codeDir, ctx) => {
  copyExtras("prefix", ctx.language, codeDir);

  const ext = ctx.ext;
  const indexPath = path.join(codeDir, `index.${ext}`);
  let content = fs.readFileSync(indexPath, "utf-8");

  if (ctx.useTypescript) {
    content = patch(
      content,
      `import { loadHelpers } from "./handlers/helpers.js";`,
      `import { loadHelpers } from "./handlers/helpers.js";\nimport { loadPrefixCommands } from "./handlers/commands.js";`
    );

    content = patch(
      content,
      `    GatewayIntentBits.Guilds,`,
      `    GatewayIntentBits.Guilds,\n    GatewayIntentBits.GuildMessages,\n    GatewayIntentBits.MessageContent,`
    );

    content = patch(
      content,
      `  await loadHelpers(client);`,
      `  await loadHelpers(client);\n  await loadPrefixCommands(client);`
    );

    const clientPath = path.join(codeDir, "types", "client.ts");
    let clientContent = fs.readFileSync(clientPath, "utf-8");
    clientContent = patch(
      clientContent,
      `import { Client, ClientOptions, Collection } from "discord.js";`,
      `import { Client, ClientOptions, Collection } from "discord.js";\nimport type { PrefixCommand } from "./command.js";`
    );
    clientContent = patch(
      clientContent,
      `  owner: string;`,
      `  owner: string;\n  prefix: string;\n  prefixCommands: Collection<string, PrefixCommand> = new Collection();`
    );
    clientContent = patch(
      clientContent,
      `    this.owner = process.env.OWNER_ID || "";`,
      `    this.owner = process.env.OWNER_ID || "";\n    this.prefix = process.env.PREFIX || "!";`
    );
    fs.writeFileSync(clientPath, clientContent, "utf-8");
  } else {
    content = patch(
      content,
      `const { loadHelpers } = require("./handlers/helpers");`,
      `const { loadHelpers } = require("./handlers/helpers");\nconst { loadPrefixCommands } = require("./handlers/commands");`
    );

    content = patch(
      content,
      `    GatewayIntentBits.Guilds,`,
      `    GatewayIntentBits.Guilds,\n    GatewayIntentBits.GuildMessages,\n    GatewayIntentBits.MessageContent,`
    );

    content = patch(
      content,
      `async function main() {`,
      `client.prefixCommands = new Collection();\nclient.prefix = process.env.PREFIX || "!";\n\nasync function main() {`
    );

    content = patch(
      content,
      `  await loadHelpers(client);`,
      `  await loadHelpers(client);\n  await loadPrefixCommands(client);`
    );
  }

  fs.writeFileSync(indexPath, content, "utf-8");

  const envPath = path.join(projectDir, ".env.example");
  fs.appendFileSync(envPath, "PREFIX=!\n");
};
