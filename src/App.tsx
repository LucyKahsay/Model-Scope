
import { useState, useEffect } from "react";
import "./App.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "";

interface Model {
  id: string;
  name: string;
  provider: string;
  input_price: number;
  output_price: number;
  context_window: number;
  max_output: number;
  speed: string;
  capabilities: string[];
}

interface Estimate extends Model {
  estimatedMonthlyCost: number;
}

function formatTokens(value: number): string {
  if (value >= 1_000_000) {
    return `${value / 1_000_000}M`;
  }

  if (value >= 1_000) {
    return `${value / 1_000}K`;
  }

  return value.toString();
}

function formatPrice(value: number): string {
  return value.toLocaleString("en-US", {
    maximumFractionDigits: 4,
  });
}

function App() {
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModels, setSelectedModels] = useState<string[]>([]);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState("");
  const [submissionOpen, setSubmissionOpen] = useState(false);
  const [submissionType, setSubmissionType] = useState("new_model");
  const [submissionName, setSubmissionName] = useState("");
  const [submissionProvider, setSubmissionProvider] = useState("");
  const [submissionInputPrice, setSubmissionInputPrice] = useState("");
  const [submissionOutputPrice, setSubmissionOutputPrice] = useState("");
  const [submissionNotes, setSubmissionNotes] = useState("");
  const [submissionMessage, setSubmissionMessage] = useState("");
  const [submissionError, setSubmissionError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [capability, setCapability] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minContext, setMinContext] = useState("");
  const [sort, setSort] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // COST SIMULATOR STATE
  const [inputTokens, setInputTokens] = useState(1000000);
  const [outputTokens, setOutputTokens] = useState(250000);

  const [requiredCapabilities, setRequiredCapabilities] = useState<string[]>([]);

  const [selectedPreset, setSelectedPreset] = useState("chatbot");

  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [estimating, setEstimating] = useState(false);
  const [estimateError, setEstimateError] = useState("");
  const [hasCalculated, setHasCalculated] = useState(false);

  useEffect(() => {
    const fetchModels = async () => {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams();

        if (search) params.set("q", search);
        if (capability) params.set("capability", capability);
        if (maxPrice) params.set("maxPrice", maxPrice);
        if (minContext) params.set("minContext", minContext);
        if (sort) params.set("sort", sort);

        const response = await fetch(
          `${API_BASE_URL}/api/models?${params.toString()}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch models");
        }

        const result = await response.json();
        setModels(result.data);
      } catch (error) {
        setError("Unable to load models. Please try again.");
        console.error("Error fetching models:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchModels();
  }, [search, capability, maxPrice, minContext, sort]);
  // The array tells React which values this effect depends on.
 

  useEffect(() => {
  const handleKeyDown = (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      setCommandOpen((previous) => !previous);
    }

    if (event.key === "Escape") {
      setCommandOpen(false);
    }
  };

  window.addEventListener("keydown", handleKeyDown);

  return () => {
    window.removeEventListener("keydown", handleKeyDown);
  };
}, []);
  const applyPreset = (preset: string) => {
    setSelectedPreset(preset);

    if (preset === "chatbot") {
      setInputTokens(1000000);
      setOutputTokens(250000);
      setRequiredCapabilities([]);
    }

    if (preset === "coding") {
      setInputTokens(2000000);
      setOutputTokens(1000000);
      setRequiredCapabilities(["reasoning", "tool_use"]);
    }

    if (preset === "summarizer") {
      setInputTokens(5000000);
      setOutputTokens(500000);
      setRequiredCapabilities([]);
    }
  };

  const calculateCosts = async () => {
    try {
      setEstimating(true);
      setEstimateError("");
      setEstimates([]);
      setHasCalculated(false);

      const response = await fetch(`${API_BASE_URL}/api/estimate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputTokens,
          outputTokens,
          requiredCapabilities,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to estimate costs.");
      }

      setEstimates(result.data);
      setHasCalculated(true);
    } catch (error) {
      setEstimateError(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setEstimating(false);
    }
  };


  const submitSuggestion = async () => {
  setSubmitting(true);
  setSubmissionError("");
  setSubmissionMessage("");

  try {
    const response = await fetch(`${API_BASE_URL}/api/submissions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: submissionType,
        model_name: submissionName,
        provider: submissionProvider,
        input_price:
          submissionInputPrice === ""
            ? undefined
            : Number(submissionInputPrice),
        output_price:
          submissionOutputPrice === ""
            ? undefined
            : Number(submissionOutputPrice),
        notes: submissionNotes,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Submission failed.");
    }

    setSubmissionMessage("Your submission was received successfully!");

    setSubmissionName("");
    setSubmissionProvider("");
    setSubmissionInputPrice("");
    setSubmissionOutputPrice("");
    setSubmissionNotes("");
  } catch (error) {
    setSubmissionError(
      error instanceof Error ? error.message : "Something went wrong."
    );
  } finally {
    setSubmitting(false);
  }
};
  

  const toggleModel = (modelId: string) => {
  setSelectedModels((previous) => {
    if (previous.includes(modelId)) {
      return previous.filter((id) => id !== modelId);
    }

    if (previous.length >= 3) {
      return previous;
    }

    return [...previous, modelId];
  });
};


  const toggleCapability = (capability: string) => {
  setRequiredCapabilities((previous) =>
    previous.includes(capability)
      ? previous.filter((item) => item !== capability)
      : [...previous, capability]
  );
};

  const clearFilters = () => {
    setSearch("");
    setCapability("");
    setMaxPrice("");
    setMinContext("");
    setSort("");
  };

  const hasActiveFilters = Boolean(
    search || capability || maxPrice || minContext || sort
  );

  return (
    <>
      <nav className="navbar">
        <div className="logo">
          Model<span>Scope.</span>
        </div>

        <div className="nav-links">
          <a href="#models">Explore</a>
          <a href="#simulator">Cost Simulator</a>
          <a href="#compare">Compare</a>

          <button
            className="nav-submit-button"
            onClick={() => {
              setSubmissionMessage("");
              setSubmissionError("");
              setSubmissionOpen(true);
    }}
>
  Suggest a Model
</button>
        </div>
      </nav>

      <main>
        <section className="hero">
          <div className="eyebrow">THE AI MODEL DIRECTORY</div>

          <h1>
            Find the right AI model for <span>your next idea.</span>
          </h1>

          <p>
            Explore AI models, compare capabilities, and understand their
            costs before choosing the right one for your project.
          </p>

          <div className="search">
            <input
              type="text"
              placeholder="Search models, providers, or capabilities..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </section>

        <section id="models">
          <div className="section-heading">
            <h2>Explore models</h2>
            <span>
              {loading ? "Updating..." : `${models.length} models found`}
            </span>
          </div>

          <div className="filter-bar">
            <div className="filter-control">
              <label htmlFor="capability-filter">Capability</label>
              <select
                id="capability-filter"
                value={capability}
                onChange={(event) => setCapability(event.target.value)}
              >
                <option value="">All capabilities</option>
                <option value="reasoning">Reasoning</option>
                <option value="vision">Vision</option>
                <option value="tool_use">Tool use</option>
                <option value="open_weights">Open weights</option>
              </select>
            </div>

            <div className="filter-control">
              <label htmlFor="price-filter">Maximum price / 1M</label>
              <select
                id="price-filter"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
              >
                <option value="">Any price</option>
                <option value="0.5">$0.50</option>
                <option value="1">$1.00</option>
                <option value="2">$2.00</option>
                <option value="5">$5.00</option>
                <option value="10">$10.00</option>
              </select>
            </div>

            <div className="filter-control">
              <label htmlFor="context-filter">Minimum context</label>
              <select
                id="context-filter"
                value={minContext}
                onChange={(event) => setMinContext(event.target.value)}
              >
                <option value="">Any context</option>
                <option value="32000">32K tokens</option>
                <option value="64000">64K tokens</option>
                <option value="128000">128K tokens</option>
                <option value="200000">200K tokens</option>
              </select>
            </div>

            <div className="filter-control">
              <label htmlFor="sort-filter">Sort by</label>
              <select
                id="sort-filter"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="">Default order</option>
                <option value="price_asc">Lowest price</option>
                <option value="price_desc">Highest price</option>
                <option value="context_desc">Largest context</option>
                <option value="name_asc">Name (A–Z)</option>
              </select>
            </div>

            <button
              className="clear-filters"
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
            >
              Clear filters
            </button>
          </div>

          <div className="model-grid">
            {loading ? (
              <div className="empty">Loading models...</div>
            ) : error ? (
              <div className="empty">{error}</div>
            ) : models.length > 0 ? (
              models.map((model) => (
                <article className="model-card" key={model.id}>
                  <div className="card-identity">
                    <h3>{model.name}</h3>
                    <div className="provider">{model.provider}</div>
                  </div>

                  <div className="tags">
                    {model.capabilities.map((item) => (
                      <span className="tag" key={item}>
                        {item.replace("_", " ")}
                      </span>
                    ))}
                  </div>

                  <div className="spec-grid">
                    <div className="spec-item">
                      <span className="spec-label">Context window</span>
                      <strong>{formatTokens(model.context_window)}</strong>
                      <span className="spec-unit">tokens</span>
                    </div>

                    <div className="spec-item">
                      <span className="spec-label">Max output</span>
                      <strong>{formatTokens(model.max_output)}</strong>
                      <span className="spec-unit">tokens</span>
                    </div>

                    <div className="spec-item">
                      <span className="spec-label">Speed</span>
                      <strong className="speed-value">{model.speed}</strong>
                      <span className="spec-unit">tier</span>
                    </div>
                  </div>

                  <div className="pricing">
                    <div className="price-item">
                      <span>Input / 1M tokens</span>
                      <strong>${formatPrice(model.input_price)}</strong>
                    </div>

                    <div className="price-item">
                      <span>Output / 1M tokens</span>
                      <strong>${formatPrice(model.output_price)}</strong>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="empty">
                No models match your filters.
                <button
                  className="empty-reset"
                  type="button"
                  onClick={clearFilters}
                >
                  Clear filters and show all models
                </button>
              </div>
            )}
          </div>
        </section>

        {/* COST SIMULATOR */}
        <section className="simulator" id="simulator">
          <div className="simulator-header">
            <span className="section-label">COST ESTIMATION</span>

            <h2>Find the right model for your budget.</h2>

            <p>
              Estimate your monthly AI costs and discover models
              that match your application's requirements.
            </p>
          </div>

          {/* USAGE PRESETS */}
          <div className="preset-section">
            <h3>Choose your application type</h3>

            <p>
              Start with an example usage scenario.
            </p>

            <div className="preset-options">
              <button
                type="button"
                className={selectedPreset === "chatbot" ? "preset active" : "preset"}
                onClick={() => applyPreset("chatbot")}
              >
                Chatbot
              </button>

              <button
                type="button"
                className={selectedPreset === "coding" ? "preset active" : "preset"}
                onClick={() => applyPreset("coding")}
              >
                Coding Assistant
              </button>

              <button
                type="button"
                className={selectedPreset === "summarizer" ? "preset active" : "preset"}
                onClick={() => applyPreset("summarizer")}
              >
                Document Summarizer
              </button>
            </div>
          </div>

          {/* MONTHLY USAGE */}
          <div className="usage-section">
            <h3>Monthly token usage</h3>

            <div className="usage-inputs">
              <div className="usage-field">
                <label htmlFor="inputTokens">Input tokens</label>
                <input
                  id="inputTokens"
                  type="number"
                  min="0"
                  value={inputTokens}
                  onChange={(event) =>
                    setInputTokens(Number(event.target.value))
                  }
                />
              </div>

              <div className="usage-field">
                <label htmlFor="outputTokens">Output tokens</label>
                <input
                  id="outputTokens"
                  type="number"
                  min="0"
                  value={outputTokens}
                  onChange={(event) =>
                    setOutputTokens(Number(event.target.value))
                  }
                />
              </div>
            </div>
          </div>


          {/* REQUIRED CAPABILITIES */}
          <div className="capability-section">
            <h3>Required capabilities</h3>
            <p>Select the features your model must support.</p>

            <div className="capability-options">
              <label className="capability-option">
                <input
                  type="checkbox"
                  checked={requiredCapabilities.includes("reasoning")}
                  onChange={() => toggleCapability("reasoning")}
                />
                Reasoning
              </label>

              <label className="capability-option">
                <input
                  type="checkbox"
                  checked={requiredCapabilities.includes("vision")}
                  onChange={() => toggleCapability("vision")}
                />
                Vision
              </label>

              <label className="capability-option">
                <input
                  type="checkbox"
                  checked={requiredCapabilities.includes("tool_use")}
                  onChange={() => toggleCapability("tool_use")}
                />
                Tool use
              </label>

              <label className="capability-option">
                <input
                  type="checkbox"
                  checked={requiredCapabilities.includes("open_weights")}
                  onChange={() => toggleCapability("open_weights")}
                />
                Open weights
              </label>
            </div>
          </div>

          {/* CALCULATE COSTS BUTTON */}
              <button
                type="button"
                className="calculate-button"
                onClick={calculateCosts}
                disabled={estimating}
              >
                {estimating ? "Calculating..." : "Calculate estimated costs"}
              </button>
          {/* ESTIMATION RESULTS */}
{estimateError && (
  <div className="estimate-error">
    {estimateError}
  </div>
)}

{estimates.length > 0 && (
  <div className="estimate-results">
    <h3>Estimated monthly costs</h3>

    <div className="estimate-grid">
      {estimates.map((estimate) => (
        <div className="estimate-card" key={estimate.id}>
          <div className="estimate-model">
            <h4>{estimate.name}</h4>
            <span>{estimate.provider}</span>
          </div>

          <div className="estimate-price">
            <strong>
              ${formatPrice(estimate.estimatedMonthlyCost)}
            </strong>
            <span>per month</span>
          </div>

          <div className="estimate-details">
            <span>
              Input: ${formatPrice(estimate.input_price)} / 1M tokens
            </span>

            <span>
              Output: ${formatPrice(estimate.output_price)} / 1M tokens
            </span>
          </div>
        </div>
      ))}
    </div>
  </div>
)}



{hasCalculated && !estimating && !estimateError && estimates.length === 0 && (
  <div className="empty-estimates">
    <h3>No matching models found</h3>
    <p>
      Try removing some required capabilities or adjusting your usage.
    </p>
  </div>
)}

        </section>
        {/* MODEL DUEL */}
<section className="duel-section" id="duel">
  <div className="section-heading">
    <span className="eyebrow">MODEL COMPARISON</span>
    <h2>Model Duel</h2>
    <p>Select two or three models to compare their specifications.</p>
  </div>

  <div className="duel-options">
    {models.map((model) => (
      <label className="duel-option" key={model.id}>
        <input
          type="checkbox"
          checked={selectedModels.includes(model.id)}
          onChange={() => toggleModel(model.id)}
        />
        <span>{model.name}</span>
        <small>{model.provider}</small>
      </label>
    ))}
  </div>

  <p className="duel-count">
    {selectedModels.length} of 3 models selected
  </p>


  {selectedModels.length >= 2 && (
  <div className="duel-comparison">
    {models
      .filter((model) => selectedModels.includes(model.id))
      .map((model) => (
        <div className="duel-card" key={model.id}>
          <h3>{model.name}</h3>
          <p>{model.provider}</p>

          <div>
            <span>Input price</span>
            <strong>${formatPrice(model.input_price)} / 1M tokens</strong>
          </div>

          <div>
            <span>Output price</span>
            <strong>${formatPrice(model.output_price)} / 1M tokens</strong>
          </div>

          <div>
            <span>Context window</span>
            <strong>{formatTokens(model.context_window)}</strong>
          </div>

          <div>
            <span>Maximum output</span>
            <strong>{formatTokens(model.max_output)}</strong>
          </div>

          <div>
            <span>Speed</span>
            <strong>{model.speed}</strong>
          </div>

          <div>
            <span>Capabilities</span>
            <strong>{model.capabilities.join(", ")}</strong>
          </div>
        </div>
      ))}
  </div>
)}
</section>


{/* SUBMISSION MODAL */}
{submissionOpen && (
  <div
    className="submission-overlay"
    onClick={() => setSubmissionOpen(false)}
  >
    <div
      className="submission-modal"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="submission-header">
        <div>
          <span className="eyebrow">COMMUNITY CONTRIBUTION</span>
          <h2>Suggest a Model</h2>
          <p>Help us keep ModelScope's model information up to date.</p>
        </div>

        <button onClick={() => setSubmissionOpen(false)}>
          ×
        </button>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitSuggestion();
        }}
      >
        <label>
          Submission type
          <select
            value={submissionType}
            onChange={(event) => setSubmissionType(event.target.value)}
          >
            <option value="new_model">Suggest a new model</option>
            <option value="price_update">Report a price update</option>
          </select>
        </label>

        <label>
          Model name
          <input
            type="text"
            value={submissionName}
            onChange={(event) => setSubmissionName(event.target.value)}
            placeholder="e.g. GPT-5.2"
            required
          />
        </label>

        <label>
          Provider
          <input
            type="text"
            value={submissionProvider}
            onChange={(event) => setSubmissionProvider(event.target.value)}
            placeholder="e.g. OpenAI"
            required
          />
        </label>

        <div className="submission-price-fields">
          <label>
            Input price ($ / 1M tokens)
            <input
              type="number"
              min="0"
              step="any"
              value={submissionInputPrice}
              onChange={(event) => setSubmissionInputPrice(event.target.value)}
              placeholder="e.g. 2"
            />
          </label>

          <label>
            Output price ($ / 1M tokens)
            <input
              type="number"
              min="0"
              step="any"
              value={submissionOutputPrice}
              onChange={(event) => setSubmissionOutputPrice(event.target.value)}
              placeholder="e.g. 8"
            />
          </label>
        </div>

        <label>
          Additional notes
          <textarea
            value={submissionNotes}
            onChange={(event) => setSubmissionNotes(event.target.value)}
            placeholder="Share a source or additional details..."
            rows={3}
          />
        </label>

        {submissionMessage && (
          <p className="submission-success">{submissionMessage}</p>
        )}

        {submissionError && (
          <p className="submission-error">{submissionError}</p>
        )}

        <button type="submit" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit suggestion"}
        </button>
      </form>
    </div>
  </div>
)}


{/* COMMAND PALETTE */}
{commandOpen && (
  <div className="command-overlay" onClick={() => setCommandOpen(false)}>
    <div
      className="command-palette"
      onClick={(event) => event.stopPropagation()}
    >
      <input
        type="text"
        placeholder="Search models or sections..."
        value={commandSearch}
        onChange={(event) => setCommandSearch(event.target.value)}
        autoFocus
      />

      <div className="command-results">
        <button onClick={() => {
          document.getElementById("explorer")?.scrollIntoView({ behavior: "smooth" });
          setCommandOpen(false);
        }}>
          Model Explorer
        </button>

        <button onClick={() => {
          document.getElementById("simulator")?.scrollIntoView({ behavior: "smooth" });
          setCommandOpen(false);
        }}>
          Cost Simulator
        </button>

        <button onClick={() => {
          document.getElementById("duel")?.scrollIntoView({ behavior: "smooth" });
          setCommandOpen(false);
        }}>
          Model Duel
        </button>

        {models
          .filter((model) =>
            `${model.name} ${model.provider}`
              .toLowerCase()
              .includes(commandSearch.toLowerCase())
)
          .map((model) => (
            <button
              key={model.id}
              onClick={() => {
                setCommandOpen(false);
                setCommandSearch("");
              }}
            >
              {model.name} — {model.provider}
            </button>
          ))}
          {commandSearch.trim() !== "" &&
  !models.some((model) =>
    `${model.name} ${model.provider}`
      .toLowerCase()
      .includes(commandSearch.toLowerCase())
  ) && (
    <p>No matching models found.</p>
  )}
      </div>
    </div>
  </div>
)}
      </main>
    </>
  );
}

export default App;
