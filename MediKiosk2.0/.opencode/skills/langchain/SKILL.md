---
name: langchain
description: Use for LangChain source, API, agent, retriever, model-interface, integration, or contribution work; consult the configured upstream LangChain reference and current official documentation.
---

# LangChain workflow

Use this skill when a task involves LangChain or asks whether LangChain is appropriate.

1. Consult the configured `langchain` OpenCode reference and current official LangChain documentation before relying on an API or package layout.
2. Prefer the smallest stable LangChain abstraction that satisfies the task; verify the exact package and version rather than guessing imports.
3. For MediKiosk, keep LangChain behind an explicit adapter/port. Do not add it as a runtime dependency, provider, or PHI-egress path without a bounded task packet, ADR, tests, consent/egress review, and offline behavior.
4. Preserve deterministic safety rules, clinician review, and static/offline fallbacks. LangChain or an LLM must not diagnose, override vetoes, invent anatomy, select providers, book, pay, or dispatch emergencies.
5. For upstream LangChain contributions, read that checkout's `AGENTS.md` and contribution guidance, work on a task branch, run its focused checks, and do not modify the upstream repository without an explicitly authorized fork/branch and change request.
