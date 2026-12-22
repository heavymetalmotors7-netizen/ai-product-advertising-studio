# Open-Source & Commercial License Review

> **Important:** A source-code repository's open-source license does **not** automatically cover downloaded model weights, training datasets, voices, music, or fonts. Always verify the exact model card and terms for every artifact deployed in commercial advertising work.

This document tracks candidate dependencies and AI stacks evaluated for **AI Product Advertising Studio**.

## Application Stack (Currently Installed)

| Component | License | Commercial Use | Attribution / Notes | Risk Level |
| :--- | :--- | :--- | :--- | :--- |
| **Next.js** | MIT | Allowed | Retain MIT notice in distributions. | Low |
| **React** | MIT | Allowed | Retain MIT notice. | Low |
| **Tailwind CSS** | MIT | Allowed | Retain MIT notice. | Low |
| **TypeScript** | Apache-2.0 | Allowed | Retain notice. | Low |
| **Lucide Icons** | ISC | Allowed | Retain license notice. | Low |
| **FastAPI** | MIT | Allowed | Retain MIT notice. | Low |
| **SQLAlchemy** | MIT | Allowed | Retain MIT notice. | Low |
| **Alembic** | MIT | Allowed | Retain MIT notice. | Low |
| **psycopg** | LGPL-3.0 | Allowed (dynamic linking) | Do not statically bundle modified psycopg source without compliance review. | Low |
| **bcrypt / PyJWT** | Apache-2.0 / MIT | Allowed | Retain notices. | Low |
| **FFmpeg** (external CLI) | LGPL-2.1+ or GPL-2+/3+ (depends on build flags) | Allowed as external subprocess; verify build flags before redistributing binaries | Do not redistribute GPL-compiled FFmpeg binaries inside proprietary bundles without complying with GPL. | Medium (redistribution only) |

## Candidate AI Creative Engine Stacks (Phase 3 Evaluation — Not Yet Installed)

| Project | Code License | Model Weights / Asset License | Commercial Restrictions | Known Risks |
| :--- | :--- | :--- | :--- | :--- |
| **ComfyUI** | GPL-3.0 | N/A (workflow runtime) | Commercial API/service use allowed; distributing modified ComfyUI requires GPL-3.0 source sharing. Custom nodes carry separate licenses! | Audit every custom node license individually. |
| **FLUX.1 [schnell]** | Apache-2.0 (repo) | Apache-2.0 | Allowed commercially. | Verify exact checkpoint source before production use. |
| **FLUX.1 [dev]** | Apache-2.0 (repo) | **Non-commercial license** | **Requires separate commercial license from Black Forest Labs** for commercial ad production! | High risk if mistakenly used in paid client campaigns. |
| **Wan Video (e.g., Wan 2.1)** | Apache-2.0 | Apache-2.0 (verify per release tag) | Check specific model card for each size/variant; Apache-2.0 permits commercial use. | High GPU VRAM requirements; verify third-party LoRAs separately. |
| **HunyuanVideo** | Tencent Hunyuan Community License | Community License (territorial & MAU clauses) | Read Tencent Community License clauses carefully (EU/UK/territory or commercial scale caps may apply). | Medium/High — obtain legal review before commercial SaaS deployment. |
| **Piper TTS** | MIT (engine) | Per-voice dataset license | Engine is MIT, **each voice model** has its own license (some non-commercial!). | Always verify the `.onnx` voice card before client commercials. |
| **Kokoro TTS** | Apache-2.0 | Apache-2.0 (verify exact release weights) | Commercial use permitted under Apache-2.0. | Verify Hindi/multilingual voice quality and third-party fine-tunes. |

## Fonts, Music & Stock Media Policy
- **Fonts:** Use OFL-1.1 / Apache-2.0 / MIT fonts only (verify embedding rights).
- **Music & SFX:** Only use royalty-free tracks with explicit commercial advertising licenses, or client-supplied licensed audio. Record license metadata in `brand_assets`.
- **Client Assets:** Never reuse a client's product photos, logos, or brand elements outside the authorized campaign scope, and **never** transfer brand assets into Growth Reels.
