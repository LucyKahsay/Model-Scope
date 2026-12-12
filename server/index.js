import express from "express";
import db from "./database/connection.js";
import path from "node:path";

const app = express();


app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    status: "success",
    message: "ModelScope API is running!",
  });
});




app.get("/api/models", (req, res) => {
  try {
    // Read filters from the URL
    const { q, capability, maxPrice, minContext, sort } = req.query;

    // Get all models from SQLite
    let models = db.prepare("SELECT * FROM models").all();

    // Convert capabilities from JSON text into JavaScript arrays
    models = models.map((model) => ({
      ...model,
      capabilities: JSON.parse(model.capabilities),
    }));

    // Search by model name or provider
    if (q) {
      const search = String(q).toLowerCase();

      models = models.filter(
        (model) =>
          model.name.toLowerCase().includes(search) ||
          model.provider.toLowerCase().includes(search)
      );
    }

    // Filter by required capability
    if (capability) {
      models = models.filter((model) =>
        model.capabilities.includes(String(capability))
      );
    }

    // Filter by maximum input and output price
    if (maxPrice !== undefined) {
      const priceLimit = Number(maxPrice);

      models = models.filter(
        (model) =>
          model.input_price <= priceLimit &&
          model.output_price <= priceLimit
      );
    }

    // Filter by minimum context window
    if (minContext !== undefined) {
      const contextLimit = Number(minContext);

      models = models.filter(
        (model) => model.context_window >= contextLimit
      );
    }


    // Sort models
    if (sort === "price_asc") {
    models.sort((a, b) => a.input_price - b.input_price);
    } else if (sort === "price_desc") {
    models.sort((a, b) => b.input_price - a.input_price);
    } else if (sort === "context_desc") {
    models.sort((a, b) => b.context_window - a.context_window);
    } else if (sort === "name_asc") {
    models.sort((a, b) => a.name.localeCompare(b.name));
    }

    // Return the results
    res.json({
      status: "success",
      results: models.length,
      data: models,
    });
  } catch (error) {
    console.error("Error fetching models:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve models.",
    });
  }
});



app.get("/api/models/:id", (req, res) => {
  try {
    const { id } = req.params;

    const model = db
      .prepare("SELECT * FROM models WHERE id = ?")
      .get(id);

    if (!model) {
      return res.status(404).json({
        status: "error",
        message: "Model not found.",
      });
    }

    model.capabilities = JSON.parse(model.capabilities);

    res.json({
      status: "success",
      data: model,
    });
  } catch (error) {
    console.error("Error fetching model:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve model.",
    });
  }
});




app.post("/api/estimate", (req, res) => {
  try {
    const { inputTokens, outputTokens, requiredCapabilities } = req.body;
    const validCapabilities = [
      "reasoning",
      "vision",
      "tool_use",
      "open_weights",
    ];


    if (
      typeof inputTokens !== "number" ||
      !Number.isFinite(inputTokens) ||
      inputTokens < 0 ||
      typeof outputTokens !== "number" ||
      !Number.isFinite(outputTokens) ||
      outputTokens < 0 ||
      !Array.isArray(requiredCapabilities) ||
      !requiredCapabilities.every((capability) =>
        validCapabilities.includes(capability)
      )
) {
      return res.status(400).json({
        status: "error",
        message: "Invalid estimation data.",
      });
}

    // Get all models from SQLite
    let models = db.prepare("SELECT * FROM models").all();

    // Convert capabilities into JavaScript arrays
    models = models.map((model) => ({
      ...model,
      capabilities: JSON.parse(model.capabilities),
    }));

    // Keep only models that support ALL required capabilities
    models = models.filter((model) =>
      requiredCapabilities.every((capability) =>
        model.capabilities.includes(capability)
      )
    );

    // Calculate estimated monthly cost
    models = models.map((model) => {
      const inputCost =
        (inputTokens / 1_000_000) * model.input_price;

      const outputCost =
        (outputTokens / 1_000_000) * model.output_price;

      return {
        ...model,
        estimatedMonthlyCost: inputCost + outputCost,
      };
    });

    // Rank models from cheapest to most expensive
    models.sort(
      (a, b) => a.estimatedMonthlyCost - b.estimatedMonthlyCost
    );

    // Return the results
    res.json({
      status: "success",
      results: models.length,
      data: models,
    });
  } catch (error) {
    console.error("Error estimating costs:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to estimate costs.",
    });
  }
});


// Submit a new model or pricing update
app.post("/api/submissions", (req, res) => {
  try {
    const {
      type,
      model_name,
      provider,
      input_price,
      output_price,
      notes,
    } = req.body;

    if (
      !["new_model", "price_update"].includes(type) ||
      typeof model_name !== "string" ||
      !model_name.trim() ||
      typeof provider !== "string" ||
      !provider.trim() ||
      (input_price !== undefined &&
        (typeof input_price !== "number" ||
          !Number.isFinite(input_price) ||
          input_price < 0)) ||
      (output_price !== undefined &&
        (typeof output_price !== "number" ||
          !Number.isFinite(output_price) ||
          output_price < 0)) ||
      (notes !== undefined && typeof notes !== "string")
    ) {
      return res.status(400).json({
        status: "error",
        message: "Invalid submission data.",
      });
    }

    const result = db.prepare(`
      INSERT INTO submissions (
        type,
        model_name,
        provider,
        input_price,
        output_price,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      type,
      model_name.trim(),
      provider.trim(),
      input_price ?? null,
      output_price ?? null,
      notes?.trim() || null
    );

    res.status(201).json({
      status: "success",
      message: "Submission received successfully.",
      submissionId: Number(result.lastInsertRowid),
    });
  } catch (error) {
    console.error("Submission error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to save submission.",
    });
  }
});


// Serve the React production build
app.use(express.static(path.resolve("dist")));

// Send React's index.html for frontend routes
app.get("/{*splat}", (req, res) => {
  res.sendFile(path.resolve("dist/index.html"));
});

export default app;
