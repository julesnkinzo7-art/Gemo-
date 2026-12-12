import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type, x-gemo-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function partsInTimezone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);
}

function makeEmail(project: string, step: Record<string, unknown>, day: number, total: number) {
  const title = escapeHtml(project || "Ton projet");
  const objective = escapeHtml(step.objective);
  const action = escapeHtml(step.action);
  const tool = escapeHtml(step.tool);
  const duration = escapeHtml(step.duration);
  const subject = `Ta mission Gemo du jour — J${day} : ${String(step.objective ?? "ton projet").slice(0, 80)}`;
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f7f6f3;font-family:Arial,sans-serif;color:#292722;padding:28px 12px">
  <div style="max-width:580px;margin:0 auto;background:#fff;border:1px solid #e9e6e0;border-radius:18px;overflow:hidden">
    <div style="padding:22px 24px;background:#f8eee8"><div style="font-size:22px;font-weight:700;letter-spacing:-1px">gemo<span style="color:#cb7957">.</span></div><p style="margin:8px 0 0;color:#8c5b46;font-size:12px">Ta progression, un jour à la fois</p></div>
    <div style="padding:24px">
      <p style="margin:0 0 7px;color:#a95d40;font-size:11px;font-weight:700;letter-spacing:1px">JOUR ${day} / ${total}</p>
      <h1 style="margin:0 0 8px;font-size:23px;line-height:1.3">${objective}</h1>
      <p style="margin:0 0 20px;color:#77736c;font-size:13px">Projet : ${title}</p>
      <div style="padding:16px;border:1px solid #e9e6e0;border-radius:12px;margin-bottom:12px">
        <div style="font-size:10px;color:#a95d40;font-weight:700;letter-spacing:.7px;margin-bottom:7px">TA MISSION</div>
        <div style="font-size:15px;line-height:1.65">${action}</div>
      </div>
      <div style="padding:14px;background:#fbfaf8;border-radius:12px;margin-bottom:18px">
        <div style="font-size:10px;color:#77736c;margin-bottom:6px">OUTIL CONSEILLÉ</div>
        <strong style="font-size:14px">${tool}</strong>
        <div style="font-size:12px;color:#77736c;margin-top:7px">Temps prévu : ${duration}</div>
      </div>
      <p style="font-size:12px;line-height:1.6;color:#77736c">Avance à ton rythme. Une petite étape terminée vaut mieux qu'une longue liste reportée.</p>
      <hr style="border:0;border-top:1px solid #e9e6e0;margin:20px 0">
      <p style="font-size:11px;color:#888">Tu peux désactiver les rappels depuis la routine dans ton espace Gemo.</p>
    </div>
  </div></body></html>`;
  const text = `Gemo — Jour ${day}/${total}\nProjet : ${project}\n\n${String(step.objective ?? "")}\n\nMission : ${String(step.action ?? "")}\nOutil : ${String(step.tool ?? "")}\nDurée : ${String(step.duration ?? "")}\n\nTu peux désactiver les rappels depuis Gemo.`;
  return { subject, html, text };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      console.error("Missing Supabase service configuration.");
      return json({ error: "Configuration Supabase incomplète." }, 500);
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: config, error: configError } = await admin.rpc("get_gemo_mail_config");
    if (configError || !config?.gemo_cron_secret) {
      console.error("Gemo mail configuration could not be loaded:", configError?.message ?? "cron secret missing");
      return json({ error: "Configuration des rappels incomplète." }, 503);
    }

    const authorization = req.headers.get("Authorization");
    if (authorization) {
      const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
      if (!anonKey) return json({ error: "Configuration publique Supabase manquante." }, 500);
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authorization } },
      });
      const { data: { user }, error: userError } = await userClient.auth.getUser();
      if (userError || !user) return json({ error: "Session invalide." }, 401);
      return json({
        ok: true,
        mailConfigured: Boolean(config.resend_api_key && config.resend_from_email),
      });
    }

    const suppliedSecret = req.headers.get("x-gemo-cron-secret") ?? "";
    if (!safeEqual(suppliedSecret, String(config.gemo_cron_secret))) {
      return json({ error: "Accès non autorisé." }, 401);
    }

    // The scheduler can be installed before Resend is configured. It will
    // safely skip work until the owner adds both secrets to Supabase Vault.
    if (!config.resend_api_key || !config.resend_from_email) {
      return json({ ok: true, skipped: "Resend n'est pas encore configuré.", sent: 0 });
    }

    const { data: reminders, error: remindersError } = await admin
      .from("routine_reminders")
      .select("id,user_id,project_title,routine,timezone,send_time,started_on,last_sent_on")
      .eq("enabled", true)
      .limit(200);

    if (remindersError) {
      console.error("Could not load routine reminders:", remindersError.message);
      return json({ error: "Impossible de lire les rappels." }, 500);
    }

    const now = new Date();
    let sent = 0, skipped = 0, failed = 0;
    for (const reminder of reminders ?? []) {
      let local;
      try {
        local = partsInTimezone(now, reminder.timezone || "Africa/Kinshasa");
      } catch {
        console.error("Invalid timezone for reminder:", reminder.id);
        failed++;
        continue;
      }
      const dueTime = String(reminder.send_time ?? "08:00").slice(0, 5);
      if (local.time < dueTime || String(reminder.last_sent_on ?? "") === local.date) {
        skipped++;
        continue;
      }

      const startDate = String(reminder.started_on ?? local.date).slice(0, 10);
      const dateDiff = Math.floor(
        (Date.parse(`${local.date}T12:00:00Z`) - Date.parse(`${startDate}T12:00:00Z`)) / 86400000,
      );
      const dayNumber = dateDiff + 1;
      const routine = Array.isArray(reminder.routine) ? reminder.routine : [];
      const step = routine.find((item: Record<string, unknown>) => Number(item.day) === dayNumber);
      if (dayNumber < 1) {
        skipped++;
        continue;
      }
      if (!step) {
        await admin.from("routine_reminders")
          .update({ enabled: false, updated_at: now.toISOString() })
          .eq("id", reminder.id);
        skipped++;
        continue;
      }

      const { data: authResult, error: authError } = await admin.auth.admin.getUserById(reminder.user_id);
      const email = authResult?.user?.email;
      if (authError || !email) {
        console.error("Could not find reminder recipient:", reminder.user_id, authError?.message);
        failed++;
        continue;
      }

      const message = makeEmail(reminder.project_title, step, dayNumber, routine.length);
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${config.resend_api_key}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `gemo-routine-${reminder.id}-${local.date}`,
        },
        body: JSON.stringify({
          from: config.resend_from_email,
          to: [email],
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
        signal: AbortSignal.timeout(20000),
      }).catch((error) => {
        console.error("Resend request failed:", error instanceof Error ? error.message : "network error");
        return null;
      });

      if (!response?.ok) {
        const detail = response ? await response.text().catch(() => "") : "network error";
        console.error("Resend returned an error:", response?.status, detail.slice(0, 800));
        failed++;
        continue;
      }

      const { error: updateError } = await admin
        .from("routine_reminders")
        .update({ last_sent_on: local.date, updated_at: now.toISOString() })
        .eq("id", reminder.id);
      if (updateError) {
        console.error("Email sent but reminder state update failed:", updateError.message);
        failed++;
        continue;
      }
      sent++;
      if (dayNumber >= routine.length) {
        await admin.from("routine_reminders")
          .update({ enabled: false, updated_at: now.toISOString() })
          .eq("id", reminder.id);
      }
    }

    return json({ ok: true, checked: (reminders ?? []).length, sent, skipped, failed });
  } catch (error) {
    console.error("send-routine-reminders failed:", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "Erreur interne lors de l'envoi des rappels." }, 500);
  }
});
