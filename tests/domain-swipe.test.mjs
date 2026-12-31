import test from "node:test";
import assert from "node:assert/strict";
import { domainSwipeDirection } from "../src/domainNavigation.ts";

test("horizontal touch swipes advance or return one card", () => {
 assert.equal(domainSwipeDirection(-90, 10), 1);
 assert.equal(domainSwipeDirection(90, -10), -1);
 assert.equal(domainSwipeDirection(-45, 0), 1);
});

test("taps, short movements, and vertical scroll do not change cards", () => {
 assert.equal(domainSwipeDirection(0, 0), 0);
 assert.equal(domainSwipeDirection(44, 0), 0);
 assert.equal(domainSwipeDirection(100, 90), 0);
 assert.equal(domainSwipeDirection(10, -100), 0);
});
