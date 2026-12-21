import { expect, test } from "vitest";
import ar from "./ar.json";
import en from "./en.json";

type Message = string | readonly { match: Record<string, string> }[];

type Messages = Record<string, Message>;

const PLACEHOLDER = /\{(\w+)\}/g;

function byText(first: string | undefined, second: string | undefined) {
  return (first ?? "").localeCompare(second ?? "");
}

function phrases(messages: Messages) {
  return Object.fromEntries(Object.entries(messages).filter(([name]) => name !== "$schema"));
}

function placeholders(message: Message) {
  const texts =
    typeof message === "string"
      ? [message]
      : message.flatMap((variant) => Object.values(variant.match));

  return [
    ...new Set(texts.flatMap((text) => [...text.matchAll(PLACEHOLDER)].map((found) => found[1]))),
  ].toSorted(byText);
}

function pluralForms(message: Message) {
  return typeof message === "string"
    ? []
    : message.flatMap((variant) => Object.keys(variant.match).map((key) => key.split("=")[1]));
}

test("every English phrase has an Arabic translation", () => {
  expect(Object.keys(phrases(ar)).toSorted(byText)).toEqual(
    Object.keys(phrases(en)).toSorted(byText),
  );
});

test("each Arabic phrase fills in the same values as its English one", () => {
  for (const [name, message] of Object.entries(phrases(en))) {
    expect(placeholders(phrases(ar)[name] ?? ""), name).toEqual(placeholders(message));
  }
});

const COUNTING_PHRASES = Object.entries(phrases(en))
  .filter(([, message]) => typeof message !== "string")
  .map(([name]) => name);

test.each(COUNTING_PHRASES)(
  "the Arabic %s has all six Arabic plural forms, since a missing one shows the phrase's name",
  (name) => {
    expect(pluralForms(phrases(ar)[name] ?? "").toSorted(byText)).toEqual([
      "few",
      "many",
      "one",
      "other",
      "two",
      "zero",
    ]);
  },
);
