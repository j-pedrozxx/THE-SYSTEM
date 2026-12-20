const EXTRA_OPTIONS = {
  instrumento: {
    label: "Instrumento Musical",
    domain: "study",
    measures: ["Prática básica de acordes", "Treino de ritmo/metrônomo", "Música completa tocada", "Improviso / ouvido musical"]
  },
  desenho: {
    label: "Desenho / Ilustração",
    domain: "design",
    measures: ["Esboço rápido (lineart)", "Estudo de luz e sombra", "Arte finalizada", "Design de personagem/objeto"]
  },
  cubo: {
    label: "Cubo Mágico",
    domain: "dev",
    measures: ["Resolvido abaixo de 3 min", "Resolvido abaixo de 2 min", "Resolvido abaixo de 1 min", "Recorde pessoal batido"]
  },
  corrida: {
    label: "Corrida / Caminhada",
    domain: "fitness",
    measures: ["2 km concluídos", "5 km concluídos", "8 km concluídos", "10 km ou mais"]
  },
  leitura: {
    label: "Leitura de Livro",
    domain: "study",
    measures: ["10 páginas lidas", "25 páginas lidas", "1 capítulo completo", "Livro finalizado"]
  },
  idioma: {
    label: "Prática de Idioma",
    domain: "study",
    measures: ["Vocabulário / flashcards", "Escuta ativa (áudio/vídeo)", "Leitura em outro idioma", "Conversação real"]
  }
};

const DOMAIN_META = {
  dev: {
    label: "Desenvolvimento",
    stat: "INT",
    secondaryStat: "AGI",
    applicability: (topic) => `Com ${topic}, você aprimora raciocínio lógico, resolução de problemas e execução técnica.`,
    nextQuest: (topic) => `Aplicar ${topic} em um desafio prático de 15 min.`
  },
  design: {
    label: "UI/UX & Arte",
    stat: "PER",
    secondaryStat: "AGI",
    applicability: (topic) => `Praticando ${topic}, você refina percepção visual, proporção e criatividade aplicada.`,
    nextQuest: (topic) => `Fazer uma variação rápida de ${topic} com foco em acabamento.`
  },
  data: {
    label: "Dados & SQL",
    stat: "INT",
    secondaryStat: "WIS",
    applicability: (topic) => `Dominando ${topic}, você estrutura informações com clareza e evita gargalos reais.`,
    nextQuest: (topic) => `Revisar uma query ou modelo envolvendo ${topic}.`
  },
  fitness: {
    label: "Saúde & Físico",
    stat: "STR",
    secondaryStat: "WIS",
    applicability: (topic) => `Com ${topic}, você eleva resistência física, disposição diária e foco mental.`,
    nextQuest: (topic) => `Beber água e fazer 5 min de alongamento pós-treino.`
  },
  study: {
    label: "Estratégia & Habilidade",
    stat: "WIS",
    secondaryStat: "PER",
    applicability: (topic) => `Evoluindo em ${topic}, você expande repertório pessoal e disciplina fora da zona de conforto.`,
    nextQuest: (topic) => `Repetir uma sessão curta de ${topic} amanhã para fixar.`
  }
};

class RewardEngine {
  evaluateSession({ topic, domain, minutes, streak, isExtra = false }) {
    const meta = DOMAIN_META[domain] || DOMAIN_META.dev;
    const streakMult = 1 + Math.min(streak, 30) * 0.025;
    const extraMult = isExtra ? 1.1 : 1.0;
    const xp = Math.round(minutes * 5 * streakMult * extraMult);
    const gold = Math.max(15, Math.round(minutes * 1.6 * extraMult));
    const statGain = minutes >= 25 ? 2 : 1;
    const percentile = Math.min(97, Math.max(58, Math.round(62 + Math.log2(minutes + 2) * 5.2 + Math.min(streak, 12) * 1.4)));

    return {
      topic,
      domain,
      domainLabel: isExtra ? `${meta.label} (Extra)` : meta.label,
      minutes,
      xp,
      gold,
      primaryStat: meta.stat,
      secondaryStat: meta.secondaryStat,
      statGain,
      percentile,
      applicability: meta.applicability(topic),
      nextQuest: meta.nextQuest(topic),
      narration: isExtra
        ? `Atividade extra registrada: ${topic}, por ${minutes} minutos. Você ganhou ${xp} de experiência e ${gold} moedas.`
        : `Missão concluída. Você dedicou ${minutes} minutos a ${topic}. Você superou cerca de ${percentile} por cento dos praticantes hoje e ganhou ${xp} de experiência.`
    };
  }
}
