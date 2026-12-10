import { test } from "node:test";
import assert from "node:assert/strict";

const baseUrl =
  process.env.FRONTEND_TEST_BASE_URL ?? "http://localhost:3000";

test("frontend API proxy successfully connects to backend", async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`);

  assert.equal(response.status, 200, "Expected HTTP 200 from backend proxy");

  const data = await response.json();
  assert.deepEqual(data, { status: "ok" });
});

test("frontend API proxy handles an invalid backend endpoint", async () => {
  const response = await fetch(`${baseUrl}/api/v1/invalid-endpoint`);

  assert.equal(response.status, 404);
});
