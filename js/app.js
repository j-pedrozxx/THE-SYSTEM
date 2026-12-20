const audio = new AudioEngine();
const rewardEngine = new RewardEngine();
const stateManager = new StateManager();
const ui = new UIRenderer();

let timerInterval = null;
let remainingSec = 30 * 60;
let lastReward = null;

function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function syncTimerFromInput() {
  const mins = Math.max(1, Number(document.getElementById("mission-duration").value) || 30);
  remainingSec = mins * 60;
  document.getElementById("timer-display").textContent = formatTime(remainingSec);
}

function syncExtraMeasures() {
  const cat = document.getElementById("extra-category").value;
  const meta = EXTRA_OPTIONS[cat] || EXTRA_OPTIONS.instrumento;
  document.getElementById("extra-measure").innerHTML = meta.measures
    .map((m) => `<option value="${m}">${m}</option>`)
    .join("");
}

function completeMission(topic, domain, minutes, isExtra = false) {
  clearInterval(timerInterval);
  timerInterval = null;

  const reward = rewardEngine.evaluateSession({
    topic,
    domain,
    minutes,
    streak: stateManager.state.player.streak,
    isExtra
  });
  lastReward = reward;

  const { leveledUp, finalXp, finalGold } = stateManager.applyReward(reward);
  reward.xp = finalXp;
  reward.gold = finalGold;

  ui.renderAll(stateManager);
  ui.showRewardModal(reward, stateManager.getLevelInfo());

  if (leveledUp) audio.sfxLevelUp();
  else audio.sfxAlert();
  audio.speak(reward.narration);
}

function openWizard() {
  if (!stateManager.canEditCalibration()) {
    audio.sfxPenalty();
    audio.speak("Edição bloqueada até completar trinta dias seguidos de metas.");
    return;
  }
  const p = stateManager.state.player;
  document.getElementById("wiz-name").value = p.name;
  document.getElementById("wiz-title").value = p.title;
  document.getElementById("wiz-goal").value = p.goal2027;
  document.getElementById("wiz-domain").value = p.primaryDomain;
  document.getElementById("wiz-daily-min").value = p.dailyGoalMin;
  document.getElementById("wizard-modal").classList.remove("hidden");
  audio.sfxAlert();
}

document.addEventListener("DOMContentLoaded", () => {
  syncExtraMeasures();
  ui.renderAll(stateManager);
  syncTimerFromInput();

  if (!stateManager.state.calibrated) openWizard();

  document.getElementById("extra-category").addEventListener("change", syncExtraMeasures);

  document.getElementById("extra-activity-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const cat = document.getElementById("extra-category").value;
    const meta = EXTRA_OPTIONS[cat];
    const measure = document.getElementById("extra-measure").value;
    const mins = Number(document.getElementById("extra-time").value) || 20;
    completeMission(`${meta.label}: ${measure}`, meta.domain, mins, true);
  });

  document.getElementById("btn-voice-toggle").addEventListener("click", (e) => {
    audio.voiceEnabled = !audio.voiceEnabled;
    e.currentTarget.textContent = `Voz: ${audio.voiceEnabled ? "ON" : "OFF"}`;
    e.currentTarget.classList.toggle("active", audio.voiceEnabled);
  });

  document.getElementById("btn-daily-report").addEventListener("click", () => {
    const report = stateManager.buildDailyReportText();
    audio.sfxAlert();
    audio.speak(report);
  });

  document.getElementById("sfx-volume").addEventListener("input", (e) => {
    audio.setVolume(e.target.value);
    audio.sfxTick();
  });

  document.getElementById("btn-open-wizard").addEventListener("click", openWizard);
  document.getElementById("btn-close-wizard").addEventListener("click", () => {
    document.getElementById("wizard-modal").classList.add("hidden");
  });

  document.getElementById("wizard-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const p = stateManager.state.player;
    p.name = document.getElementById("wiz-name").value.trim() || "Jogador";
    p.title = document.getElementById("wiz-title").value.trim() || "Desenvolvedor";
    p.goal2027 = document.getElementById("wiz-goal").value.trim();
    p.primaryDomain = document.getElementById("wiz-domain").value;
    p.dailyGoalMin = Math.max(15, Number(document.getElementById("wiz-daily-min").value) || 60);
    stateManager.state.calibrated = true;
    stateManager.save();
    ui.renderAll(stateManager);
    document.getElementById("wizard-modal").classList.add("hidden");
    audio.sfxLevelUp();
    audio.speak(`Bem-vindo, ${p.name}. Configuração travada por trinta dias de consistência.`);
  });

  document.getElementById("mission-duration").addEventListener("change", syncTimerFromInput);

  document.getElementById("btn-start-timer").addEventListener("click", () => {
    if (timerInterval) return;
    audio.sfxAlert();
    timerInterval = setInterval(() => {
      remainingSec -= 1;
      document.getElementById("timer-display").textContent = formatTime(Math.max(0, remainingSec));
      if (remainingSec <= 0) {
        const topic = document.getElementById("mission-topic").value.trim() || "Sessão de Foco";
        const domain = document.getElementById("mission-domain").value;
        const mins = Math.max(1, Number(document.getElementById("mission-duration").value) || 30);
        completeMission(topic, domain, mins);
      }
    }, 1000);
  });

  document.getElementById("btn-demo-complete").addEventListener("click", () => {
    audio.sfxTick();
    remainingSec = 5;
    document.getElementById("timer-display").textContent = "00:05";
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      remainingSec -= 1;
      document.getElementById("timer-display").textContent = formatTime(Math.max(0, remainingSec));
      if (remainingSec <= 0) {
        const topic = document.getElementById("mission-topic").value.trim() || "Sessão de Foco";
        const domain = document.getElementById("mission-domain").value;
        const mins = Math.max(1, Number(document.getElementById("mission-duration").value) || 30);
        completeMission(topic, domain, mins);
      }
    }, 1000);
  });

  document.getElementById("daily-quest-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-quest-id]");
    if (!btn) return;
    const q = stateManager.state.dailyQuests.find((item) => item.id === btn.dataset.questId);
    if (!q || q.done) return;
    q.done = true;
    completeMission(q.title, q.domain, q.minutes);
  });

  document.getElementById("shop-grid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-buy-id]");
    if (!btn) return;
    if (stateManager.buyShopItem(btn.dataset.buyId)) {
      audio.sfxAlert();
      ui.renderAll(stateManager);
    }
  });

  document.getElementById("btn-apply-penalty").addEventListener("click", () => {
    const res = stateManager.applyLatePenalty();
    ui.renderAll(stateManager);
    audio.sfxPenalty();
    audio.speak(res.msg);
  });

  document.getElementById("btn-check-late").addEventListener("click", () => {
    const pending = stateManager.state.dailyQuests.filter((q) => !q.done).length;
    if (pending > 0) {
      audio.sfxPenalty();
      audio.speak(`Atenção. Você está atrasado com ${pending} missões pendentes hoje.`);
    } else {
      audio.sfxAlert();
      audio.speak("Todas as missões diárias foram concluídas. Excelente ritmo.");
    }
  });

  document.getElementById("btn-next-day").addEventListener("click", () => {
    const ok = stateManager.advanceDay();
    ui.renderAll(stateManager);
    if (ok) {
      audio.sfxLevelUp();
      audio.speak("Novo dia iniciado. Streak aumentado em mais um dia.");
    } else {
      audio.sfxPenalty();
      audio.speak("Novo dia iniciado com penalidade por missões não concluídas.");
    }
  });

  document.getElementById("btn-recover-penalty").addEventListener("click", () => {
    stateManager.state.player.penalty = false;
    stateManager.state.player.streak = 1;
    stateManager.save();
    ui.renderAll(stateManager);
    audio.sfxAlert();
    audio.speak("Recuperação concluída. Multiplicador restaurado.");
  });

  document.getElementById("btn-close-reward").addEventListener("click", () => {
    document.getElementById("reward-modal").classList.add("hidden");
  });

  document.getElementById("btn-chain-quest").addEventListener("click", () => {
    document.getElementById("reward-modal").classList.add("hidden");
    if (lastReward) {
      document.getElementById("mission-topic").value = lastReward.nextQuest;
      document.getElementById("mission-duration").value = 15;
      syncTimerFromInput();
    }
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  document.getElementById("btn-reset-data").addEventListener("click", () => {
    stateManager.reset();
    ui.renderAll(stateManager);
    audio.sfxTick();
  });
});
