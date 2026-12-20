import { expect, test } from "vitest";
import { marketStatus } from "./calendar.ts";

test("opens at 9:30 New York time on both sides of daylight saving", () => {
  const fridayBeforeTheChange = Date.UTC(2026, 2, 6, 14, 30);
  const mondayAfterTheChange = Date.UTC(2026, 2, 9, 13, 30);

  expect(marketStatus(fridayBeforeTheChange - 1).state).toBe("pre-market");
  expect(marketStatus(fridayBeforeTheChange).state).toBe("regular");
  expect(marketStatus(mondayAfterTheChange - 1).state).toBe("pre-market");
  expect(marketStatus(mondayAfterTheChange).state).toBe("regular");
});

test("stays closed on US market holidays, until the overnight session the evening before the next trading day", () => {
  const christmasMorning = Date.UTC(2026, 11, 25, 16);
  const sundayEvening = Date.UTC(2026, 11, 28, 1);

  expect(marketStatus(christmasMorning)).toEqual({
    state: "closed",
    time: christmasMorning,
    changesAt: sundayEvening,
    isEarlyClose: false,
    holiday: "christmas-day",
  });
  expect(marketStatus(sundayEvening + 1).state).toBe("overnight");
});

test("runs no overnight session the evening before a holiday", () => {
  const christmasEveEvening = Date.UTC(2026, 11, 25, 2);

  expect(marketStatus(christmasEveEvening).state).toBe("closed");
  expect(marketStatus(christmasEveEvening).holiday).toBeNull();
});

test("closes at 1 PM on Christmas Eve, and after hours at 5 PM", () => {
  const oneInTheAfternoon = Date.UTC(2026, 11, 24, 18);
  const fiveInTheAfternoon = Date.UTC(2026, 11, 24, 22);

  expect(marketStatus(oneInTheAfternoon - 1)).toMatchObject({
    state: "regular",
    changesAt: oneInTheAfternoon,
    isEarlyClose: true,
  });
  expect(marketStatus(oneInTheAfternoon)).toMatchObject({
    state: "after-hours",
    changesAt: fiveInTheAfternoon,
    isEarlyClose: true,
  });
  expect(marketStatus(fiveInTheAfternoon).state).toBe("closed");
});

test("changes state at the moment it promised, not a second later", () => {
  const thursday = (hour: number) => Date.UTC(2026, 11, 17, hour);
  const fridayEvening = Date.UTC(2026, 11, 19, 1);
  const sundayEvening = Date.UTC(2026, 11, 21, 1);

  expect(marketStatus(thursday(9)).state).toBe("pre-market");
  expect(marketStatus(thursday(21)).state).toBe("after-hours");
  expect(marketStatus(fridayEvening).state).toBe("closed");
  expect(marketStatus(sundayEvening).state).toBe("overnight");
});

test("counts down a normal regular session to 4 PM", () => {
  const thursdayNoon = Date.UTC(2026, 11, 17, 17);

  expect(marketStatus(thursdayNoon)).toEqual({
    state: "regular",
    time: thursdayNoon,
    changesAt: Date.UTC(2026, 11, 17, 21),
    isEarlyClose: false,
    holiday: null,
  });
});
