const estadoInicial = () => ({
  apoio: 50,
  recursos: 3,
  exposicao: 12,
  dia: 1,
  liderAtual: 0,
  encerrado: false,
  equipe: ["Mara — liderança", "Ivo — segunda pessoa", "Nina — organização", "Caio — comunicação"]
});

let estado = estadoInicial();

const eventos = [
  {
    titulo: "Uma porta entreaberta",
    texto: "Um grupo de moradores oferece um lugar seguro para famílias deslocadas. A rede precisa decidir se transforma a promessa em cuidado concreto.",
    fase: "A cidade responde"
  },
  {
    titulo: "A informação circula",
    texto: "Documentos apontam para abusos do regime, mas parte da população teme que a divulgação provoque mais vigilância. A confiança se constrói com responsabilidade.",
    fase: "A cidade observa"
  },
  {
    titulo: "O aliado improvável",
    texto: "Uma associação civil propõe cooperação, mas exige transparência e limites claros. A rede terá de escolher entre controle e legitimidade.",
    fase: "A rede cresce"
  },
  {
    titulo: "Sinais na escuta",
    texto: "Há indícios de que alguém vazou uma reunião. Sem provas, acusar uma pessoa pode romper a rede; ignorar o sinal pode elevar a exposição.",
    fase: "Confiança em teste"
  }
];

const resultados = {
  abrigo: { apoio: 9, recursos: -1, exposicao: -2, texto: "A rede priorizou proteção. Famílias passam a enxergar uma organização que cuida antes de pedir confiança." },
  provas: { apoio: 7, recursos: 0, exposicao: 8, texto: "As provas alcançaram a cidade. A narrativa oficial perde força, mas o aparato de vigilância passa a procurar padrões." },
  dialogo: { apoio: 5, recursos: 1, exposicao: 1, texto: "A aliança foi construída com compromissos públicos. O crescimento é mais lento, mas a rede ganha fôlego." }
};

function limitar(valor) { return Math.max(0, Math.min(100, valor)); }

function atualizarTela() {
  document.querySelector("#apoio").textContent = estado.apoio;
  document.querySelector("#recursos").textContent = estado.recursos;
  document.querySelector("#exposicao").textContent = estado.exposicao;
  document.querySelector("#dia").textContent = estado.dia;
  const lista = document.querySelector("#equipe");
  lista.innerHTML = estado.equipe.map((pessoa, indice) => `<li class="${indice === estado.liderAtual ? "lider" : ""}">${indice === estado.liderAtual ? "Liderança: " : ""}${pessoa}</li>`).join("");
}

function mostrarEvento(evento, consequencia) {
  document.querySelector("#fase").textContent = evento.fase;
  document.querySelector("#titulo-evento").textContent = evento.titulo;
  document.querySelector("#texto-evento").textContent = evento.texto;
  document.querySelector("#consequencia").textContent = consequencia;
}

function encerrar(texto) {
  estado.encerrado = true;
  document.querySelectorAll("[data-acao]").forEach((botao) => { botao.disabled = true; });
  mostrarEvento({ fase: "Fim da campanha", titulo: "A rede precisa recomeçar", texto }, "Recomece para testar uma nova sucessão de escolhas.");
}

function verificarConsequencias() {
  if (estado.exposicao >= 100) {
    if (estado.liderAtual < estado.equipe.length - 1) {
      estado.liderAtual += 1;
      estado.exposicao = 38;
      mostrarEvento({ fase: "Sucessão", titulo: "A liderança caiu", texto: "A perseguição alcançou a liderança atual. A rede sobrevive porque a segunda pessoa assume, carregando a confiança e as cicatrizes da campanha." }, `Agora ${estado.equipe[estado.liderAtual].split(" — ")[0]} conduz a rede.`);
      return true;
    }
    encerrar("Sem uma nova pessoa para assumir, a rede se dispersa. A história não termina: ela deixa lições para uma próxima campanha.");
    return true;
  }
  if (estado.apoio >= 80 && estado.dia >= 5) {
    encerrar("A rede conquistou legitimidade suficiente para exigir uma transição democrática. O próximo desafio não é governar sozinha, mas devolver o poder à sociedade.");
    document.querySelector("#fase").textContent = "Vitória provisória";
    document.querySelector("#titulo-evento").textContent = "Depois da queda";
    return true;
  }
  if (estado.apoio <= 0 || estado.recursos <= 0) {
    encerrar("Sem apoio ou recursos, a rede não consegue proteger as pessoas que diz representar. A reconstrução começa por recuperar confiança.");
    return true;
  }
  return false;
}

function jogar(acao) {
  if (estado.encerrado) return;
  const resultado = resultados[acao];
  estado.apoio = limitar(estado.apoio + resultado.apoio);
  estado.recursos = limitar(estado.recursos + resultado.recursos);
  estado.exposicao = limitar(estado.exposicao + resultado.exposicao);
  estado.dia += 1;
  atualizarTela();
  if (verificarConsequencias()) return;
  const evento = eventos[(estado.dia - 2) % eventos.length];
  mostrarEvento(evento, resultado.texto);
}

document.querySelectorAll("[data-acao]").forEach((botao) => {
  botao.addEventListener("click", () => jogar(botao.dataset.acao));
});

document.querySelector("#reiniciar").addEventListener("click", () => {
  estado = estadoInicial();
  document.querySelectorAll("[data-acao]").forEach((botao) => { botao.disabled = false; });
  atualizarTela();
  mostrarEvento({ fase: "A cidade observa", titulo: "A primeira reunião", texto: "Uma pequena rede se reúne num antigo cinema. Há pouco recurso, muita esperança e um suspeito silêncio vindo de fora." }, "Escolha uma ação para definir o tom da campanha.");
});

atualizarTela();
