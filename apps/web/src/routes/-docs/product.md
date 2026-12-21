# Product decisions

I'd never built a trading app before, so I started by studying how apps like Robinhood, Google Finance, Yahoo Finance or Sarwa itself behave. Most of my decisions are based on this research.

## Open questions

### Who's using the app?

To pick a rendering strategy, and to understand how the app should behave, I first needed to know who's using it. The brief doesn't say, but a watchlist suggests a signed-in user. So I went with an app for signed-in users rather than a public site, and left out the sign-in itself. The brief doesn't ask for one, and a sign-in would mean accounts, passwords and a database. It would also put a sign-up form between the reviewers and the app. So the browser stands in for the user's account and keeps the watchlist. The [Technical](technical) page explains what this meant for rendering.

### Which stocks?

I went with about 510 of the best-known US stocks: the S&P 500, five popular index funds, SpaceX and Anthropic. That's a lot on purpose, so you can see how the app copes with many rows: loading them in pages, drawing them smoothly and streaming live prices only for what's on screen. The [Scaling](scaling) page has the details.

All the data behind them is invented and simulated, but I tried to keep it close to real life. Well-known names trade near the prices you'd expect, each stock moves at its own pace, and stocks move together a little, as real ones do.

### How does the market behave?

I tried to keep it as close to the real market as I could, following Sarwa's own [trading hours](https://help.sarwa.co/hc/en-us/articles/37396908934301-When-can-I-trade) and what I usually see in trading apps. Sarwa trades US stocks 24 hours a day on weekdays, in four sessions: overnight, pre-market, regular hours from 9:30 AM to 4 PM, and after hours. The app follows the same sessions, closes on weekends and US market holidays, and closes early on days like Christmas Eve.

A trading day runs from 8 PM to 8 PM New York time, so the 1D chart shows all four sessions in order.

### What's the price when the market is closed?

Prices keep moving outside regular hours, just more thinly, so I had to decide what the day's change is measured from. In the list, it counts from the last close before the current trading day, so the change always matches the price next to it. On a stock's chart, I split it into two lines: the regular session's change, and the move since the 4 PM close. One blended number would hide how much moved in thin trading.

### How do the charts work?

The brief asks for periods like "1D, 1W, 1Y, and so on", so I went with six: 1D, 1W, 1M, 3M, 1Y and 5Y. Each one zooms out a step:

- **1D** shows today in detail, across all four sessions, from overnight to after hours.
- **1W** and **1M** show the last week and month, with a few points a day.
- **3M** and **1Y** show each day's closing price.
- **5Y** shows one price a week, for the long view.

There are two kinds of chart. The line is the default, because it answers the question most people have at a glance: did it go up?

Candles are for a closer look. Each one shows where the price opened and closed in a stretch of time, and how high and low it went in between. So you can see how much a stock swung, not only where it ended up. A candle covers more time than a point on the line, such as 30 minutes on 1D, so they stay readable on a phone.

### How does the watchlist work?

The watchlist is saved in your browser, since there are no accounts, and it stays in sync across your open tabs.

Starring a stock takes effect immediately. If you remove one by mistake, you can undo it.

With accounts, the watchlist would move to a server. Then I'd use optimistic updates: show the star straight away, and roll it back if the save fails.

### What happens when the connection drops?

The app should never pass old prices off as live. When the connection drops, prices turn grey and a message shows when they were last updated. The app retries automatically. Prices catch up when the connection returns. If the connection recovers within a second, no message appears.

You can try this in Demo settings, along with delayed prices and different market hours.

## Beyond the brief

- **Market status**, with the time left until the market opens or closes
- **Key statistics**, such as the day's range and volume
- **Reading past prices** on the chart, by mouse, touch or keyboard, and with a screen reader
- **Shareable links**, since the stock, the period and the chart type live in the address
- **Arabic**, right to left, since Sarwa has an Arabic site
- **Light and dark themes**
- **Search** across all the stocks, not only the ones loaded
