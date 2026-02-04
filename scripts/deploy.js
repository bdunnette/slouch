import PouchDB from "pouchdb";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";
import mime from "mime-types";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_URL = process.env.DB_URL || "http://admin:admin@localhost:5984/sloth";
const BUILD_DIR = path.join(__dirname, "../build");
const DESIGN_DOC_ID = "_design/sloth";

async function deploy() {
  console.log("Building app...");
  execSync("bun run build", { stdio: "inherit" });

  const db = new PouchDB(DB_URL);

  console.log("Preparing design doc...");
  let designDoc;
  try {
    designDoc = await db.get(DESIGN_DOC_ID);
  } catch (err) {
    designDoc = { _id: DESIGN_DOC_ID, _attachments: {} };
  }

  // Reset attachments for clean deploy
  designDoc._attachments = {};
  console.log("Reading build files and patching paths...");

  function patchContent(content, prefixPath) {
    // Replace absolute /app/ paths with relative ones based on depth
    // Matches: "/app/", '/app/', and url(/app/)
    const patchedContent = content
      .replace(/(["'])\/app\//g, `$1${prefixPath}app/`)
      .replace(/url\(\/app\//g, `url(${prefixPath}app/`);

    // Replace base: "" with a dynamic check that finds the design doc root
    // This handles the random sveltekit variable suffixes like __sveltekit_1qzehxt
    return patchedContent.replace(/base\s*:\s*(["'])\1/g, (match, quote) => {
      return `base: window.location.pathname.substring(0, window.location.pathname.lastIndexOf("/"))`;
    });
  }

  function addFiles(dir, prefix = "") {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      const relPath = path.join(prefix, file).replace(/\\/g, "/");

      if (fs.statSync(fullPath).isDirectory()) {
        addFiles(fullPath, relPath);
      } else {
        let content = fs.readFileSync(fullPath);
        const contentType = mime.lookup(file) || "application/octet-stream";

        // Patch HTML, JS, CSS, and JSON files to use relative paths
        if (
          file.endsWith(".html") ||
          file.endsWith(".js") ||
          file.endsWith(".css") ||
          file.endsWith(".json")
        ) {
          const depth = relPath.split("/").filter(Boolean).length - 1;
          const prefixPath = depth === 0 ? "./" : "../".repeat(depth);
          const patched = patchContent(content.toString("utf8"), prefixPath);
          content = Buffer.from(patched, "utf8");
        }

        designDoc._attachments[relPath] = {
          content_type: contentType,
          data: content,
        };
      }
    }
  }

  addFiles(BUILD_DIR);

  console.log(`Deploying to ${DB_URL}...`);
  await db.put(designDoc);

  console.log("Deployment successful!");
  console.log(`App available at: ${DB_URL}/${DESIGN_DOC_ID}/index.html`);
}

deploy().catch((err) => {
  console.error("Deployment failed:", err);
  process.exit(1);
});
