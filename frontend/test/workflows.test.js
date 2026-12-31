import { expect, test } from "bun:test";
import { attentionFirst } from "../src/features/cases/attention-order";
import { decisionQueue } from "../src/features/casework/decision-queue";
import { byUrgency, countByFilter } from "../src/features/casework/task-filter";
import { keepReport, takeReport } from "../src/features/report/pending-report";
import { raisedTo } from "../src/features/cases/raised";
import { safePath } from "../src/features/auth/safe-path";
import { reportAddress, reviewAddress } from "../src/features/report/report-address";
import { involvedDepartments } from "../src/lib/involved";
import { byProblem } from "../src/lib/linked";
import { savedTheme } from "../src/lib/theme";

test("citizens see confirmations and drafts first without losing or mutating results", () => {
  const statuses = ["CLOSED", "ASSIGNED", "DRAFT", "REOPENED", "RESOLVED", "CANCELLED"];
  const page = statuses.map((status) => ({ status }));
  expect(attentionFirst(page).map((item) => item.status)).toEqual([
    "RESOLVED",
    "DRAFT",
    "ASSIGNED",
    "REOPENED",
    "CLOSED",
    "CANCELLED",
  ]);
  expect(page.map((item) => item.status)).toEqual(statuses);
});

test("ready work moves above blocked peers without displacing more urgent work", () => {
  const blocked = { status: "PENDING", priority: "HIGH", canStart: false, dueAt: "2027-01-01" };
  const ready = { ...blocked, canStart: true };
  const urgent = { ...blocked, priority: "CRITICAL" };
  const late = { ...blocked, overdue: true };
  const earlier = { ...blocked, dueAt: "2026-12-31" };
  const tasks = [earlier, blocked, ready, urgent, late];
  expect(byUrgency(tasks, "all", true)).toEqual([urgent, late, earlier, ready, blocked]);
  expect(byUrgency(tasks, "all")).toEqual([urgent, late, earlier, blocked, ready]);
  expect(byUrgency(tasks, "ready", true)).toEqual([ready]);
  expect(countByFilter(tasks)).toEqual({ all: 5, overdue: 1, ready: 1, waiting: 4, active: 0 });
});

test("a fresh manual form does not consume a message for another chat", () => {
  const chat = "10000000-0000-4000-8000-000000000001";
  const pending = { chat, text: "example", files: [] };
  keepReport(pending);
  expect(reportAddress(chat, null, { conversation: null, finished: false })).toBeNull();
  expect(takeReport("another-chat")).toBeNull();
  expect(takeReport(chat)).toEqual(pending);
  expect(takeReport(chat)).toBeNull();
});

test("light theme is the fallback when browser storage is unavailable", () => {
  expect(savedTheme()).toBe("light");
});

test("senior decisions use the escalation deadline and explain a disputed case only once", () => {
  const first = { id: "A", dueAt: "2027-02-01", escalationDueAt: "2027-01-01" };
  const second = { id: "B", dueAt: "2027-01-03" };
  const dispute = { ...first, attentionReason: "Order disputed" };
  const overview = {
    escalatedCases: [second, first],
    needsIntervention: [{ id: "C" }],
    disputedPlans: [dispute],
  };
  expect(decisionQueue(overview)).toEqual([dispute, second, { id: "C" }]);
  expect(overview.escalatedCases).toEqual([second, first]);
});

test("sign-in keeps the selected conversation and opens its review step", () => {
  const chat = "10000000-0000-4000-8000-000000000002";
  const next = new URL(safePath(reviewAddress(chat)), "http://samadhan.invalid");
  expect(next.pathname).toBe("/report");
  expect(next.searchParams.get("chat")).toBe(chat);
  expect(next.searchParams.get("review")).toBe("1");
});

test("review responsibility ends when the citizen is asked to confirm or the case ends", () => {
  for (const escalationLevel of ["SUPERVISOR", "SENIOR_OFFICER"]) {
    expect(raisedTo({ status: "REOPENED", escalationLevel })).toBe(escalationLevel);
    for (const status of ["RESOLVED", "CLOSED", "CANCELLED"]) {
      expect(raisedTo({ status, escalationLevel })).toBeNull();
    }
  }
});

test("reports of one problem share a row under the most urgent one, and none is lost", () => {
  const item = (id, group) => ({ id, group: group && { id: group, reports: 2 } });
  const items = [item(1, "A"), item(2, null), item(3, "B"), item(4, "A"), item(5, null), item(6, "A")];
  const rows = byProblem(items, ({ group }) => group);
  expect(rows.map(({ first }) => first.id)).toEqual([1, 2, 3, 5]);
  expect(rows[0].others.map(({ id }) => id)).toEqual([4, 6]);
  expect(rows.flatMap(({ first, others }) => [first, ...others])).toHaveLength(items.length);
});

test("a case names every department once, the lead first even without a task", () => {
  const [water, road, light] = ["D022", "D021", "D005"].map((id) => ({ id, name: id }));
  const names = (item) => involvedDepartments(item).map(({ name }) => name);
  expect(names({ department: water, departments: [road, water, light] })).toEqual(["D022", "D021", "D005"]);
  expect(names({ department: water, departments: [road, light] })).toEqual(["D022", "D021", "D005"]);
  expect(names({ department: null, departments: [] })).toEqual([]);
});
