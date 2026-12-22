import {key} from "./model.mjs";

const needle = document.querySelector("#needle");
const rows = [...document.querySelectorAll("#matches > li")].map(node => ({
  node,
  text: key(node.textContent.replace(/\s+/g," ")),
}));
function filter() {
  const words = key(needle.value).split(/\s+/);
  let found = 0;
  for (const {node, text} of rows) {
    node.hidden = !words.every(word => text.includes(word));
    if (!node.hidden) found++;
  }
  document.querySelector("#count").textContent = found
    ? `${found} of ${rows.length} shown`
    : "No matches. Try another title, artist or year.";
}
needle.addEventListener("input", filter);
document.querySelector("#clear").addEventListener("click", () => {
  needle.value = "";
  filter();
  needle.focus();
});
document.querySelector("#browse").hidden = false;
filter();
