const fs = require("node:fs");
const path = require("node:path");

const CATEGORIES = [
  { id: "luts", label: "LUT-lar", extensions: [".cube"] },
  { id: "transitions", label: "Keçidlər", extensions: [".mogrt"] },
  { id: "text", label: "Text boxlar", extensions: [".mogrt"] },
  { id: "subtitles", label: "Altyazılar", extensions: [".mogrt"] },
  { id: "effects", label: "Effektlər", extensions: [".mogrt", ".mov", ".mp4"] },
];

function scanLibrary(root) {
  return CATEGORIES.map((category) => {
    const folder = path.join(root, category.id);
    let entries = [];
    try {
      entries = fs.readdirSync(folder, { withFileTypes: true });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    const items = entries
      .filter((e) => e.isFile() && category.extensions.includes(path.extname(e.name).toLowerCase()))
      .map((e) => ({ name: path.parse(e.name).name, file: e.name }))
      .sort((a, b) => a.name.localeCompare(b.name, "az"));
    return { ...category, items };
  });
}

module.exports = { CATEGORIES, scanLibrary };
