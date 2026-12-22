from __future__ import annotations

import re
from typing import Any

# Patterns strictly prohibited inside Growth Reels (organic, brand-free mode).
URL_PATTERNS: list[tuple[str, str]] = [
    (r"https?://\S+", "External or shopping URL detected."),
    (r"\bwww\.\S+", "Website URL detected."),
    (r"\b(?:bit\.ly|amzn\.to|tinyurl\.com|linktr\.ee)/\S*", "Shortened/affiliate link detected."),
    (r"\blink\s+in\s+(?:the\s+)?bio\b", "Promotional 'link in bio' phrasing detected."),
    (r"\b[a-z0-9-]+\.(?:com|in|co\.in|org|net|shop|store)\b", "Domain reference detected."),
]

PRICING_PATTERNS: list[tuple[str, str]] = [
    (r"[₹$€£]\s*\d+", "Currency price reference detected."),
    (r"\b(?:INR|USD|EUR|GBP|AED|Rs\.?)\s*\d+", "Currency amount detected."),
    (r"\b\d+\s*%\s*off\b", "Discount offer detected."),
    (r"\b(?:mrp|discount|coupon|promo\s*code|flash\s*sale|limited\s+time\s+offer|flat\s+off|free\s+shipping)\b", "Promotional pricing/offer language detected."),
]

SALES_CTA_PATTERNS: list[tuple[str, str]] = [
    (r"\b(?:buy\s+now|shop\s+now|order\s+now|add\s+to\s+cart|check\s*out\s+now|grab\s+yours|purchase\s+now)\b", "Sales-oriented CTA detected."),
    (r"\b(?:sponsored\s+by|paid\s+partnership|use\s+(?:my\s+)?code|affiliate|brand\s+deal)\b", "Sponsorship/affiliate messaging detected."),
]


def _scan_text(
    field_name: str,
    text: str,
    patterns: list[tuple[str, str]],
    rule_group: str,
    severity: str,
) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    if not text:
        return findings
    for pattern, explanation in patterns:
        for match in re.finditer(pattern, text, flags=re.IGNORECASE):
            findings.append(
                {
                    "field": field_name,
                    "rule_group": rule_group,
                    "severity": severity,
                    "matched_term": match.group(0)[:120],
                    "explanation": explanation,
                }
            )
    return findings


def validate_growth_reel_content(
    *,
    title: str,
    hook_text: str,
    script_body: str,
    storyboard: list[dict[str, Any]],
    visual_prompts: list[str],
    registered_brand_terms: list[str] | None = None,
) -> tuple[str, str, list[dict[str, Any]]]:
    """
    Scan all text in a Growth Reel concept for prohibited branding, pricing, links, and sales CTAs.

    Returns:
        (compliance_status, human_review_status, findings)
    """
    fields: list[tuple[str, str]] = [
        ("title", title),
        ("hook_text", hook_text),
        ("script_body", script_body),
    ]
    for idx, scene in enumerate(storyboard, start=1):
        combined = " ".join(
            str(scene.get(k, "")) for k in ("title", "description", "visual", "audio", "caption")
        ).strip()
        if combined:
            fields.append((f"storyboard_scene_{idx}", combined))
    for idx, prompt in enumerate(visual_prompts, start=1):
        if prompt.strip():
            fields.append((f"visual_prompt_{idx}", prompt))

    findings: list[dict[str, Any]] = []
    for field_name, content in fields:
        findings.extend(_scan_text(field_name, content, URL_PATTERNS, "shopping_or_url", "block"))
        findings.extend(_scan_text(field_name, content, PRICING_PATTERNS, "pricing_or_promo", "block"))
        findings.extend(_scan_text(field_name, content, SALES_CTA_PATTERNS, "sales_cta", "block"))

        # Cross-mode leak prevention: scan against ALL known brand/product names in Brand Promotion library.
        for term in registered_brand_terms or []:
            cleaned = term.strip()
            if len(cleaned) < 3:
                continue
            pattern = rf"\b{re.escape(cleaned)}\b"
            for match in re.finditer(pattern, content, flags=re.IGNORECASE):
                findings.append(
                    {
                        "field": field_name,
                        "rule_group": "registered_brand_leak",
                        "severity": "block",
                        "matched_term": match.group(0)[:120],
                        "explanation": "Matches a brand or product name registered in the Brand Promotion library.",
                    }
                )

    if findings:
        return "flagged", "pending_review", findings
    return "passed", "not_required", []
