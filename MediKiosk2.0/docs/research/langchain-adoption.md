# LangChain Adoption Research Note

**Status:** Review-ready reference evaluation as of 2026-11-03; no LangChain
runtime dependency has been added to MediKiosk.

## Why this note exists

The official [`langchain-ai/langchain`](https://github.com/langchain-ai/langchain)
repository is configured as an OpenCode reference in both the user-global
configuration and this project. A small `langchain` skill is also available to
OpenCode agents. This provides source-level access when evaluating LangChain
without silently changing the clinical runtime.

## Current decision

MediKiosk already has provider-neutral LLM ports and adapters. LangChain should
be evaluated as an optional orchestration/adapter implementation for F-009, not
as a replacement for deterministic domain policy or the current safety
boundaries.

No dependency is added in this research packet because doing so would widen the
runtime dependency/provider surface and could create a new PHI-egress path.
That requires a separate bounded task, ADR, contract tests, configuration, and
offline fallback.

## Verified current upstream shape

The configured upstream source and official documentation were reviewed on
2026-11-03:

- The upstream monorepo separates `langchain-core`, the maintained `langchain`
  implementation, and provider packages. Provider packages are the place where
  external model behavior belongs; MediKiosk's domain layer must not import
  them.
- The current Python documentation presents `create_agent` as a configurable
  agent harness and LangGraph as the lower-level option for advanced
  deterministic/agentic workflows. Neither is required for the current
  MediKiosk demo.
- `init_chat_model` provides a provider-neutral model initializer. Chat models
  expose `with_structured_output` for Pydantic, TypedDict, or JSON Schema
  responses, and `bind_tools` for tool-call requests.
- Structured output is useful for an allowlisted explanation envelope, but it
  does not make model-generated content clinically safe. Pydantic validation,
  backend policy checks, deterministic vetoes, and clinician review remain
  required after the model call.

**MediKiosk consequence:** if F-009 is opened, begin with a standalone,
provider-capable adapter that returns a validated language field or explanation
field. Do not begin with an autonomous agent or tool-enabled workflow. Keep the
existing deterministic question, red-flag, veto, routing, and fallback paths as
the authority.

## Questions for the next evaluation

- Which LangChain package and version provides the needed model/structured-output
  interface without importing provider-specific behavior into the domain layer?
- Can the assistant remain allowlisted and schema-validated while deterministic
  red flags and critical vetoes execute first?
- Can provider timeouts, retries, audit metadata, consent, and PHI-egress
  controls be tested with a local fake and an offline mode?
- Does LangChain improve the bounded assistant enough to justify dependency,
  bundle, startup, and maintenance cost compared with the existing adapters?
- Would LangGraph be the more appropriate choice for long-running workflow
  state, and if so, should that be a separate decision?

## Recommended future spike boundary

Create a separate F-009 packet before implementation. The spike should be
limited to a fake provider and synthetic inputs and should measure:

- schema-validation success and refusal behavior;
- timeout, retry, provider-error, and offline fallback behavior;
- PHI-egress and redacted operational telemetry;
- latency, package/startup cost, and maintenance impact versus the existing
  adapters;
- preservation of critical-veto and clinician-review behavior.

The spike must not add a production dependency, call a provider with patient
data, change a domain contract, or publish a clinical-performance claim.

## Non-negotiable boundary

LangChain or an LLM may format approved questions, translations, read-outs, and
validated explanations. It must not calculate clinical risk, create anatomy,
diagnose, prescribe, override a veto, select a provider, book, pay, or dispatch
emergency resources.

## References

- [LangChain source repository](https://github.com/langchain-ai/langchain)
- [LangChain Python overview](https://docs.langchain.com/oss/python/langchain/overview), accessed 2026-11-03
- [LangChain model interfaces](https://docs.langchain.com/oss/python/langchain/models), accessed 2026-11-03
- [LangChain structured output](https://docs.langchain.com/oss/python/langchain/structured-output), accessed 2026-11-03
- [MediKiosk LLM port](../../src/medikiosk/ports/llm.py)
- [`docs/3D_AND_ASSISTANT_ARCHITECTURE.md`](../3D_AND_ASSISTANT_ARCHITECTURE.md)
- [`docs/MODEL_GOVERNANCE.md`](../MODEL_GOVERNANCE.md)
