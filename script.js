// PROVA MASTER
// Demonstração local: os dados ficam salvos neste navegador.

const STORAGE_KEY = "prova_master_database";

let db = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  users: [
    {
      id: 1,
      name: "SUPER ADMIN",
      email: "admin@provamaster.com",
      password: "Master@2026",
      role: "SUPER ADMIN",
      status: "Aprovado"
    }
  ],
  tests: [],
  results: [],
  notifications: [
    { text: "Bem-vindo ao PROVA MASTER!", date: new Date().toLocaleString("pt-BR") }
  ],
  messages: [],
  files: []
};

let currentUser = null;
let provaAtual = null;

function salvar() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function login() {
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value;

  const user = db.users.find(u =>
    u.email.toLowerCase() === email &&
    u.password === password &&
    u.status === "Aprovado"
  );

  if (!user) {
    document.getElementById("loginMessage").textContent =
      "Dados incorretos ou cadastro ainda não aprovado.";
    return;
  }

  currentUser = user;
  document.getElementById("login").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");

  document.getElementById("userName").textContent = user.name;
  document.getElementById("userRole").textContent = user.role;
  document.getElementById("avatar").textContent = user.name[0].toUpperCase();

  configurarPermissoes();
  atualizar();
  mostrar("dashboard");
}

function solicitarCadastro() {
  abrirModal(`
    <h2>Solicitar cadastro</h2>
    <input id="newName" placeholder="Nome completo">
    <input id="newEmail" type="email" placeholder="E-mail">
    <input id="newPassword" type="password" placeholder="Crie uma senha">
    <select id="newRole">
      <option value="ALUNO">Aluno</option>
      <option value="PROFESSOR">Professor</option>
    </select>
    <button onclick="cadastrar()">Enviar solicitação</button>
  `);
}

function cadastrar() {
  const name = document.getElementById("newName").value.trim();
  const email = document.getElementById("newEmail").value.trim().toLowerCase();
  const password = document.getElementById("newPassword").value;
  const role = document.getElementById("newRole").value;

  if (!name || !email || password.length < 6) {
    alert("Preencha os campos. A senha precisa ter pelo menos 6 caracteres.");
    return;
  }

  if (db.users.some(u => u.email.toLowerCase() === email)) {
    alert("Este e-mail já está cadastrado.");
    return;
  }

  db.users.push({
    id: Date.now(),
    name,
    email,
    password,
    role,
    status: "Pendente"
  });

  notificar("Nova solicitação de cadastro: " + name);
  salvar();
  fecharModal();
  alert("Solicitação enviada! Aguarde a aprovação do administrador.");
}

function configurarPermissoes() {
  const admin = ["SUPER ADMIN", "ADMINISTRADOR"].includes(currentUser.role);

  document.querySelectorAll('nav button').forEach(button => {
    const texto = button.textContent;

    if (!admin && ["♙ Usuários", "▥ Relatórios", "▧ Arquivos"].some(x => texto.includes(x))) {
      button.classList.add("hidden");
    } else {
      button.classList.remove("hidden");
    }
  });
}

function sair() {
  currentUser = null;
  document.getElementById("app").classList.add("hidden");
  document.getElementById("login").classList.remove("hidden");
  document.getElementById("password").value = "";
}

function mostrar(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");

  const titulos = {
    dashboard: "Visão geral",
    provas: "Banco de provas",
    resultados: "Resultados",
    usuarios: "Gestão de usuários",
    notificacoes: "Notificações",
    chat: "Chat interno",
    arquivos: "Central de arquivos",
    relatorios: "Relatórios",
    resolver: "Realizar avaliação"
  };

  document.getElementById("pageTitle").textContent = titulos[id] || id;

  if (id === "provas") renderProvas();
  if (id === "resultados") renderResultados();
  if (id === "usuarios") renderUsuarios();
  if (id === "notificacoes") renderNotificacoes();
  if (id === "chat") renderChat();
  if (id === "arquivos") renderArquivos();
  if (id === "dashboard") atualizarDashboard();
}

function atualizar() {
  atualizarDashboard();
  renderProvas();
  renderResultados();
  renderUsuarios();
  renderNotificacoes();
  renderChat();
  renderArquivos();
}

function atualizarDashboard() {
  document.getElementById("totalUsers").textContent = db.users.length;
  document.getElementById("totalTests").textContent = db.tests.length;
  document.getElementById("totalResults").textContent = db.results.length;

  const media = db.results.length
    ? db.results.reduce((s, r) => s + r.score, 0) / db.results.length
    : 0;

  document.getElementById("average").textContent = media.toFixed(1) + "%";

  document.getElementById("recent").innerHTML =
    db.notifications.slice(-5).reverse().map(n => `
      <div class="message">
        <small>${n.date}</small>
        ${escapar(n.text)}
      </div>
    `).join("") || "Nenhuma atividade.";

  desenharGrafico();
}

function desenharGrafico() {
  const canvas = document.getElementById("chart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "#29364e";
  ctx.lineWidth = 1;

  for (let i = 0; i < 5; i++) {
    const y = 20 + i * 48;
    ctx.beginPath();
    ctx.moveTo(30, y);
    ctx.lineTo(w - 10, y);
    ctx.stroke();
  }

  const resultados = db.results.slice(-8);
  if (!resultados.length) {
    ctx.fillStyle = "#8e9bb4";
    ctx.font = "16px Arial";
    ctx.fillText("Realize provas para visualizar o gráfico.", 35, 130);
    return;
  }

  resultados.forEach((r, i) => {
    const largura = Math.max(20, (w - 70) / resultados.length - 12);
    const x = 40 + i * (w - 70) / resultados.length;
    const altura = r.score / 100 * 170;

    const grad = ctx.createLinearGradient(0, h - altura, 0, h);
    grad.addColorStop(0, "#31d7e9");
    grad.addColorStop(1, "#526dff");

    ctx.fillStyle = grad;
    ctx.fillRect(x, h - altura - 20, largura, altura);
  });
}

function novaProva() {
  if (!["SUPER ADMIN", "ADMINISTRADOR", "PROFESSOR"].includes(currentUser.role)) {
    alert("Você não tem permissão para criar provas.");
    return;
  }

  abrirModal(`
    <h2>Criar nova prova</h2>
    <input id="testName" placeholder="Nome da prova">
    <textarea id="testDescription" placeholder="Descrição da avaliação"></textarea>
    <p>Questões</p>
    <div id="questionFields"></div>
    <button class="secondary" onclick="adicionarQuestaoCampo()">+ Adicionar questão</button>
    <button onclick="salvarProva()">Salvar prova</button>
  `);

  adicionarQuestaoCampo();
}

function adicionarQuestaoCampo() {
  const area = document.getElementById("questionFields");
  const index = area.children.length;

  const div = document.createElement("div");
  div.className = "question";
  div.innerHTML = `
    <h3>Questão ${index + 1}</h3>
    <input class="q-text" placeholder="Enunciado da questão">
    <input class="q-a" placeholder="Alternativa A">
    <input class="q-b" placeholder="Alternativa B">
    <input class="q-c" placeholder="Alternativa C">
    <input class="q-d" placeholder="Alternativa D">
    <select class="q-correct">
      <option value="0">Resposta correta: A</option>
      <option value="1">Resposta correta: B</option>
      <option value="2">Resposta correta: C</option>
      <option value="3">Resposta correta: D</option>
    </select>
  `;

  area.appendChild(div);
}

function salvarProva() {
  const name = document.getElementById("testName").value.trim();
  const description = document.getElementById("testDescription").value.trim();

  const fields = [...document.querySelectorAll("#questionFields .question")];

  if (!name || fields.length === 0) {
    alert("Informe o nome e pelo menos uma questão.");
    return;
  }

  const questions = fields.map(f => ({
    text: f.querySelector(".q-text").value.trim(),
    options: [
      f.querySelector(".q-a").value.trim(),
      f.querySelector(".q-b").value.trim(),
      f.querySelector(".q-c").value.trim(),
      f.querySelector(".q-d").value.trim()
    ],
    correct: Number(f.querySelector(".q-correct").value)
  }));

  if (questions.some(q => !q.text || q.options.some(o => !o))) {
    alert("Preencha o enunciado e todas as alternativas.");
    return;
  }

  db.tests.push({
    id: Date.now(),
    name,
    description,
    questions,
    author: currentUser.name,
    date: new Date().toLocaleDateString("pt-BR")
  });

  notificar("Nova prova publicada: " + name);
  salvar();
  fecharModal();
  atualizar();
  alert("Prova criada com sucesso!");
}

function renderProvas() {
  const area = document.getElementById("testList");
  if (!area) return;

  area.innerHTML = db.tests.map(t => `
    <div class="test-card">
      <span class="tag">AVALIAÇÃO</span>
      <h3>${escapar(t.name)}</h3>
      <p>${escapar(t.description || "Sem descrição")}</p>
      <p>${t.questions.length} questões · Criada por ${escapar(t.author)}</p>
      <button onclick="iniciarProva(${t.id})">Realizar prova</button>
      ${["SUPER ADMIN", "ADMINISTRADOR", "PROFESSOR"].includes(currentUser.role)
        ? `<button class="secondary" onclick="excluirProva(${t.id})">Excluir</button>` : ""}
    </div>
  `).join("") || "<p>Nenhuma prova cadastrada ainda.</p>";
}

function iniciarProva(id) {
  provaAtual = db.tests.find(t => t.id === id);
  if (!provaAtual) return;

  document.getElementById("examTitle").textContent = provaAtual.name;

  document.getElementById("examQuestions").innerHTML =
    provaAtual.questions.map((q, i) => `
      <div class="question">
        <h3>${i + 1}. ${escapar(q.text)}</h3>
        ${q.options.map((o, j) => `
          <label>
            <input type="radio" name="question${i}" value="${j}">
            ${String.fromCharCode(65 + j)}) ${escapar(o)}
          </label>
        `).join("")}
      </div>
    `).join("");

  mostrar("resolver");
}

function corrigirProva() {
  if (!provaAtual) return;

  let acertos = 0;
  let respondidas = 0;

  provaAtual.questions.forEach((q, i) => {
    const resposta = document.querySelector(`input[name="question${i}"]:checked`);

    if (resposta) {
      respondidas++;
      if (Number(resposta.value) === q.correct) acertos++;
    }
  });

  const score = acertos / provaAtual.questions.length * 100;

  db.results.push({
    id: Date.now(),
    user: currentUser.name,
    test: provaAtual.name,
    score: Number(score.toFixed(1)),
    correct: acertos,
    total: provaAtual.questions.length,
    date: new Date().toLocaleDateString("pt-BR")
  });

  notificar(`${currentUser.name} concluiu ${provaAtual.name}: ${score.toFixed(1)}%.`);
  salvar();

  alert(
    `AVALIAÇÃO CONCLUÍDA!\n\n` +
    `Acertos: ${acertos}\n` +
    `Questões: ${provaAtual.questions.length}\n` +
    `Respondidas: ${respondidas}\n` +
    `Nota: ${score.toFixed(1)}%`
  );

  provaAtual = null;
  atualizar();
  mostrar("resultados");
}

function excluirProva(id) {
  if (!confirm("Deseja excluir esta prova?")) return;
  db.tests = db.tests.filter(t => t.id !== id);
  salvar();
  atualizar();
}

function renderResultados() {
  const area = document.getElementById("resultTable");
  if (!area) return;

  area.innerHTML = db.results.map(r => `
    <tr>
      <td>${escapar(r.user)}</td>
      <td>${escapar(r.test)}</td>
      <td>${r.score}%</td>
      <td>${escapar(r.date)}</td>
    </tr>
  `).join("") || `<tr><td colspan="4">Nenhum resultado registrado.</td></tr>`;
}

function novoUsuario() {
  if (currentUser.role !== "SUPER ADMIN") {
    alert("Somente o SUPER ADMIN pode cadastrar usuários diretamente.");
    return;
  }

  abrirModal(`
    <h2>Cadastrar usuário</h2>
    <input id="adminName" placeholder="Nome">
    <input id="adminEmail" type="email" placeholder="E-mail">
    <input id="adminPassword" type="password" placeholder="Senha">
    <select id="adminRole">
      <option>ADMINISTRADOR</option>
      <option>PROFESSOR</option>
      <option>ALUNO</option>
    </select>
    <button onclick="salvarUsuario()">Cadastrar usuário</button>
  `);
}

function salvarUsuario() {
  const name = document.getElementById("adminName").value.trim();
  const email = document.getElementById("adminEmail").value.trim().toLowerCase();
  const password = document.getElementById("adminPassword").value;
  const role = document.getElementById("adminRole").value;

  if (!name || !email || password.length < 6) {
    alert("Preencha todos os campos. A senha precisa ter pelo menos 6 caracteres.");
    return;
  }

  if (db.users.some(u => u.email.toLowerCase() === email)) {
    alert("Este e-mail já está cadastrado.");
    return;
  }

  db.users.push({
    id: Date.now(),
    name,
    email,
    password,
    role,
    status: "Aprovado"
  });

  notificar("Usuário cadastrado: " + name);
  salvar();
  fecharModal();
  atualizar();
}

function renderUsuarios() {
  const area = document.getElementById("userTable");
  if (!area) return;

  area.innerHTML = db.users.map(u => `
    <tr>
      <td>${escapar(u.name)}</td>
      <td>${escapar(u.email)}</td>
      <td>${escapar(u.role)}</td>
      <td>${escapar(u.status)}</td>
      <td>
        ${u.id !== currentUser.id && currentUser.role === "SUPER ADMIN"
          ? `
            ${u.status === "Pendente"
              ? `<button onclick="aprovarUsuario(${u.id})">Aprovar</button>` : ""}
            <button class="secondary" onclick="removerUsuario(${u.id})">Excluir</button>
          ` : "—"}
      </td>
    </tr>
  `).join("");
}

function aprovarUsuario(id) {
  const user = db.users.find(u => u.id === id);
  if (!user) return;

  user.status = "Aprovado";
  notificar("Cadastro aprovado: " + user.name);
  salvar();
  renderUsuarios();
}

function removerUsuario(id) {
  if (!confirm("Deseja remover este usuário?")) return;

  db.users = db.users.filter(u => u.id !== id);
  salvar();
  renderUsuarios();
}

function notificar(text) {
  db.notifications.push({
    text,
    date: new Date().toLocaleString("pt-BR")
  });
}

function renderNotificacoes() {
  const area = document.getElementById("notificationList");
  if (!area) return;

  area.innerHTML = db.notifications.slice().reverse().map(n => `
    <div class="message">
      <small>${escapar(n.date)}</small>
      ${escapar(n.text)}
    </div>
  `).join("") || "Nenhuma notificação.";
}

function enviarMensagem() {
  const input = document.getElementById("chatText");
  const text = input.value.trim();

  if (!text) return;

  db.messages.push({
    user: currentUser.name,
    text,
    date: new Date().toLocaleTimeString("pt-BR")
  });

  input.value = "";
  salvar();
  renderChat();
}

function renderChat() {
  const area = document.getElementById("messages");
  if (!area) return;

  area.innerHTML = db.messages.map(m => `
    <div class="message">
      <small>${escapar(m.user)} · ${escapar(m.date)}</small>
      ${escapar(m.text)}
    </div>
  `).join("") || "Nenhuma mensagem.";
}

function enviarArquivo() {
  const input = document.getElementById("fileInput");
  const file = input.files[0];

  if (!file) {
    alert("Selecione um arquivo.");
    return;
  }

  if (file.size > 1500000) {
    alert("Arquivo muito grande. Limite: 1,5 MB.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    db.files.push({
      name: file.name,
      type: file.type,
      data: reader.result,
      owner: currentUser.name
    });

    salvar();
    renderArquivos();
    input.value = "";
    alert("Arquivo adicionado!");
  };

  reader.readAsDataURL(file);
}

function renderArquivos() {
  const area = document.getElementById("fileList");
  if (!area) return;

  area.innerHTML = db.files.map((f, i) => `
    <div class="message">
      <strong>${escapar(f.name)}</strong>
      <p>Enviado por ${escapar(f.owner)}</p>
      <a href="${f.data}" download="${escapar(f.name)}">Abrir / baixar arquivo</a>
      ${["SUPER ADMIN", "ADMINISTRADOR"].includes(currentUser.role)
        ? `<button onclick="excluirArquivo(${i})">Excluir</button>` : ""}
    </div>
  `).join("") || "Nenhum arquivo enviado.";
}

function excluirArquivo(index) {
  if (!confirm("Excluir arquivo?")) return;
  db.files.splice(index, 1);
  salvar();
  renderArquivos();
}

function exportarCSV() {
  const linhas = [
    ["Aluno", "Prova", "Nota", "Data"],
    ...db.results.map(r => [r.user, r.test, r.score, r.date])
  ];

  const csv = linhas.map(l => l.map(v =>
    `"${String(v).replaceAll('"', '""')}"`
  ).join(";")).join("\n");

  baixar("relatorio_prova_master.csv", "\uFEFF" + csv, "text/csv;charset=utf-8");
}

function backup() {
  baixar(
    "backup_prova_master.json",
    JSON.stringify(db, null, 2),
    "application/json"
  );
}

function baixar(nome, conteudo, tipo) {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = nome;
  a.click();

  URL.revokeObjectURL(url);
}

function abrirModal(html) {
  document.getElementById("modalContent").innerHTML = html;
  document.getElementById("modal").classList.remove("hidden");
}

function fecharModal() {
  document.getElementById("modal").classList.add("hidden");
}

function escapar(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

document.getElementById("date").textContent =
  new Date().toLocaleDateString("pt-BR");

salvar();