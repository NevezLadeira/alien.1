// Arquivo: dist/FunctionsAll/Payments/NowPayments.js
const axios = require('axios');

function getApiKey(client) {
    return client.db.General.get('ConfigGeral.NowPayments.apiKey');
}

async function createCharge(client, amountBRL, orderDescription, userId) {
    const apiKey = getApiKey(client);
    if (!apiKey) {
        console.error('[NOWPayments] API Key não configurada.');
        return null;
    }
    const body = {
        price_amount: amountBRL,
        price_currency: 'brl',
        pay_currency: 'ltc',
        order_description: orderDescription,
        order_id: `${userId}-${Date.now()}`,
    };
    try {
        const response = await axios.post('https://api.nowpayments.io/v1/payment', body, {
            headers: { 'x-api-key': apiKey }
        });
        return response.data;
    } catch (error) {
        console.error("[NOWPayments] Erro ao criar cobrança:", error.response?.data || error.message);
        return null;
    }
}

// ===== NOVA FUNÇÃO ADICIONADA AQUI =====
/**
 * Busca todos os detalhes de um pagamento na NOWPayments.
 * @param {import('discord.js').Client} client O cliente do Discord.
 * @param {string} paymentId O ID do pagamento.
 * @returns {Promise<object|null>} O objeto completo do pagamento.
 */
async function getPaymentDetails(client, paymentId) {
    const apiKey = getApiKey(client);
    if (!apiKey) return null;

    try {
        const response = await axios.get(`https://api.nowpayments.io/v1/payment/${paymentId}`, {
            headers: { 'x-api-key': apiKey }
        });
        return response.data;
    } catch (error) {
        if (error.response?.status !== 404) {
            console.error(`[NOWPayments] Erro ao buscar detalhes para ${paymentId}:`, error.message);
        }
        return null;
    }
}

// Função antiga modificada para usar a nova
async function getPaymentStatus(client, paymentId) {
    const paymentDetails = await getPaymentDetails(client, paymentId);
    return paymentDetails ? paymentDetails.payment_status : null;
}

module.exports = { createCharge, getPaymentStatus, getPaymentDetails };