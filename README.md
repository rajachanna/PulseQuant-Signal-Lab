# PulseQuant — Short-Horizon Signal Lab

A broker-independent, historical paper signal research terminal for 2-minute and 5-minute horizons. **No Quotex connection, real orders or account automation.**

[Interactive demo](https://rajachanna.github.io/PulseQuant-Signal-Lab/)

![Actual dashboard screenshot](dashboard.png)

## Implemented
- Three public Kraken minute OHLC series (BTC/USD, ETH/USD, SOL/USD), 720 completed contiguous bars each.
- UTC-aligned 2m/5m aggregation, trend/momentum/reversion heuristic scores, filtering and signal-only mode.
- Automatic virtual contracts at next minute open; exact 2m/5m expiry settlement at final minute close. Fixed stake, configurable hypothetical payout, ties refunded.
- Daily loss budget, profit-entry cutoff, no concurrent contracts, no martingale. Profit cutoff blocks new entries after crossing the limit, not a guaranteed cap. UTC day changes reset the session baseline.
- Interactive chart, countdown in accelerated replay time, signal gauge, equity history, risk controls, full audit export and all six default experiment outcomes.

## Results and boundaries
Default parameters: $1,000 paper capital, $10 stake, 80% win payout, $60 daily loss budget, $100 daily profit-entry cutoff, score threshold 0.36. All six short historical runs lost money. BTC 2m: 27 settled, 12 wins, 15 losses, -$54; BTC 5m: 13 settled, 4 wins, 9 losses, -$58. These are research results, not live broker prices, a validated trading edge, or advice. 80% payout implies a 55.56% break-even win rate excluding ties. Open stake is carried at cost until expiry. No fill spread, latency, broker payout changes, platform-specific price differences or OTC behavior modeled. The replay avoids new contracts that cannot settle before the snapshot ends; the snapshot is a short already-known historical sample, not independent forward evidence.

Quotex published rules restrict automated trading. This project intentionally provides no unofficial API, account automation or workarounds. Any future platform integration requires explicit platform authorization and lawful eligibility.

## Run locally
    python3 -m http.server 8077 --bind 127.0.0.1 --directory web

Open http://127.0.0.1:8077.

    node --test tests/*.test.mjs
    node --check web/app.mjs

To intentionally replace the fixed snapshot: python3 tools/fetch.py. Results change when data is replaced. Source: Kraken public OHLC API.

## Contact & Collaboration
**Telegram:** [@Mukhtiarali_99](https://t.me/Mukhtiarali_99)

**Website:** [NextGen Tech Solutions](https://nextgentechdev.com)
