# Fastest Nested JSON Flattener to Dotted CSV

![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/cryptokom-tech/json-flattener-dotted-csv/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/cryptokom-tech/json-flattener-dotted-csv/reward.svg)

A fast nested-JSON flattener to dotted-column CSV in a single Node.js 22
program (`main.ts`, standard library only), entered in make.fun's
[Fastest Nested JSON Flattener to Dotted CSV bounty](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce).

## The task

Read a JSON array of objects from `/input/<id>.in` and write a
deterministic CSV table to `/output/<id>.out`: nested plain objects flatten
to dotted keys (`a.b.c`); arrays stay as compact JSON strings; null and
missing fields are empty cells; all unique column names are sorted by
JavaScript's default string order; fields holding a comma, quote, LF or CR
are quoted per RFC 4180 (inner quotes doubled); every line ends with LF.
Least CPU time wins.

## How it works

`main.ts` parses the input once with `JSON.parse`, walks each row once with
a recursive flatten into per-row `[name, cell]` pairs while collecting the
column set in a null-prototype object (so keys like `__proto__` and
`constructor` stay data), sorts the column names with default `sort()`,
then emits each row by indexing its cells into a pre-sized array and
joining. Numbers are written with `String(v)`, which is exactly
`JSON.stringify(v)` for every finite number; arrays with the native
`JSON.stringify`. Output is written in a single `writeFileSync`.

## Local check

The kit's public examples pass byte-for-byte (5/5, including the practice
test), and the program matches an independent naive implementation on 300
randomised fuzz inputs covering dotted keys, `__proto__` keys, emoji and
non-ASCII keys, nested arrays/objects, nulls, exponent numbers, and
quoting edge cases.
