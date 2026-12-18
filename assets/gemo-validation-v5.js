import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://ejbkvpvcfktffcrzhhjh.supabase.co";
const SUPABASE_KEY = "sb_publishable_XYgRwxgBh09R_7WkfwOlRA_dZWKu0cT";
const db = createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
let currentUser = null;
let lastReport = null;

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined && text !== null) item.textContent = String(text);
  return item;
}

function activeChoice(group) {
  return document.querySelector('.choice-row[data-group="' + group + '"] .choice.active')?.dataset.value || "";
}

function inputField(id, label, placeholder, multiline) {
  const wrap = node("label", "gv-field");
  wrap.append(node("span", "gv-field-label", label));
  const control = document.createElement(multiline ? "textarea" : "input");
  control.id = id;
  control.placeholder = placeholder || "";
  if (multiline) {
    control.rows = 3;
    control.maxLength = 1000;
  } else {
    control.type = "text";
    control.maxLength = 500;
  }
  control.className = "gv-control";
  wrap.append(control);
  return wrap;
}

function selectField(id, label, options) {
  const wrap = node("label", "gv-field");
  wrap.append(node("span", "gv-field-label", label));
  const select = document.createElement("select");
  select.id = id;
  select.className = "gv-control";
  options.forEach((option) => {
    const item = document.createElement("option");
    item.value = option[0];
    item.textContent = option[1];
    select.append(item);
  });
  wrap.append(select);
  return wrap;
}

function numberField(id, label, placeholder) {
  const wrap = node("label", "gv-field gv-field-compact");
  wrap.append(node("span", "gv-field-label", label));
  const input = document.createElement("input");
  input.id = id;
  input.type = "number";
  input.min = "0";
  input.step = "any";
  input.placeholder = placeholder || "0";
  input.className = "gv-control";
  wrap.append(input);
  return wrap;
}

function makeSection(title, copy) {
  const section = node("section", "gv-section");
  const heading = node("div", "gv-section-heading");
  heading.append(node("h3", "", title));
  if (copy) heading.append(node("p", "", copy));
  section.append(heading);
  return section;
}

function makeModal() {
  const overlay = node("div", "gv-overlay");
  overlay.id = "gemoValidationModal";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "gvTitle");

  const panel = node("div", "gv-modal");
  const top = node("div", "gv-top");
  const topCopy = node("div", "gv-top-copy");
  topCopy.append(node("div", "gv-kicker", "GEMO INTELLIGENCE · VALIDATION"));
  topCopy.append(node("h2", "", "Le laboratoire de ton idée"));
  topCopy.lastChild.id = "gvTitle";
  topCopy.append(node("p", "", "Teste les hypothèses avant de passer du temps à construire."));
  const close = node("button", "gv-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Fermer");
  close.addEventListener("click", closeModal);
  top.append(topCopy, close);
  panel.append(top);

  const body = node("div", "gv-body");
  const intro = node("div", "gv-intro");
  intro.append(node("span", "gv-intro-mark", "01"));
  const introCopy = node("div", "");
  introCopy.append(node("b", "", "Un diagnostic qui regarde les preuves"));
  introCopy.append(node("p", "", "Gemo distingue les faits, les hypothèses et les questions qui restent à tester."));
  intro.append(introCopy);
  body.append(intro);

  const canvas = makeSection("Canvas de validation", "Complète les éléments essentiels. Plus tes réponses sont concrètes, plus l'analyse sera utile.");
  const grid = node("div", "gv-grid");
  grid.append(
    inputField("gvCustomer", "Public cible", "Ex. : petits commerces de quartier à Kinshasa", true),
    inputField("gvProblem", "Problème précis", "Quand survient le problème, et qu'est-ce qu'il empêche ?", true),
    inputField("gvSolution", "Solution proposée", "Quel résultat l'application apporte-t-elle ?", true),
    inputField("gvAlternatives", "Alternatives / concurrents connus", "Un nom ou une solution par ligne. Laisse vide si tu ne sais pas.", true),
    inputField("gvGeography", "Zone visée", "Ex. : Kinshasa, RDC ; ou marché international", false),
    inputField("gvEvidence", "Preuves déjà recueillies", "Entretiens, observations, essais de prototype, retours réels…", true)
  );
  canvas.append(grid);

  const extra = node("div", "gv-grid gv-grid-two");
  extra.append(
    selectField("gvBusinessModel", "Modèle économique envisagé", [
      ["not_sure", "Je ne sais pas encore"],
      ["free", "Gratuit"],
      ["freemium", "Freemium"],
      ["subscription", "Abonnement"],
      ["one_time", "Achat unique"],
      ["commission", "Commission"],
      ["service", "Prestation de service"],
      ["other", "Autre"]
    ]),
    inputField("gvSources", "Liens de référence (facultatif)", "URL https://… une par ligne. Gemo ne les ouvre pas automatiquement.", true)
  );
  canvas.append(extra);
  body.append(canvas);

  const financial = makeSection("Mini-simulateur de scénario", "Teste tes propres hypothèses. Ce calcul n'est pas une prévision de revenus.");
  const financeGrid = node("div", "gv-finance-grid");
  financeGrid.append(
    numberField("gvCustomers", "Clients / utilisateurs payants par mois", "Ex. : 50"),
    numberField("gvPrice", "Prix moyen par client", "Ex. : 5"),
    numberField("gvVariableCost", "Coût variable par client", "Ex. : 1"),
    numberField("gvFixedCost", "Coûts fixes mensuels", "Ex. : 20")
  );
  const financeCurrency = selectField("gvCurrency", "Devise de simulation", [
    ["USD", "USD · dollar américain"],
    ["CDF", "CDF · franc congolais"],
    ["EUR", "EUR · euro"]
  ]);
  financial.append(financeGrid, financeCurrency);
  const financeOutput = node("div", "gv-finance-output");
  financeOutput.id = "gvFinanceOutput";
  financeOutput.append(node("p", "", "Renseigne les quatre champs pour voir le scénario."));
  financial.append(financeOutput);
  body.append(financial);

  const actionRow = node("div", "gv-actions");
  const run = node("button", "gv-run", "Analyser avec Gemo · 2 crédits");
  run.id = "gvRun";
  run.type = "button";
  const note = node("p", "gv-cost-note", "Le score indicatif local reste gratuit. Le rapport IA coûte 2 crédits et ne débite rien si la génération échoue.");
  note.id = "gvCostNote";
  actionRow.append(run, note);
  body.append(actionRow);

  const output = node("div", "gv-output");
  output.id = "gvOutput";
  body.append(output);

  const history = makeSection("Analyses enregistrées", "Tes cinq dernières validations apparaîtront ici.");
  const historyList = node("div", "gv-history-list");
  historyList.id = "gvHistory";
  history.append(historyList);
  body.append(history);

  panel.append(body);
  overlay.append(panel);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeModal();
  });
  run.addEventListener("click", runValidation);
  return overlay;
}

function openModal() {
  const modal = $("gemoValidationModal");
  if (!modal) return;
  const idea = $("idea")?.value?.trim() || "";
  const goal = $("goal")?.value?.trim() || "";
  if (idea && !$("gvSolution").value.trim()) $("gvSolution").value = goal;
  modal.classList.add("open");
  document.body.classList.add("gv-modal-open");
  refreshUserAndHistory();
  updateFinance();
  $("gvCustomer").focus({ preventScroll: true });
}

function closeModal() {
  $("gemoValidationModal")?.classList.remove("open");
  document.body.classList.remove("gv-modal-open");
}

function getPayload() {
  const sourceLines = $("gvSources").value.split(/\r?\n/).map((x) => x.trim())
    .filter((x) => /^https:\/\/\S+$/i.test(x)).slice(0, 5);
  return {
    idea: $("idea")?.value?.trim() || "",
    project_title: ($("idea")?.value?.trim() || "Mon projet").slice(0, 120),
    context: {
      customer: $("gvCustomer").value.trim(),
      problem: $("gvProblem").value.trim(),
      solution: $("gvSolution").value.trim(),
      alternatives: $("gvAlternatives").value.trim(),
      geography: $("gvGeography").value.trim(),
      evidence: $("gvEvidence").value.trim(),
      business_model: $("gvBusinessModel").value,
      sources: sourceLines,
      profile: {
        experience: activeChoice("level"),
        budget: activeChoice("budget"),
        time_available: activeChoice("time")
      }
    }
  };
}

function updateFinance() {
  const fields = ["gvCustomers", "gvPrice", "gvVariableCost", "gvFixedCost"];
  const raw = fields.map((id) => $(id)?.value?.trim() ?? "");
  const currency = $("gvCurrency")?.value || "USD";
  const host = $("gvFinanceOutput");
  if (!host) return;
  if (raw.some((v) => v === "")) {
    host.replaceChildren(node("p", "", "Renseigne les quatre champs pour voir le scénario."));
    return;
  }
  const [customers, price, variableCost, fixedCost] = raw.map(Number);
  if ([customers, price, variableCost, fixedCost].some((v) => !Number.isFinite(v) || v < 0)) {
    host.replaceChildren(node("p", "", "Entre des nombres positifs ou nuls."));
    return;
  }
  const revenue = customers * price;
  const variable = customers * variableCost;
  const contribution = revenue - variable;
  const balance = contribution - fixedCost;
  const breakEven = price > variableCost ? Math.ceil(fixedCost / (price - variableCost)) : null;
  host.replaceChildren();
  const stats = node("div", "gv-finance-stats");
  [
    ["Chiffre d'affaires théorique", revenue],
    ["Marge après coûts variables", contribution],
    ["Solde après coûts fixes", balance]
  ].forEach(([label, value]) => {
    const card = node("div", "gv-finance-stat");
    card.append(node("small", "", label), node("b", "", Number(value).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " " + currency));
    stats.append(card);
  });
  host.append(stats);
  const line = breakEven === null
    ? "Avec ce prix et ce coût variable, le seuil de couverture n'est pas atteignable."
    : "Seuil théorique : environ " + breakEven.toLocaleString("fr-FR") + " clients payants par mois pour couvrir les coûts fixes.";
  host.append(node("p", "gv-finance-note", line + " Simulation simplifiée, hors taxes, remboursements et autres frais."));
}

function makeList(title, items) {
  const wrap = node("div", "gv-list-block");
  wrap.append(node("h4", "", title));
  const list = node("ul", "");
  (Array.isArray(items) ? items : []).forEach((item) => list.append(node("li", "", item)));
  if (!list.children.length) list.append(node("li", "gv-muted", "À préciser avec Gemo."));
  wrap.append(list);
  return wrap;
}

function renderReport(report) {
  lastReport = report;
  const host = $("gvOutput");
  host.replaceChildren();
  const hero = node("section", "gv-report-hero");
  const verdictLabel = report.verdict === "GO" ? "PROCHAIN TEST À LANCER"
    : report.verdict === "PAUSE" ? "BLOCAGE À RÉSOUDRE" : "À AMÉLIORER AVANT DE CONSTRUIRE";
  hero.append(node("span", "gv-verdict gv-verdict-" + String(report.verdict).toLowerCase(), verdictLabel));
  const scoreRow = node("div", "gv-score-row");
  scoreRow.append(node("div", "gv-score-ring", report.score + "/100"));
  const scoreCopy = node("div", "gv-score-copy");
  scoreCopy.append(node("h3", "", "Diagnostic de faisabilité"));
  scoreCopy.append(node("p", "", report.summary || "Analyse terminée."));
  scoreCopy.append(node("small", "", "Confiance de l'analyse : " + ({low:"faible",medium:"moyenne",high:"élevée"}[report.confidence] || "faible")));
  scoreRow.append(scoreCopy);
  hero.append(scoreRow);
  host.append(hero);

  const dimensions = makeSection("Où en est ton idée ?", "Les notes restent des estimations de travail, pas des statistiques de marché.");
  const dimGrid = node("div", "gv-dimensions");
  (report.dimensions || []).forEach((item) => {
    const card = node("article", "gv-dimension");
    const top = node("div", "gv-dimension-top");
    top.append(node("b", "", item.name), node("strong", "", item.score + "/100"));
    const bar = node("div", "gv-bar");
    const fill = node("i", "");
    fill.style.width = Math.max(0, Math.min(100, Number(item.score) || 0)) + "%";
    bar.append(fill);
    card.append(top, bar);
    card.append(node("p", "", item.evidence));
    card.append(node("small", "", "À combler : " + item.gap));
    card.append(node("p", "gv-next-step", "Prochaine étape : " + item.next_step));
    dimGrid.append(card);
  });
  dimensions.append(dimGrid);
  host.append(dimensions);

  const risks = makeSection("Risques prioritaires", "Les éléments qui peuvent faire échouer le projet ou ralentir son lancement.");
  const riskGrid = node("div", "gv-risk-grid");
  (report.risks || []).forEach((item) => {
    const card = node("article", "gv-risk gv-risk-" + item.severity);
    card.append(node("span", "gv-risk-level", ({high:"ÉLEVÉ",medium:"MOYEN",low:"FAIBLE"}[item.severity] || "MOYEN")));
    card.append(node("b", "", item.title));
    card.append(node("p", "", item.signal));
    card.append(node("small", "", "Réponse possible : " + item.mitigation));
    riskGrid.append(card);
  });
  risks.append(riskGrid);
  host.append(risks);

  const experiments = makeSection("Les expériences à mener", "Des tests simples pour remplacer les suppositions par des observations.");
  const expGrid = node("div", "gv-exp-grid");
  (report.experiments || []).forEach((item, index) => {
    const card = node("article", "gv-experiment");
    card.append(node("span", "gv-step-number", "TEST 0" + (index + 1)));
    card.append(node("h4", "", item.title));
    card.append(node("p", "", item.method));
    card.append(node("small", "", "À mesurer : " + item.metric));
    card.append(node("small", "", "Règle de décision : " + item.decision_rule));
    card.append(node("small", "", "Coût / durée : " + item.cost + " · " + item.duration));
    expGrid.append(card);
  });
  experiments.append(expGrid);
  host.append(experiments);

  const competitors = makeSection("Alternatives à comparer", "Gemo ne prétend pas avoir vérifié ces acteurs sur Internet. Vérifie les informations avant de décider.");
  const compGrid = node("div", "gv-comp-grid");
  (report.competitor_notes || []).forEach((item) => {
    const card = node("article", "gv-competitor");
    card.append(node("b", "", item.alternative));
    card.append(node("p", "", "Usage actuel : " + item.current_use));
    card.append(node("p", "", "Faiblesse à tester : " + item.weakness_to_test));
    card.append(node("small", "", "Piste de différenciation : " + item.opportunity));
    compGrid.append(card);
  });
  competitors.append(compGrid);
  host.append(competitors);

  const mvp = makeSection("Périmètre du premier produit", "Commence par les fonctions qui permettent de vérifier la valeur principale.");
  const mvpGrid = node("div", "gv-grid gv-grid-two");
  mvpGrid.append(makeList("À construire d'abord", report.mvp?.must_have), makeList("À remettre à plus tard", report.mvp?.later));
  mvp.append(mvpGrid);
  host.append(mvp);

  const questions = makeSection("Questions à poser aux utilisateurs", "Évite de demander si ton idée est bonne. Cherche à comprendre leurs comportements réels.");
  const qList = node("ol", "gv-questions");
  (report.interview_questions || []).forEach((question) => qList.append(node("li", "", question)));
  questions.append(qList);
  host.append(questions);

  const plan = makeSection("Plan d'action sur 7 jours", "Une petite progression, adaptée au temps que tu as indiqué.");
  const planGrid = node("div", "gv-plan-grid");
  (report.plan_7_days || []).forEach((item) => {
    const card = node("article", "gv-plan-day");
    card.append(node("span", "", "JOUR " + item.day));
    card.append(node("b", "", item.focus));
    card.append(node("p", "", item.action));
    card.append(node("small", "", item.result));
    planGrid.append(card);
  });
  plan.append(planGrid);
  host.append(plan);

  host.append(node("p", "gv-disclaimer", report.research_limits));
  const actions = node("div", "gv-report-actions");
  const copy = node("button", "gv-secondary", "Copier le rapport");
  copy.type = "button";
  copy.addEventListener("click", () => copyReport(report));
  actions.append(copy);
  host.append(actions);
}

async function copyReport(report) {
  const text = JSON.stringify(report, null, 2);
  try {
    await navigator.clipboard.writeText(text);
    showToast("Rapport copié.");
  } catch {
    showToast("La copie automatique n'est pas disponible sur cet appareil.");
  }
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2800);
}

async function refreshCredits() {
  if (!currentUser) return;
  const { data, error } = await db.from("profiles").select("credits,plan").eq("id", currentUser.id).maybeSingle();
  if (error || !data) return;
  const amount = Number(data.credits ?? 0);
  if ($("creditsLabel")) $("creditsLabel").textContent = data.plan === "paid" ? "Premium · " + amount + " crédits" : amount + " crédits";
  if ($("creditBalance")) $("creditBalance").textContent = String(amount);
  if ($("settingsCredits")) $("settingsCredits").textContent = String(amount);
  if ($("planLabel")) $("planLabel").textContent = data.plan === "paid" ? "Premium actif · " + amount + " crédits" : "Gratuit · " + amount + " crédits";
}

async function refreshUserAndHistory() {
  const { data: sessionData } = await db.auth.getSession();
  currentUser = sessionData?.session?.user || null;
  const host = $("gvHistory");
  host.replaceChildren();
  if (!currentUser) {
    host.append(node("p", "gv-muted", "Connecte-toi pour enregistrer et retrouver tes analyses."));
    return;
  }
  const { data, error } = await db.from("validation_reports")
    .select("id,project_title,score,verdict,created_at,report")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(5);
  if (error) {
    host.append(node("p", "gv-muted", "Historique momentanément indisponible."));
    console.warn("Gemo validation history:", error.message);
    return;
  }
  if (!data?.length) {
    host.append(node("p", "gv-muted", "Aucune analyse enregistrée pour le moment."));
    return;
  }
  data.forEach((row) => {
    const item = node("button", "gv-history-item");
    item.type = "button";
    const summary = node("span", "");
    summary.append(node("b", "", row.project_title), node("small", "", new Date(row.created_at).toLocaleDateString("fr-FR")));
    item.append(summary, node("strong", "", row.score + "/100"));
    item.addEventListener("click", () => renderReport(row.report));
    host.append(item);
  });
}

async function runValidation() {
  const payload = getPayload();
  if (!currentUser) {
    $("authModal")?.classList.add("open");
    $("authNote") && ($("authNote").textContent = "Connecte-toi pour lancer une analyse et enregistrer ton rapport.");
    return;
  }
  if (payload.idea.length < 10) {
    showToast("Décris d'abord ton idée dans la zone Créer.");
    closeModal();
    return;
  }
  if (payload.context.customer.length < 8 || payload.context.problem.length < 15 || payload.context.solution.length < 15) {
    $("gvCostNote").textContent = "Complète le public cible, le problème et la solution pour obtenir une analyse sérieuse.";
    return;
  }

  const button = $("gvRun");
  button.disabled = true;
  button.textContent = "Gemo analyse les hypothèses…";
  $("gvCostNote").textContent = "Analyse en cours. Aucun crédit ne sera débité si la génération échoue.";
  $("gvOutput").replaceChildren(node("div", "gv-loading", "Évaluation du besoin, des risques, des preuves et des expériences…"));

  try {
    const { data, error } = await db.functions.invoke("idea-validation", { body: payload });
    if (error) {
      let message = error.message || "La validation a échoué.";
      if (error.context && typeof error.context.clone === "function") {
        try {
          const detail = await error.context.clone().json();
          if (detail?.error) message = detail.error;
        } catch {}
      }
      throw new Error(message);
    }
    if (data?.error) throw new Error(data.error);
    if (!data?.report) throw new Error("Gemo n'a pas reçu de rapport complet.");

    renderReport(data.report);
    const { data: saved, error: saveError } = await db.from("validation_reports").insert({
      user_id: currentUser.id,
      project_title: payload.project_title || "Mon projet",
      idea: payload.idea,
      context: payload.context,
      report: data.report,
      score: data.report.score,
      verdict: data.report.verdict
    }).select("id").single();

    if (saveError) {
      console.warn("Gemo validation report save failed:", saveError.message);
      $("gvCostNote").textContent = "Rapport prêt, mais l'enregistrement a échoué. Copie le rapport avant de fermer.";
    } else {
      $("gvCostNote").textContent = "Analyse terminée · " + (data.creditsSpent || 2) + " crédits utilisés. Rapport enregistré.";
      await refreshUserAndHistory();
    }
    await refreshCredits();
    showToast("Analyse Gemo terminée.");
  } catch (error) {
    $("gvOutput").replaceChildren(node("div", "gv-error", error.message || "Une erreur est survenue. Aucun résultat fiable n'a été produit."));
    $("gvCostNote").textContent = error.message || "Analyse impossible. Aucun crédit ne doit être débité.";
    await refreshCredits();
  } finally {
    button.disabled = false;
    button.textContent = "Analyser avec Gemo · 2 crédits";
  }
}

function mount() {
  const actionRow = document.querySelector("#resultArea .action-row");
  if (!actionRow || $("gvOpen")) return;
  const open = node("button", "secondary-btn gv-open", "◈ Validation approfondie");
  open.id = "gvOpen";
  open.type = "button";
  open.addEventListener("click", openModal);
  actionRow.append(open);
  document.body.append(makeModal());
  ["gvCustomers", "gvPrice", "gvVariableCost", "gvFixedCost", "gvCurrency"].forEach((id) => {
    $(id)?.addEventListener("input", updateFinance);
    $(id)?.addEventListener("change", updateFinance);
  });
}

db.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user || null;
  if (currentUser && $("gemoValidationModal")?.classList.contains("open")) {
    setTimeout(refreshUserAndHistory, 0);
  }
});

document.addEventListener("DOMContentLoaded", mount);
if (document.readyState !== "loading") mount();
