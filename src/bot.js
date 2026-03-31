const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');

const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) {
  console.error('Error: BOT_TOKEN not set!');
  process.exit(1);
}

const bot = new TelegramBot(BOT_TOKEN, { polling: true });
const alerts = new Map();
let alertId = 1;

const COINGECKO_API = 'https://api.coingecko.com/api/v3';

// Get current price
async function getPrice(coinId) {
  try {
    const response = await axios.get(`${COINGECKO_API}/simple/price`, {
      params: {
        ids: coinId,
        vs_currencies: 'usd'
      },
      timeout: 10000
    });
    return response.data[coinId]?.usd;
  } catch (error) {
    console.error('Error fetching price:', error.message);
    return null;
  }
}

// Common coin mappings
const coinMap = {
  'btc': 'bitcoin',
  'eth': 'ethereum',
  'sol': 'solana',
  'bnb': 'binancecoin',
  'xrp': 'ripple',
  'ada': 'cardano',
  'doge': 'dogecoin',
  'matic': 'matic-network',
  'dot': 'polkadot',
  'avax': 'avalanche-2'
};

function normalizeCoin(coin) {
  const lower = coin.toLowerCase();
  return coinMap[lower] || lower;
}

// Check alerts every 30 seconds
setInterval(async () => {
  for (const [id, alert] of alerts) {
    const currentPrice = await getPrice(alert.coin);
    if (!currentPrice) continue;

    if (alert.targetType === 'above' && currentPrice >= alert.target) {
      bot.sendMessage(
        alert.chatId,
        `🚀 *ALERT TRIGGERED!*\n\n` +
        `${alert.coin.toUpperCase()} reached $${currentPrice.toLocaleString()}\n` +
        `Target: ≥ $${alert.target.toLocaleString()}`,
        { parse_mode: 'Markdown' }
      );
      alerts.delete(id);
    } else if (alert.targetType === 'below' && currentPrice <= alert.target) {
      bot.sendMessage(
        alert.chatId,
        `📉 *ALERT TRIGGERED!*\n\n` +
        `${alert.coin.toUpperCase()} dropped to $${currentPrice.toLocaleString()}\n` +
        `Target: ≤ $${alert.target.toLocaleString()}`,
        { parse_mode: 'Markdown' }
      );
      alerts.delete(id);
    }
  }
}, 30000);

// /start command
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(
    chatId,
    `👋 *Crypto Price Alert Bot*\n\n` +
    `Commands:\n` +
    `/price <coin> - Cek harga sekarang\n` +
    `/alert <coin> <target> - Set alert\n` +
    `/list - Lihat alert aktif\n` +
    `/cancel <id> - Cancel alert\n\n` +
    `Example: /alert ETH 3000`,
    { parse_mode: 'Markdown' }
  );
});

// /price command
bot.onText(/\/price (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const coin = normalizeCoin(match[1].trim());

  bot.sendMessage(chatId, `⏳ Checking ${coin}...`);

  const price = await getPrice(coin);
  if (price) {
    bot.sendMessage(
      chatId,
      `💰 *${coin.toUpperCase()}*\n` +
      `Price: $${price.toLocaleString()}`,
      { parse_mode: 'Markdown' }
    );
  } else {
    bot.sendMessage(chatId, '❌ Coin not found. Try: btc, eth, sol, bnb, xrp');
  }
});

// /alert command
bot.onText(/\/alert (.+) (.+)/, async (msg, match) => {
  const chatId = msg.chat.id;
  const coin = normalizeCoin(match[1].trim());
  const target = parseFloat(match[2]);

  if (isNaN(target)) {
    bot.sendMessage(chatId, '❌ Invalid price. Example: /alert ETH 3000');
    return;
  }

  const currentPrice = await getPrice(coin);
  if (!currentPrice) {
    bot.sendMessage(chatId, '❌ Coin not found. Try: btc, eth, sol, bnb, xrp');
    return;
  }

  const targetType = target > currentPrice ? 'above' : 'below';

  const alert = {
    id: alertId,
    chatId,
    coin,
    target,
    targetType,
    createdAt: new Date()
  };

  alerts.set(alertId, alert);
  
  bot.sendMessage(
    chatId,
    `✅ *Alert Created* #${alertId}\n\n` +
    `Coin: ${coin.toUpperCase()}\n` +
    `Current: $${currentPrice.toLocaleString()}\n` +
    `Target: ${targetType === 'above' ? '≥' : '≤'} $${target.toLocaleString()}`,
    { parse_mode: 'Markdown' }
  );

  alertId++;
});

// /list command
bot.onText(/\/list/, (msg) => {
  const chatId = msg.chat.id;
  const userAlerts = Array.from(alerts.values()).filter(a => a.chatId === chatId);

  if (userAlerts.length === 0) {
    bot.sendMessage(chatId, '📭 No active alerts');
    return;
  }

  let message = '📋 *Your Alerts*\n\n';
  userAlerts.forEach(alert => {
    message += `#${alert.id}: ${alert.coin.toUpperCase()} ${alert.targetType === 'above' ? '≥' : '≤'} $${alert.target.toLocaleString()}\n`;
  });

  bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
});

// /cancel command
bot.onText(/\/cancel (\d+)/, (msg, match) => {
  const chatId = msg.chat.id;
  const id = parseInt(match[1]);

  const alert = alerts.get(id);
  if (!alert || alert.chatId !== chatId) {
    bot.sendMessage(chatId, '❌ Alert not found');
    return;
  }

  alerts.delete(id);
  bot.sendMessage(chatId, `✅ Alert #${id} cancelled`);
});

console.log('🤖 Crypto Price Alert Bot started!');
console.log('Commands: /start, /price <coin>, /alert <coin> <target>, /list, /cancel <id>');
