const KEY = "PROVA_MASTER_SEM_LOGIN";

let db = JSON.parse(localStorage.getItem(KEY)) || {
  tests: [],
  results: [],
  notifications: [],
  messages: [],
  files: []
};

let currentTest = null;

function save() {
  localStorage.setItem(KEY, JSON.stringify(db));
}

function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");

  const titles = {
    inicio: "Visão geral",
    provas: "Banco de provas",
    criar: "Criar prova",
    resolver: "Realizar avaliação",
    resultados: "Resultados",
    notificacoes: "Notificações",
    chat: "Chat interno",
    arquivos: "Central de arquivos",
    relatorios: "Relatórios"
  };

  document.getElementById("pageTitle").textContent = titles[id] || id;

  if (id === "provas") renderTests();
  if (id === "resultados") renderResults();
  if (id === "notificacoes") renderNotifications();
  if (id === "chat") renderMessages();
  if (id === "arquivos") renderFiles();
  if (id === "inicio") updateDashboard();
}

function addQuestion() {
  const area = document.getElementById("questionFields");
  const n = area.children.length + 1;

  const div = document.createElement("div");
  div.className = "question";

  div.innerHTML = `
    <h3>Questão ${n}</h3>
    <input class="q-text" placeholder="Digite o enunciado">
    <input class="q-option" placeholder="Alternativa A">
    <input class="q-option" placeholder="Alternativa B">
    <input class="q-option" placeholder="Alternativa C">
    <input class="q-option" placeholder="Alternativa D">

    <select class="q-correct">
      <option value="0">Resposta correta: A</option>
      <option value="1">Resposta correta: B</option>
      <option value="2">Resposta correta: C</option>
      <option value="3">Resposta correta: D</option>
    </select>
  `;

  area.appendChild(div);
}

function saveTest() {
  const name = document.getElementById("testName").value.trim();
  const description = document.getElementById("testDescription").value.trim();
  const fields = [...document.querySelectorAll("#questionFields .question")];

  if (!name || fields.length === 0) {
    alert("Informe o nome da prova e adicione questões.");
    return;
  }

  const questions = fields.map(f => ({
    text: f.querySelector(".q-text").value.trim(),
    options: [...f.querySelectorAll(".q-option")].map(x => x.value.trim()),
    correct: Number(f.querySelector(".q-correct").value)
  }));

  if (questions.some(q => !q.text || q.options.some(o => !o))) {
    alert("Preencha todas as questões e alternativas.");
    return;
  }

  db.tests.push({
    id: Date.now(),
    name,
    description,
    questions,
    date: new Date().toLocaleDateString("pt-BR")
  });

  notify("Uma nova prova foi criada: " + name);
  save();

  document.getElementById("testName").value = "";
  document.getElementById("testDescription").value = "";
  document.getElementById("questionFields").innerHTML = "";

  alert("Prova publicada com sucesso!");
  showPage("provas");
}

function renderTests() {
  const area = document.getElementById("testList");

  area.innerHTML = db.tests.map(t => `
    <div class="test-card">
      <span class="tag">AVALIAÇÃO</span>
      <h3>${escapeHTML(t.name)}</h3>
      <p>${escapeHTML(t.description || "Avaliação disponível.")}</p>
      <p>${t.questions.length} questões · ${escapeHTML(t.date)}</p>
      <button onclick="startTest(${t.id})">Começar prova</button>
      <button class="secondary" onclick="deleteTest(${t.id})">Excluir</button>
    </div>
  `).join("") || "<p>Nenhuma prova cadastrada.</p>";
}

function startTest(id) {
  currentTest = db.tests.find(t => t.id === id);
  if (!currentTest) return;

  document.getElementById("examTitle").textContent = currentTest.name;

  document.getElementById("examQuestions").innerHTML =
    currentTest.questions.map((q, i) => `
      <div class="question">
        <h3>${i + 1}. ${escapeHTML(q.text)}</h3>
        ${q.options.map((o, j) => `
          <label>
            <input type="radio" name="q${i}" value="${j}">
            ${String.fromCharCode(65 + j)}) ${escapeHTML(o)}
          </label>
        `).join("")}
      </div>
    `).join("");

  showPage("resolver");
}

function finishTest() {
  if (!currentTest) return;

  let correct = 0;

  currentTest.questions.forEach((q, i) => {
    const answer = document.querySelector(`input[name="q${i}"]:checked`);

    if (answer && Number(answer.value) === q.correct) {
      correct++;
    }
  });

  const total = currentTest.questions.length;
  const score = Number((correct / total * 100).toFixed(1));

  db.results.push({
    id: Date.now(),
    name: "Participante",
    test: currentTest.name,
    correct,
    total,
    score,
    date: new Date().toLocaleDateString("pt-BR")
  });

  notify(`Uma prova foi concluída com nota ${score}%.`);
  save();

  alert(
    `PROVA CONCLUÍDA!\n\n` +
    `Acertos: ${correct}/${total}\n` +
    `Nota final: ${score}%`
  );

  currentTest = null;
  updateDashboard();
  showPage("resultados");
}

function deleteTest(id) {
  if (!confirm("Tem certeza que deseja excluir esta prova?")) return;

  db.tests = db.tests.filter(t => t.id !== id);
  save();
  renderTests();
  updateDashboard();
}

function renderResults() {
  const area = document.getElementById("resultTable");

  area.innerHTML = db.results.map(r => `
    <tr>
      <td>${escapeHTML(r.name)}</td>
      <td>${escapeHTML(r.test)}</td>
      <td>${r.score}%</td>
      <td>${escapeHTML(r.date)}</td>
    </tr>
  `).join("") || `<tr><td colspan="4">Nenhum resultado disponível.</td></tr>`;
}

function notify(text) {
  db.notifications.push({
    text,
    date: new Date().toLocaleString("pt-BR")
  });
}

function renderNotifications() {
  document.getElementById("notificationList").innerHTML =
    db.notifications.slice().reverse().map(n => `
      <div class="message">
        <small>${escapeHTML(n.date)}</small>
        ${escapeHTML(n.text)}
      </div>
    `).join("") || "Nenhuma notificação.";
}

function sendMessage() {
  const input = document.getElementById("chatText");
  const text = input.value.trim();

  if (!text) return;

  db.messages.push({
    author: "Participante",
    text,
    date: new Date().toLocaleTimeString("pt-BR")
  });

  input.value = "";
  save();
  renderMessages();
}

function renderMessages() {
  document.getElementById("messages").innerHTML =
    db.messages.map(m => `
      <div class="message">
        <small>${escapeHTML(m.author)} · ${escapeHTML(m.date)}</small>
        ${escapeHTML(m.text)}
      </div>
    `).join("") || "Nenhuma mensagem ainda.";
}

function uploadFile() {
  const input = document.getElementById("fileInput");
  const file = input.files[0];

  if (!file) {
    alert("Escolha um arquivo.");
    return;
  }

  if (file.size > 1000000) {
    alert("O limite é 1 MB por arquivo.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    db.files.push({
      name: file.name,
      data: reader.result
    });

    save();
    renderFiles();
    input.value = "";
    alert("Arquivo adicionado!");
  };

  reader.readAsDataURL(file);
}

function renderFiles() {
  document.getElementById("fileList").innerHTML =
    db.files.map((f, i) => `
      <div class="message">
        <strong>${escapeHTML(f.name)}</strong>
        <p><a href="${f.data}" download="${escapeHTML(f.name)}">Abrir arquivo</a></p>
        <button onclick="deleteFile(${i})">Excluir</button>
      </div>
    `).join("") || "Nenhum arquivo enviado.";
}

function deleteFile(index) {
  db.files.splice(index, 1);
  save();
  renderFiles();
}

function updateDashboard() {
  document.getElementById("totalTests").textContent = db.tests.length;

  document.getElementById("totalQuestions").textContent =
    db.tests.reduce((s, t) => s + t.questions.length, 0);

  document.getElementById("totalResults").textContent = db.results.length;

  const average = db.results.length
    ? db.results.reduce((s, r) => s + r.score, 0) / db.results.length
    : 0;

  document.getElementById("average").textContent = average.toFixed(1) + "%";

  document.getElementById("recent").innerHTML =
    db.notifications.slice(-5).reverse().map(n => `
      <div class="message">
        <small>${escapeHTML(n.date)}</small>
        ${escapeHTML(n.text)}
      </div>
    `).join("") || "Nenhuma atividade registrada.";

  drawChart();
}

function drawChart() {
  const canvas = document.getElementById("chart");
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "#29364e";

  for (let i = 0; i < 5; i++) {
    const y = 20 + i * 50;
    ctx.beginPath();
    ctx.moveTo(30, y);
    ctx.lineTo(w - 10, y);
    ctx.stroke();
  }

  if (!db.results.length) {
    ctx.fillStyle = "#8d9bb5";
    ctx.font = "16px Arial";
    ctx.fillText("Seus resultados aparecerão aqui.", 35, 130);
    return;
  }

  db.results.slice(-8).forEach((r, i, arr) => {
    const width = Math.max(15, (w - 70) / arr.length - 12);
    const x = 40 + i * (w - 70) / arr.length;
    const height = r.score / 100 * 180;

    const gradient = ctx.createLinearGradient(0, h, 0, h - height);
    gradient.addColorStop(0, "#526dff");
    gradient.addColorStop(1, "#35d9e8");

    ctx.fillStyle = gradient;
    ctx.fillRect(x, h - height - 20, width, height);
  });
}

function exportCSV() {
  const rows = [
    ["Participante", "Prova", "Acertos", "Total", "Nota", "Data"],
    ...db.results.map(r => [r.name, r.test, r.correct, r.total, r.score, r.date])
  ];

  const csv = rows.map(row =>
    row.map(v => `"${String(v).replaceAll('"', '""')}"`).join(";")
  ).join("\n");

  downloadFile("resultados_prova_master.csv", "\uFEFF" + csv, "text/csv");
}

function backup() {
  downloadFile(
    "backup_prova_master.json",
    JSON.stringify(db, null, 2),
    "application/json"
  );
}

function downloadFile(name, content, type) {
  const blob = new Blob([content], {type});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = name;
  a.click();

  URL.revokeObjectURL(url);
}

function closeModal() {
  document.getElementById("modal").classList.add("hidden");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

document.getElementById("today").textContent =
  new Date().toLocaleDateString("pt-BR");

save();
updateDashboard();
