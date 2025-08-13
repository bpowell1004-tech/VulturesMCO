export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const body = req.body;

    // Determine if it's a recruit form or contract form
    const isRecruit = body.formType === "recruit";

    // Use specific webhook vars if present, otherwise fall back to a single catch-all
    const contractsHook = process.env.DISCORD_WEBHOOK_CONTRACTS || process.env.DISCORD_WEBHOOK_URL;
    const recruitsHook  = process.env.DISCORD_WEBHOOK_RECRUITS  || process.env.DISCORD_WEBHOOK_URL;
    const webhook = isRecruit ? recruitsHook : contractsHook;

    if (!webhook) {
      return res.status(500).json({ error: "Missing Discord webhook env vars" });
    }

    // Build the message to send to Discord
    let lines = [];
    if (isRecruit) {
      lines.push(`**New Recruitment Application**`);
      lines.push(`**PSN:** ${body.psn || "N/A"}`);
      lines.push(`**Discord:** ${body.discord || "N/A"}`);
      lines.push(`**Specialties:** ${body.specialties || "N/A"}`);
      lines.push(`**Experience:** ${body.experience || "N/A"}`);
      lines.push(`**Availability:** ${body.availability || "N/A"}`);
      lines.push(`**Agreed to Contract:** Yes`);
    } else {
      lines.push(`**${body.missionType || "Contract"}**`);
      lines.push(`**PSN:** ${body.psn || "N/A"}`);
      lines.push(`**Discord:** ${body.discord || "N/A"}`);
      lines.push(`**Start Location:** ${body.startLocation || "N/A"}`);
      lines.push(`**Destination:** ${body.destination || "N/A"}`);
      lines.push(`**Value Escort:** ${body.valueEscort || "N/A"}`);
      lines.push(`**Duration Escort:** ${body.durationEscort || "N/A"}`);
      lines.push(`**Operators Escort:** ${body.operatorsEscort || "N/A"}`);
      lines.push(`**Deposit:** ${body.deposit || "N/A"}`);
      lines.push(`**Total Payment:** ${body.total || "N/A"}`);
      lines.push(`**Agreed to Contract:** Yes`);
    }

    // Send the message to Discord
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: lines.join("\n"),
      }),
    });

    if (!response.ok) {
      throw new Error(`Discord responded with status ${response.status}`);
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message || "Internal Server Error" });
  }
}
