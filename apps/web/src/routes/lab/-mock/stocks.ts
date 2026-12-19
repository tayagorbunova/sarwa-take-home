export type MockStock = {
  symbol: string;
  name: string;
  price: number;
  previousClose: number;
};

export const MOCK_STOCKS: readonly MockStock[] = [
  { symbol: "AAPL", name: "Apple", price: 337.76, previousClose: 328.73 },
  { symbol: "GOOG", name: "Alphabet", price: 278.61, previousClose: 275.29 },
  { symbol: "NVDA", name: "NVIDIA", price: 141.22, previousClose: 137.77 },
  { symbol: "MSFT", name: "Microsoft", price: 452.15, previousClose: 439.2 },
  { symbol: "AMZN", name: "Amazon", price: 264.38, previousClose: 259.43 },
  { symbol: "SPCX", name: "SpaceX", price: 154, previousClose: 152.41 },
  { symbol: "ANT", name: "Anthropic", price: 155.07, previousClose: 137.5 },
  { symbol: "AVGO", name: "Broadcom", price: 391.05, previousClose: 389.05 },
  { symbol: "META", name: "Meta Platforms", price: 712.46, previousClose: 703.8 },
  { symbol: "TSLA", name: "Tesla", price: 393.33, previousClose: 376.03 },
  { symbol: "BRK.B", name: "Berkshire Hathaway", price: 576.17, previousClose: 566.62 },
  { symbol: "LLY", name: "Eli Lilly", price: 1315, previousClose: 1325 },
  { symbol: "WMT", name: "Walmart", price: 121.78, previousClose: 120.12 },
  { symbol: "MU", name: "Micron Technology", price: 806.37, previousClose: 859.81 },
  { symbol: "AMD", name: "AMD", price: 512.84, previousClose: 507.18 },
  { symbol: "JPM", name: "JPMorgan Chase", price: 304.23, previousClose: 300.9 },
  { symbol: "V", name: "Visa", price: 428.21, previousClose: 423.64 },
  { symbol: "XOM", name: "Exxon Mobil", price: 154.31, previousClose: 150.13 },
  { symbol: "JNJ", name: "Johnson & Johnson", price: 254.11, previousClose: 252.92 },
  { symbol: "MA", name: "Mastercard", price: 654.8, previousClose: 645.77 },
  { symbol: "CSCO", name: "Cisco", price: 130.97, previousClose: 125.22 },
  { symbol: "ABBV", name: "AbbVie", price: 285.17, previousClose: 284.88 },
  { symbol: "PLTR", name: "Palantir", price: 204.26, previousClose: 194.8 },
  { symbol: "COST", name: "Costco", price: 1041.02, previousClose: 1019.7 },
  { symbol: "PG", name: "Procter & Gamble", price: 174.28, previousClose: 171.9 },
  { symbol: "SPY", name: "State Street SPDR S&P 500 ETF", price: 727.39, previousClose: 716.8 },
  { symbol: "QQQ", name: "Invesco QQQ Trust", price: 677.9, previousClose: 667.39 },
  {
    symbol: "DIA",
    name: "State Street SPDR Dow Jones Industrial Average ETF",
    price: 495.34,
    previousClose: 489.09,
  },
  { symbol: "IWM", name: "iShares Russell 2000 ETF", price: 266.81, previousClose: 264.92 },
  {
    symbol: "VTI",
    name: "Vanguard Morningstar Total Stock Market ETF",
    price: 359.8,
    previousClose: 354.71,
  },
];
