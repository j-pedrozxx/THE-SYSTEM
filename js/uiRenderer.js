class UIRenderer {
  renderAll(stateManager) {
    const s = stateManager.state;
    const p = s.player;
    const lvl = stateManager.getLevelInfo();
    const canEdit = stateManager.canEditCalibration();

    document.getElementById("player-name").textContent = p.name;
    document.getElementById("player-title").textContent = p.title;
    document.getElementById("player-goal-2027").textContent = `Meta 2027: ${p.goal2027}`;
    document.getElementById("player-rank").textContent = `RANK ${lvl.rank}`;
    document.getElementById("player-level").textContent = lvl.level;
    document.getElementById("xp-text").textContent = `${lvl.currentInLevel} / ${lvl.xpPerLevel} XP (Total: ${p.xp})`;
    document.getElementById("streak-text").textContent = `Streak: ${p.streak}d / 30d`;
    document.getElementById("xp-bar").style.width = `${lvl.pct}%`;
    document.getElementById("player-gold").textContent = `${p.gold} G`;

    const lockEl = document.getElementById("lock-status");
    const editBtn = document.getElementById("btn-open-wizard");
    if (!s.calibrated) {
      lockEl.textContent = "Edição inicial liberada (controle total)";
      editBtn.disabled = false;
    } else if (canEdit) {
      lockEl.textContent = "Meta de 30 dias cumprida! Edição desbloqueada.";
      editBtn.disabled = false;
    } else {
      const falta = Math.max(0, s.lockStreakTarget - p.streak);
      lockEl.textContent = `Edição travada: faltam ${falta} dias seguidos para liberar.`;
      editBtn.disabled = true;
    }

    const pending = s.dailyQuests.some((q) => !q.done);
    document.getElementById("late-alert-banner").classList.toggle("hidden", !pending || p.penalty);
    document.getElementById("penalty-banner").classList.toggle("hidden", !p.penalty);
    if (p.penaltyMsg) {
      document.getElementById("penalty-detail").textContent = p.penaltyMsg;
    }

    this.renderStats(p.stats);
    this.renderRadar(p.stats);
    this.renderTitles(p.titles);
    this.renderQuests(s.dailyQuests);
    this.renderEquipment(stateManager.getUnlockedEquipment());
    this.renderShop(s.shopItems, p.gold);
    this.renderLogs(s.logs);
  }

  renderStats(stats) {
    document.getElementById("stat-list").innerHTML = Object.entries(stats)
      .map(([k, v]) => `<div class="stat-row"><span>${k}</span><strong>${v}</strong></div>`)
      .join("");
  }

  renderRadar(stats) {
    const svg = document.getElementById("radar-chart");
    const keys = ["INT", "STR", "AGI", "PER", "WIS"];
    const cx = 130, cy = 122, maxR = 82;
    const maxVal = Math.max(25, ...keys.map((k) => stats[k] || 10));

    const pts = keys.map((k, i) => {
      const angle = (Math.PI * 2 * i) / keys.length - Math.PI / 2;
      const r = ((stats[k] || 10) / maxVal) * maxR;
      return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
    });
    const outerPts = keys.map((_, i) => {
      const angle = (Math.PI * 2 * i) / keys.length - Math.PI / 2;
      return [cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR];
    });
    const labels = keys.map((k, i) => {
      const angle = (Math.PI * 2 * i) / keys.length - Math.PI / 2;
      const x = cx + Math.cos(angle) * (maxR + 20);
      const y = cy + Math.sin(angle) * (maxR + 14);
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="#94A3B8" font-size="11" font-family="JetBrains Mono" text-anchor="middle">${k}</text>`;
    }).join("");

    svg.innerHTML = `
      <polygon points="${outerPts.map((p) => p.join(",")).join(" ")}" fill="rgba(77,141,247,0.08)" stroke="rgba(77,141,247,0.35)" />
      <polygon points="${pts.map((p) => p.join(",")).join(" ")}" fill="rgba(0,229,255,0.25)" stroke="#00E5FF" stroke-width="2" />
      ${labels}
    `;
  }

  renderTitles(titles) {
    document.getElementById("titles-list").innerHTML = titles.map((t) => `<span class="chip">${t}</span>`).join("");
  }

  renderQuests(quests) {
    document.getElementById("daily-quest-list").innerHTML = quests.map((q) => `
      <li class="quest-item ${q.done ? "done" : ""}">
        <div>
          <strong>${q.title}</strong>
          <div style="font-size:0.76rem;color:#94A3B8">${q.minutes} min • ${q.done ? "Concluída" : "Pendente"}</div>
        </div>
        <button class="hud-btn ${q.done ? "" : "primary"}" data-quest-id="${q.id}" ${q.done ? "disabled" : ""}>
          ${q.done ? "OK" : "Concluir"}
        </button>
      </li>
    `).join("");
  }

  renderEquipment(list) {
    document.getElementById("equip-grid").innerHTML = list.map((eq) => `
      <div class="shop-card ${eq.unlocked ? "unlocked" : "locked"}">
        <div>
          <h4>${eq.name}</h4>
          <p>${eq.bonus}</p>
        </div>
        <div style="font-family:'JetBrains Mono',monospace;font-size:0.76rem;color:${eq.unlocked ? "#10B981" : "#94A3B8"}">
          ${eq.unlocked ? "EQUIPADO / ATIVO" : `Desbloqueia com ${eq.reqStreak} dias seguidos`}
        </div>
      </div>
    `).join("");
  }

  renderShop(items, gold) {
    document.getElementById("shop-grid").innerHTML = items.map((item) => `
      <div class="shop-card">
        <div>
          <h4>${item.name}</h4>
          <p>${item.desc}</p>
        </div>
        <button class="hud-btn accent" data-buy-id="${item.id}" ${gold < item.cost ? "disabled" : ""}>
          Resgatar (${item.cost} G)
        </button>
      </div>
    `).join("");
  }

  renderLogs(logs) {
    document.getElementById("log-tbody").innerHTML = logs.map((l) => `
      <tr>
        <td>${l.timestamp}</td>
        <td>${l.topic}</td>
        <td>${l.domain}</td>
        <td>${l.minutes}m</td>
        <td>+${l.xp} XP</td>
        <td>Top ${100 - l.percentile}%</td>
      </tr>
    `).join("");
  }

  showRewardModal(reward, levelInfo) {
    document.getElementById("reward-body").innerHTML = `
      <div class="insight-box gold">
        <strong>Resumo de Maestria:</strong> ${reward.topic} (${reward.minutes} min) — <strong>+${reward.xp} XP</strong>, <strong>+${reward.gold} G</strong>, <strong>+${reward.statGain} ${reward.primaryStat}</strong> (Nível atual: ${levelInfo.level}).
      </div>
      <div class="insight-box">
        <strong>Aplicação Prática no Mundo Real:</strong> ${reward.applicability}
      </div>
      <div class="insight-box">
        <strong>Comparativo de Ritmo:</strong> Estimativa de superação de <strong>${reward.percentile}%</strong> dos praticantes hoje.
      </div>
      <div class="insight-box">
        <strong>Próxima Micro-Missão:</strong> ${reward.nextQuest}
      </div>
    `;
    document.getElementById("reward-modal").classList.remove("hidden");
  }
}
