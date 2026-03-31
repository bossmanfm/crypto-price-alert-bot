# Crypto Price Alert Bot

Telegram bot untuk alert harga crypto. Monitor harga real-time dan kirim notifikasi kalau target tercapai.

## Features

- `/alert <coin> <target_price>` - Set alert harga
- `/price <coin>` - Cek harga sekarang
- `/list` - Lihat semua alert aktif
- `/cancel <id>` - Cancel alert
- Multi-coin support (BTC, ETH, SOL, dll)

## Setup

1. Copy `.env.example` ke `.env` dan isi:
```
BOT_TOKEN=your_telegram_bot_token
```

2. Install dependencies:
```bash
npm install
```

3. Run:
```bash
npm start
```

## Commands

| Command | Description |
|---------|-------------|
| `/start` | Mulai bot |
| `/price BTC` | Cek harga BTC |
| `/alert ETH 3000` | Alert kalau ETH ≥ $3000 |
| `/list` | Lihat alert aktif |
| `/cancel 1` | Cancel alert #1 |

## API

Menggunakan CoinGecko API (free tier).

## License

MIT
