const axios = require("axios");

function formatMessage(job) {
  const remoteLabel = job.remote ? "Remote" : "Onsite/Hybrid";
  const location = job.location?.trim() || "Location not specified";

  return (
    `🎯 New co-op match: ${job.title}\n` +
    `🏢 ${job.company}\n` +
    `📍 ${location} (${remoteLabel})\n` +
    `🔗 ${job.url}`
  );
}

async function sendTelegramMessage(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    throw new Error(
      "TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID must be set as environment variables."
    );
  }

  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  await axios.post(url, {
    chat_id: chatId,
    text,
    disable_web_page_preview: false,
  });
}

async function notifyNewJobs(jobs) {
  for (const job of jobs) {
    try {
      await sendTelegramMessage(formatMessage(job));
      // Small delay to stay well under Telegram's rate limits if many
      // jobs match in one run.
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (err) {
      console.error(`[notify] failed to send message for "${job.title}":`, err.message);
    }
  }
}

module.exports = { notifyNewJobs, formatMessage };
