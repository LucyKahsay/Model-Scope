import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../server/index.js";
import db from "../server/database/connection.js";

test("POST /api/submissions rejects an invalid submission type", async () => {
  const response = await request(app)
    .post("/api/submissions")
    .send({
      type: "invalid_type",
      model_name: "Test Model",
      provider: "Test Provider",
    });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
});

test("POST /api/submissions rejects a negative price", async () => {
  const response = await request(app)
    .post("/api/submissions")
    .send({
      type: "new_model",
      model_name: "Test Model",
      provider: "Test Provider",
      input_price: -5,
    });

  assert.equal(response.status, 400);
});

test("POST /api/submissions saves a valid submission", async () => {
  const response = await request(app)
    .post("/api/submissions")
    .send({
      type: "new_model",
      model_name: "Automated Test Model",
      provider: "Test Provider",
      input_price: 1,
      output_price: 2,
      notes: "Created by automated test",
    });

  assert.equal(response.status, 201);
  assert.equal(response.body.status, "success");

  const savedSubmission = db
    .prepare("SELECT * FROM submissions WHERE id = ?")
    .get(response.body.submissionId);

  assert.ok(savedSubmission);
  assert.equal(savedSubmission.model_name, "Automated Test Model");

  // Remove the test record so it doesn't remain in the real database.
  db.prepare("DELETE FROM submissions WHERE id = ?")
    .run(response.body.submissionId);
});
