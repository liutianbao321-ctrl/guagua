# Architecture

## Request flow

1. The React client collects a consultation question and mode-specific context.
2. Optional images are uploaded to the FastAPI attachment endpoint.
3. `POST /api/chat` creates or resumes a local session and returns an SSE stream.
4. The backend selects Liuyao or Meihua, anchors the generated hexagram and emits it to the client.
5. AgentScope loads the relevant skills and calls the configured DashScope model.
6. Tokens, activity updates and follow-up suggestions stream to the browser.
7. Messages and the anchored hexagram are stored in SQLite for local history and follow-up use.

## Main modules

- `apps/web/src/App.tsx`: page routing and primary experience flow.
- `apps/web/src/store/chatStore.ts`: client conversation state and streaming lifecycle.
- `apps/api/app/api/routes.py`: HTTP and SSE endpoints.
- `apps/api/app/services/agent_runtime.py`: AgentScope agent construction.
- `apps/api/app/services/divination.py`: lightweight casting and routing.
- `apps/api/app/services/vision.py`: optional Qwen vision observation.
- `skills/`: domain procedures, personas, follow-up and safety instructions.

## Community-edition limitations

The code assumes a trusted local user. The session list is not scoped by account, and attachment access is not protected by authorization. A public deployment must add identity, ownership checks, quotas, deletion, audit logging and privacy controls.

