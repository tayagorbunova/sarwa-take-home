# Scaling

Some decisions I made to keep the app running smoothly as the number of stocks grows.

## Loading the list in pages

The list loads 50 stocks at a time, and fetches the next 50 as you scroll near the end. Search runs on the server, so it can find stocks you haven't loaded yet.

## Live prices only for what's on screen

Only the rows you can see, and the stock you've opened, get live prices. Measured with the CPU slowed down 4× to stand in for a phone:

|                                        | All 500 rows | About 15 visible rows |
| -------------------------------------- | -----------: | --------------------: |
| Main thread time on prices, per second |       435 ms |                 57 ms |
| Tasks over 50 ms, in 10 seconds        |           11 |                     0 |

## Keeping data small

I made sure the list's responses and the live price updates carry as little data as possible. Each trend line sends its timing once, followed by a plain list of prices. That's about five times smaller than sending every point with its own time, and compression shrinks it about five times again.

Live price updates carry only what a row needs: the symbol, price, time and session, about 75 bytes each. The day's statistics go only to the stock you've opened.

## Pausing hidden tabs

Browsers slow down hidden tabs, but not their WebSockets, so a forgotten tab would keep downloading prices all day. After a minute in the background, the app closes its socket, and catches up when you come back.

## Letting the browser skip rows

The rows use `content-visibility: auto`, so the browser skips drawing the ones off screen but keeps them in the page. In a production build with all 510 rows loaded and the same 4× slowdown, a scroll frame went from about 51 ms to 29 ms.

A virtual list, which only draws the rows on screen, was an option too. I left it out because taking rows out of the page breaks the browser's find, keyboard navigation and returning focus to the stock you opened. With the other optimizations in place, I'd rather measure with real data before reaching for one.
