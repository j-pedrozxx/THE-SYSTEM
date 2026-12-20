const STORAGE_KEY = "the_system_2027_v2_state";

const EQUIPMENT_CATALOG = [
  { id: "eq_time", name: "Ampulheta do Foco", reqStreak: 3, bonus: "+10% de bônus de tempo/XP em missões", type: "time" },
  { id: "eq_content", name: "Lâmina da Eficiência", reqStreak: 7, bonus: "-15% de conteúdo exigido em dias corridos", type: "content" },
  { id: "eq_rest", name: "Capa do Descanso", reqStreak: 14, bonus: "1 Dia de Folga protegido sem perder streak", type: "rest" },
  { id: "eq_shield", name: "Escudo da Patente", reqStreak: 21, bonus: "Proteção contra rebaixamento e perda de moedas/XP", type: "shield" },
  { id: "eq_crown", name: "Coroa da Consistência", reqStreak: 30, bonus: "Desbloqueia edição do Sistema & +25% Ouro", type: "unlock" }
];

const DEFAULT_STATE = {
  calibrated: false,
  lockStreakTarget: 30,
  player: {
    name: "Jogador",
    title: "Desenvolvedor em Construção",
    goal2027: "Lançar portfólio sólido, dominar full-stack e fechar projetos reais em 2027.",
    primaryDomain: "dev",
    dailyGoalMin: 60,
    xp: 0,
    gold: 120,
    streak: 3,
    penalty: false,
    penaltyMsg: "",
    shieldActive: true,
    restDaysAvailable: 0,
    stats: { INT: 14, STR: 10, AGI: 12, PER: 13, WIS: 12 },
    titles: ["Despertado", "Arquiteto Noturno"]
  },
  dailyQuests: [
    { id: "q1", title: "Deep Work Técnico (45 min)", domain: "dev", minutes: 45, done: false },
    { id: "q2", title: "Treino Físico / Mobilidade (30 min)", domain: "fitness", minutes: 30, done: false },
    { id: "q3", title: "Revisão de Arquitetura ou Design (20 min)", domain: "design", minutes: 20, done: false }
  ],
  shopItems: [
    { id: "s1", name: "30 min de Jogo Livre", desc: "Sessão sem culpa após concluir missão principal.", cost: 80 },
    { id: "s2", name: "Café Especial / Lanche", desc: "Recompensa física para dias de alta consistência.", cost: 110 },
    { id: "s3", name: "Livro Técnico / E-book", desc: "Investimento direto na biblioteca de 2027.", cost: 220 }
  ],
  logs: [
    { timestamp: "2026-12-19 19:30", topic: "Modelagem DER & MySQL", domain: "Dados & SQL", minutes: 40, xp: 218, percentile: 84 }
  ]
};

class StateManager {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)); }
  reset() { this.state = structuredClone(DEFAULT_STATE); this.save(); }

  canEditCalibration() {
    if (!this.state.calibrated) return true;
    return this.state.player.streak >= this.state.lockStreakTarget;
  }

  getUnlockedEquipment() {
    const streak = this.state.player.streak;
    return EQUIPMENT_CATALOG.map((eq) => ({
      ...eq,
      unlocked: streak >= eq.reqStreak
    }));
  }

  getLevelInfo() {
    const xp = Math.max(0, this.state.player.xp);
    const xpPerLevel = 250;
    const level = Math.floor(xp / xpPerLevel) + 1;
    const currentInLevel = xp % xpPerLevel;
    const pct = Math.round((currentInLevel / xpPerLevel) * 100);
    let rank = "E";
    if (level >= 20) rank = "S";
    else if (level >= 14) rank = "A";
    else if (level >= 9) rank = "B";
    else if (level >= 5) rank = "C";
    else if (level >= 3) rank = "D";
    return { level, currentInLevel, xpPerLevel, pct, rank };
  }

  applyReward(reward) {
    const p = this.state.player;
    const beforeLevel = this.getLevelInfo().level;

    const eqBonusTime = p.streak >= 3 ? 1.1 : 1.0;
    const finalXp = Math.round(reward.xp * eqBonusTime);
    const finalGold = p.streak >= 30 ? Math.round(reward.gold * 1.25) : reward.gold;

    p.xp += finalXp;
    p.gold += finalGold;
    p.stats[reward.primaryStat] = (p.stats[reward.primaryStat] || 10) + reward.statGain;
    p.stats[reward.secondaryStat] = (p.stats[reward.secondaryStat] || 10) + 1;

    const afterLevel = this.getLevelInfo().level;
    const leveledUp = afterLevel > beforeLevel;

    if (afterLevel >= 5 && !p.titles.includes("Caçador de Rank C")) p.titles.push("Caçador de Rank C");
    if (p.streak >= 7 && !p.titles.includes("Streak de Ferro 7D")) p.titles.push("Streak de Ferro 7D");
    if (p.streak >= 30 && !p.titles.includes("Lenda de 30 Dias")) p.titles.push("Lenda de 30 Dias");

    const now = new Date();
    const stamp = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")} ${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;

    this.state.logs.unshift({
      timestamp: stamp,
      topic: reward.topic,
      domain: reward.domainLabel,
      minutes: reward.minutes,
      xp: finalXp,
      percentile: reward.percentile
    });

    this.save();
    return { leveledUp, afterLevel, finalXp, finalGold };
  }

  applyLatePenalty() {
    const p = this.state.player;
    const hasShield = p.streak >= 21;
    p.penalty = true;

    if (hasShield) {
      p.penaltyMsg = "O Escudo da Patente absorveu a perda de moedas, XP e rebaixamento hoje!";
      this.save();
      return { shielded: true, msg: p.penaltyMsg };
    }

    const lostGold = Math.min(p.gold, 40);
    const lostXp = Math.min(p.xp, 60);
    p.gold -= lostGold;
    p.xp -= lostXp;
    p.streak = 0;
    p.penaltyMsg = `Punição aplicada: -${lostGold} G, -${lostXp} XP e streak zerado por atraso nas metas.`;
    this.save();
    return { shielded: false, msg: p.penaltyMsg };
  }

  advanceDay() {
    const allDone = this.state.dailyQuests.every((q) => q.done);
    if (allDone) {
      this.state.player.streak += 1;
      this.state.player.penalty = false;
    } else {
      this.applyLatePenalty();
    }
    this.state.dailyQuests.forEach((q) => (q.done = false));
    this.save();
    return allDone;
  }

  buyShopItem(id) {
    const item = this.state.shopItems.find((i) => i.id === id);
    if (!item || this.state.player.gold < item.cost) return false;
    this.state.player.gold -= item.cost;
    this.save();
    return true;
  }

  buildDailyReportText() {
    const p = this.state.player;
    const lvl = this.getLevelInfo();
    const doneCount = this.state.dailyQuests.filter((q) => q.done).length;
    const totalCount = this.state.dailyQuests.length;
    const unlockedCount = this.getUnlockedEquipment().filter((e) => e.unlocked).length;
    return `Relatório diário do Sistema para ${p.name}. Nível ${lvl.level}, Rank ${lvl.rank}. Você concluiu ${doneCount} de ${totalCount} missões diárias. Seu streak atual é de ${p.streak} dias seguidos, com ${p.gold} moedas acumuladas e ${unlockedCount} equipamentos desbloqueados.`;
  }
}
