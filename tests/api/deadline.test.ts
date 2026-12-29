import assert from "node:assert/strict";
import { test } from "node:test";
import { groupOf, movedDeadline } from "~/lib/deadline";

const now = new Date(2026, 11, 29, 15, 30);

test("a deadline moves by days and keeps its time", () => {
  assert.deepEqual(movedDeadline(new Date(2026, 11, 30, 9, 0), 7, now), new Date(2027, 0, 6, 9, 0));
  // One that has passed moves from today, not from its old day.
  assert.deepEqual(movedDeadline(new Date(2026, 11, 1, 9, 0), 1, now), new Date(2026, 11, 30, 9, 0));
});

test("commitments are grouped by what needs attention first", () => {
  const at = (status: string, days: number) =>
    groupOf({ status, deadline: new Date(now.getTime() + days * 86_400_000) }, now);
  assert.equal(at("to_check", 7), "soon");
  assert.equal(at("to_check", 7.1), "later");
  assert.equal(at("to_check", -0.1), "overdue");
  assert.equal(at("expired", -3), "overdue");
  assert.equal(at("done", -3), "closed");
  assert.equal(at("not_actual", 3), "closed");
  assert.equal(at("ideas_backlog", 1), "ideas");
});
