import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../server/index.js";

test("POST /api/estimate calculates the correct monthly cost", async () => {
  const response = await request(app)
    .post("/api/estimate")
    .send({
      inputTokens: 2000000,
      outputTokens: 1000000,
      requiredCapabilities: ["reasoning", "tool_use"],
    });

  assert.equal(response.status, 200);

  const nanoModel = response.body.data.find(
    (model) => model.id === "gpt-5-nano"
  );

  assert.ok(nanoModel);
  assert.equal(nanoModel.estimatedMonthlyCost, 0.5);
});

test("POST /api/estimate returns only models with all required capabilities", async () => {
  const response = await request(app)
    .post("/api/estimate")
    .send({
      inputTokens: 1000000,
      outputTokens: 250000,
      requiredCapabilities: ["reasoning", "vision"],
    });

  assert.equal(response.status, 200);

  assert.ok(
    response.body.data.every(
      (model) =>
        model.capabilities.includes("reasoning") &&
        model.capabilities.includes("vision")
    )
  );
});

test("POST /api/estimate rejects negative token usage", async () => {
  const response = await request(app)
    .post("/api/estimate")
    .send({
      inputTokens: -1000,
      outputTokens: 250000,
      requiredCapabilities: [],
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
});
