
# ModelScope — AI Model Explorer & Cost Simulator

ModelScope is a full-stack web application for discovering, comparing, and evaluating AI models. It allows users to explore model capabilities, compare pricing, and estimate monthly API costs based on expected token usage.

The application combines an interactive model explorer with a cost simulator and model comparison interface to help users make more informed decisions when selecting AI models.

## Features

### 1. AI Model Explorer

- Browse 20 AI models from multiple providers.
- Search models by name or provider.
- Filter models by capabilities, input/output pricing, and context window.
- Sort results by price, context window, and model name.
- View model specifications, including pricing, speed, and supported capabilities.

### 2. Cost Simulator

Estimate monthly API costs using expected input and output token consumption.

- Choose from three predefined usage scenarios:
  - Chatbot
  - Coding Assistant
  - Document Summarizer
- Enter custom monthly input and output token usage.
- Select required model capabilities.
- Receive matching models ranked from lowest to highest estimated cost.

#### Cost Calculation

The simulator calculates estimated monthly costs using the following formula:

Monthly Cost =
(Input Tokens / 1,000,000 × Input Price)
+
(Output Tokens / 1,000,000 × Output Price)

Prices are expressed per one million tokens.

### 3. Model Duel

- Select up to three AI models for comparison.
- Compare pricing, context windows, maximum output, speed, and capabilities.
- View important differences in one place.

### 4. Command Palette

- Open the command palette using Ctrl+K or Cmd+K.
- Quickly navigate between application sections.
- Find navigation actions without manually scrolling through the page.

### 5. Community Submissions

- Suggest new AI models.
- Submit model price updates.
- Validate submitted information on the backend.
- Persist accepted submissions in SQLite.

## Technology Stack

### Frontend
- React 19
- TypeScript
- Vite 7
- CSS

### Backend
- Node.js
- Express 5
- REST API

### Database
- SQLite
- Node.js built-in `node:sqlite` module

### Testing
- Node.js built-in test runner
- Supertest

## Application Architecture

ModelScope follows a client-server architecture.

1. The React frontend provides the user interface for model discovery, comparison, and cost simulation.
2. The frontend communicates with the Express backend through HTTP API requests.
3. The Express backend handles request validation, model filtering, cost calculations, and community submissions.
4. SQLite stores model information and community submissions.

### Request Flow

User Interaction → React Frontend → Express API → SQLite Database → API Response → React UI

The frontend and backend run separately during development:

- Frontend: http://localhost:5173
- Backend: http://localhost:3000

## Database Design

The application uses two SQLite tables:

### models

Stores the AI model dataset.

| Column | Description |
|---|---|
| id | Unique model identifier |
| name | Model name |
| provider | Model provider |
| input_price | Price per million input tokens |
| output_price | Price per million output tokens |
| context_window | Maximum context window |
| max_output | Maximum output tokens |
| speed | Model speed classification |
| capabilities | Supported model capabilities |

### submissions

Stores community-submitted model suggestions and price updates.

| Column | Description |
|---|---|
| id | Automatically generated submission ID |
| type | Submission type |
| model_name | Suggested model name |
| provider | Model provider |
| input_price | Optional input token price |
| output_price | Optional output token price |
| notes | Optional additional information |
| created_at | Submission timestamp |

## API Documentation

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/models | Retrieve models with optional search, filtering, and sorting |
| GET | /api/models/:id | Retrieve a specific model by ID |
| POST | /api/estimate | Calculate estimated monthly costs for matching models |
| POST | /api/submissions | Submit a new model or price update |

### Cost Estimation Request

Example request:


{
  "inputTokens": 2000000,
  "outputTokens": 1000000,
  "requiredCapabilities": ["reasoning", "tool_use"]
}


The API filters models based on the requested capabilities, calculates their estimated monthly costs, and returns the results ranked by cost.

## Getting Started

### Prerequisites

- Node.js 22 or later
- npm

### 1. Clone the repository


git clone YOUR_REPOSITORY_URL
cd modelscope


### 2. Install dependencies


npm install


### 3. Seed the database


npm run seed


This command inserts or updates the 20 AI models in the SQLite database.

### 4. Start the backend

Open a terminal in the project directory and run:


npm run server


The Express API starts at:

http://localhost:3000

### 5. Start the frontend

Open a second terminal in the project directory and run:


npm run dev


Open the local URL displayed by Vite, usually:

http://localhost:5173

## Automated Testing

Run the test suite using:


npm test


The automated tests cover:

- Retrieving the complete model dataset.
- Filtering models by capability.
- Searching models by provider.
- Calculating monthly costs correctly.
- Filtering cost estimates by multiple required capabilities.
- Rejecting invalid token usage.
- Rejecting invalid submission types.
- Rejecting negative prices.
- Saving valid community submissions to SQLite.

The test suite uses Node.js's built-in test runner and Supertest to test the API endpoints.

## Production Build

Run:


npm run build


This checks the TypeScript project and generates the production frontend build in the `dist/` directory.

## UI/UX Design Rationale

ModelScope uses a clean, responsive interface with a cream, plum, and white color palette.

The design decisions focus on making technical model information easier to explore and understand:

- **Structured model discovery:** Search, filters, and sorting help users narrow down a dataset without manually reviewing every model.
- **Scenario-based simulation:** Presets for common application types provide useful starting points for estimating token usage.
- **Capability-based filtering:** Users can exclude models that do not support the features their application requires.
- **Ranked cost results:** Displaying estimates from cheapest to most expensive makes pricing comparisons easier.
- **Side-by-side comparison:** Model Duel brings important specifications together to simplify evaluation.
- **Responsive layout:** The interface adapts to smaller screens so users can explore models and use the simulator on mobile devices.

## Future Improvements

Potential improvements include:

- Adding more AI model providers and regularly updated pricing data.
- Introducing more advanced comparison metrics.
- Adding additional automated frontend tests.
- Improving model dataset management and administration.


