let contractCounter = 1;
let recruitCounter = 1;

const basePrices = {
  escort: 500,
  recon: 700,
  raid: 1200,
  extraction: 1500,
  bounty: 1000,
  settlement: 1000,
  training: 600,
  custom: 1000
};

const valueMultipliers = { low: 1, medium: 1.5, high: 2, ultra: 2.5 };
const operatorsMultipliers = { 1: 1, 2: 1.5, 3: 2, 4: 2.5 };

const FORM_KEY_MAP = {
  "Convoy Escort": "escort",
  "Recon & Surveillance": "recon",
  "Raid & Sabotage": "raid",
  "Extraction & Rescue": "extraction",
  "Bounty Hunting": "bounty",
  "Settlement Defense": "settlement",
  "Training & Tactical Support": "training",
  "Custom Operations": "custom"
};

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed" });
      return;
    }
    const body = await parseFormData(req);
    const formName = (body.form || "Submission").trim();
    const isRecruit = formName.toLowerCase().includes("recruitment");
    const isContract = !isRecruit && FORM_KEY_MAP[formName];
    const contractsHook = process.env.DISCORD_WEBHOOK_CONTRACTS || process.env.DISCORD_WEBHOOK_URL;
    const recruitsHook  = process.env.DISCORD_WEBHOOK_RECRUITS || process.env.DISCORD_WEBHOOK_URL;
    const webhook = isRecruit ? recruitsHook : contractsHook;
    if (!webhook) {
      res.status(500).json({ error: "Missing Discord webhook env vars" });
      return;
    }

    // Build message
    const lines = [];
    if (isRecruit) {
      lines.push(`[#R-${pad(recruitCounter)}] **${formName}**`);
    } else if (isContract) {
      lines.push(`[#C-${pad(contractCounter)}] **${formName}**`);
    } else {
      lines.push(`**${formName}**`);
    }

    const psn = body.client_psn || body.applicant_psn;
    const disc = body.discord_name || body.applicant_discord;
    if (psn)  lines.push(`**PSN:** ${psn}`);
    if (disc) lines.push(`**Discord:** ${disc}`);

    // For contracts, compute cost
    if (isContract) {
      const key = FORM_KEY_MAP[formName];
      const base = basePrices[key];
      const v = body[`value_${key}`];
      const d = body[`duration_${key}`];
      const o = body[`operators_${key}`];
      const valueFactor = valueMultipliers[(v || "low").toLowerCase()] || 1;
      const duration = parseInt(d, 10) || 1;
      const opsFactor = operatorsMultipliers[parseInt(o, 10)] || 1;
      const total = Math.round(base * valueFactor * duration * opsFactor);
      const deposit = Math.round(total / 2);
      lines.push(`**Total (caps):** ${total}`);
      lines.push(`**Deposit (caps):** ${deposit}`);
      if (v) lines.push(`**Value ${titleKey(key)}:** ${v}`);
      if (d) lines.push(`**Duration ${titleKey(key)} (days):** ${d}`);
      if (o) lines.push(`**Operators ${titleKey(key)}:** ${o}`);
    }

    // Show the terms agree status
    const agreed = body.terms_agree === 'yes' ? 'Yes' : 'No';
    lines.push(`**Agreed to Contract:** ${agreed}`);

    // Include all other fields
    const skip = new Set([
      "form", "client_psn", "discord_name",
      "applicant_psn", "applicant_discord",
      "terms_agree"
    ]);
    if (isContract) {
      const key = FORM_KEY_MAP[formName];
      ["value_", "duration_", "operators_"].forEach(prefix => skip.add(`${prefix}${key}`));
    }
    Object.entries(body).forEach(([k, v]) => {
      if (!v || skip.has(k)) return;
      lines.push(`**${labelize(k)}:** ${v}`);
    });

    // Post to Discord
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: lines.join("\n") })
    });

    // Increment counters
    if (isRecruit) recruitCounter++;
    else if (isContract) contractCounter++;

    res.status(303).setHeader("Location", "/submitted.html").end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to submit" });
  }
}

function pad(n) {
  return String(n).padStart(3, "0");
}
function labelize(key) {
  return key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}
function titleKey(key) {
  return key.charAt(0).toUpperCase() + key.slice(1);
}
async function parseFormData(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => (data += chunk));
    req.on("end", () => {
      try {
        const contentType = req.headers["content-type"] || "";
        if (contentType.includes("application/json")) {
          resolve(JSON.parse(data || "{}"));
          return;
        }
        const params = new URLSearchParams(data);
        const obj = {};
        for (const [k, v] of params.entries()) obj[k] = v;
        resolve(obj);
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}