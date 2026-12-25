const $ = (id) => document.getElementById(id);
let library = [];
let current = "luts";

function renderLibrary() {
  const nav = $("categories");
  const focused = nav.contains(document.activeElement);
  nav.replaceChildren(
    ...library.map((category) => {
      const button = document.createElement("button");
      const count = document.createElement("span");
      count.textContent = category.items.length;
      button.append(category.label, count);
      button.setAttribute("aria-current", String(category.id === current));
      button.addEventListener("click", () => {
        current = category.id;
        renderLibrary();
      });
      return button;
    })
  );
  if (focused) nav.querySelector('[aria-current="true"]').focus();

  const category = library.find((c) => c.id === current);
  $("title").textContent = category.label;
  $("items").replaceChildren(
    ...category.items.map((item) => {
      const li = document.createElement("li");
      li.textContent = item.name;
      return li;
    })
  );
  $("empty").hidden = category.items.length > 0;
  $("empty").textContent = `Bu bölmə hələ boşdur. "Qovluğu aç" düyməsini bas və ${category.extensions.join(", ")} fayllarını ora at.`;
}

function renderPremiere({ connected, version }) {
  $("premiere").textContent = connected ? `Premiere qoşulub${version ? ` (${version})` : ""}` : "Premiere qoşulmayıb";
  $("premiere").classList.toggle("on", connected);
  $("test").disabled = !connected;
}

function renderProblem(text) {
  $("problem").textContent = text;
  $("problem").hidden = !text;
}

function showResult(text, bad = false) {
  $("result").textContent = text;
  $("result").classList.toggle("bad", bad);
  $("result").hidden = false;
}

$("folder").addEventListener("click", () => neo.openFolder(current).catch((error) => showResult(error.message, true)));
$("test").addEventListener("click", async () => {
  const reply = await neo.testPremiere();
  if (!reply.ok) return showResult(reply.error, true);
  const { project, sequence } = reply.data;
  showResult(`Premiere cavab verdi. Layihə: ${project || "açıq deyil"}. Sequence: ${sequence || "açıq deyil"}.`);
});
window.addEventListener("focus", async () => {
  library = await neo.library();
  renderLibrary();
});

neo.onPremiere(renderPremiere);
neo.onProblem(renderProblem);
neo.state().then((state) => {
  $("version").textContent = state.version;
  library = state.library;
  renderLibrary();
  renderPremiere(state.premiere);
  renderProblem(state.problem);
});
