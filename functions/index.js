const functions = require("firebase-functions");
const axios = require("axios");
const cors = require("cors")({ origin: true });

exports.sendAlert = functions.https.onRequest((req, res) => {
  return cors(req, res, async () => {
    if (req.method !== "POST") {
      return res.status(405).send({ error: "Método não permitido" });
    }

    const { chatId, lat, lng, source } = req.body;

    if (!chatId) {
      return res.status(400).send({ error: "Chat ID não informado." });
    }

    // Lê a chave direto do arquivo .env
    const botToken = process.env.TELEGRAM_TOKEN;

    if (!botToken) {
      return res.status(500).send({ error: "Token do Telegram não configurado no servidor." });
    }

    let mensagem = `🚨 *ALERTA DE EMERGÊNCIA*\nOrigem: ${source || "Desconhecida"}\n`;

    if (lat && lng) {
      mensagem += `📍 Localização: https://maps.google.com/?q=${lat},${lng}`;
    } else {
      mensagem += `⚠️ GPS indisponível no momento do disparo.`;
    }

    try {
      await axios.post(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        chat_id: chatId,
        text: mensagem,
        parse_mode: "Markdown"
      });

      return res.status(200).send({ status: "success", message: "Alerta enviado!" });
    } catch (error) {
      console.error("Erro ao enviar via Telegram:", error.response ? error.response.data : error.message);
      return res.status(500).send({ error: "Falha ao enviar mensagem no Telegram." });
    }
  });
});