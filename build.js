const fs = require("fs");
const path = require("path");

const { version } = require("./package.json");
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`version must be x.y.z, got ${version}`);
  process.exit(1);
}

const root = __dirname;
const files = ["index.html", "app.js", "styles.css", "sw.js", "manifest.webmanifest", "icon.svg"];
const expected = {
  "index.html": `Yarn Stock ${version}`,
  "app.js": `const APP_VERSION = "${version}"`,
  "sw.js": `const CACHE="yarn-stock-${version}"`
};

for (const [file, needle] of Object.entries(expected)) {
  const text = fs.readFileSync(path.join(root, file), "utf8");
  if (!text.includes(needle)) {
    console.error(`${file} does not contain ${JSON.stringify(needle)}`);
    process.exit(1);
  }
}

const dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
for (const file of files) {
  fs.copyFileSync(path.join(root, file), path.join(dist, file));
}

console.log(`built yarn-stock-pwa ${version} -> dist/`);
