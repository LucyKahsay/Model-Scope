import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../server/index.js";

test("GET /api/models returns all 20 models", async () => {
  const response = await request(app).get("/api/models");

  assert.equal(response.status, 200);
  assert.equal(response.body.status, "success");
  assert.equal(response.body.results, 20);
});

test("GET /api/models filters models by capability", async () => {
  const response = await request(app)
    .get("/api/models")
    .query({ capability: "reasoning" });

  assert.equal(response.status, 200);

  assert.ok(
    response.body.data.every((model) =>
      model.capabilities.includes("reasoning")
    )
  );
});

test("GET /api/models searches by provider", async () => {
  const response = await request(app)
    .get("/api/models")
    .query({ q: "OpenAI" });

  assert.equal(response.status, 200);

  assert.ok(
    response.body.data.every((model) => model.provider === "OpenAI")
  );
});
