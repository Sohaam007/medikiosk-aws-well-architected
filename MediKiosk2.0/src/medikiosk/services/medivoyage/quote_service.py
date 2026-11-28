"""Quote management and comparison orchestration service for MediVoyage.

Provides:
- Itemized quote creation and validation.
- Lifecycle state transitions (submitted, viewed, accepted, rejected, expired).
- Cross-currency normalization with CurrencyExchangePort.
- Comparative analytics across multiple hospital quotes.
"""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID, uuid4

import structlog

from medikiosk.domain.contracts.medivoyage import (
    CaseStatus,
    NormalizedLineItem,
    NormalizedQuote,
    ProviderQuote,
    QuoteComparisonResult,
    QuoteLineItem,
    QuoteStatus,
)
from medikiosk.ports.medivoyage import (
    CurrencyExchangePort,
    MedicalCaseRepository,
    ProviderProfileRepository,
    QuoteComparisonPort,
    QuoteRepository,
)

log = structlog.get_logger(__name__)


class QuoteService:
    """Orchestrates hospital quotes, status transitions, and multi-quote comparison."""

    def __init__(
        self,
        quote_repo: QuoteRepository,
        case_repo: MedicalCaseRepository,
        currency_port: CurrencyExchangePort,
        provider_repo: ProviderProfileRepository | None = None,
        comparison_port: QuoteComparisonPort | None = None,
    ) -> None:
        self._quote_repo = quote_repo
        self._case_repo = case_repo
        self._currency_port = currency_port
        self._provider_repo = provider_repo
        self._comparison_port = comparison_port

    async def create_quote(
        self,
        case_id: UUID,
        provider_id: UUID,
        line_items: list[QuoteLineItem],
        total_amount: float,
        currency: str = "USD",
        valid_until: str = "2026-12-31",
        doctor_id: UUID | None = None,
        estimated_stay_days: int | None = None,
        room_category: str | None = None,
        inclusions: list[str] | None = None,
        exclusions: list[str] | None = None,
        terms_conditions: str | None = None,
        notes: str | None = None,
    ) -> ProviderQuote:
        """Create and submit a hospital package quote for a medical case."""
        case = await self._case_repo.get_by_id(case_id)
        if not case:
            raise ValueError(f"Medical case {case_id} not found")

        now = datetime.now(UTC)
        quote_id = uuid4()

        quote = ProviderQuote(
            quote_id=quote_id,
            case_id=case_id,
            provider_id=provider_id,
            doctor_id=doctor_id,
            status=QuoteStatus.SUBMITTED,
            line_items=line_items,
            total_amount=total_amount,
            currency=currency.upper().strip(),
            converted_amount=None,
            patient_currency=None,
            estimated_stay_days=estimated_stay_days,
            room_category=room_category,
            inclusions=inclusions or [],
            exclusions=exclusions or [],
            terms_conditions=terms_conditions,
            valid_until=valid_until,
            created_at=now,
            updated_at=now,
            notes=notes,
        )

        saved = await self._quote_repo.save(quote)

        # Advance case status if currently in QUOTING stage
        if case.status == CaseStatus.QUOTING:
            updated_case = case.transition_to(CaseStatus.QUOTES_RECEIVED, updated_at=now)
            await self._case_repo.save(updated_case)

        log.info(
            "quote_created",
            quote_id=str(quote_id),
            case_id=str(case_id),
            provider_id=str(provider_id),
            total=total_amount,
            currency=currency,
        )
        return saved

    async def get_quote(self, quote_id: UUID) -> ProviderQuote | None:
        """Fetch quote by ID."""
        return await self._quote_repo.get_by_id(quote_id)

    async def list_quotes_for_case(self, case_id: UUID) -> list[ProviderQuote]:
        """List all quotes submitted for a given medical case."""
        return await self._quote_repo.list_by_case(case_id)

    async def list_quotes_for_provider(self, provider_id: UUID) -> list[ProviderQuote]:
        """List all quotes issued by a hospital provider."""
        return await self._quote_repo.list_by_provider(provider_id)

    async def accept_quote(self, quote_id: UUID, patient_id: UUID | None = None) -> ProviderQuote:
        """Accept a quote and link it to the parent case."""
        quote = await self._quote_repo.get_by_id(quote_id)
        if not quote:
            raise ValueError(f"Quote {quote_id} not found")

        case = await self._case_repo.get_by_id(quote.case_id)
        if not case:
            raise ValueError(f"Case {quote.case_id} not found")

        if patient_id is not None and case.patient_id != patient_id:
            log.warning(
                "quote_accept_unauthorized",
                quote_id=str(quote_id),
                caller_id=str(patient_id),
            )
            raise ValueError("Unauthorized: Cannot accept quote for another patient's case.")

        now = datetime.now(UTC)
        accepted_quote = quote.transition_to(QuoteStatus.ACCEPTED, updated_at=now)
        saved_quote = await self._quote_repo.save(accepted_quote)

        # Update case: record selected quote and provider, and transition to PROVIDER_SELECTED
        updated_case = case.model_copy(
            update={
                "selected_quote_id": quote_id,
                "selected_provider_id": quote.provider_id,
                "updated_at": now,
            }
        )
        if case.status == CaseStatus.QUOTES_RECEIVED:
            updated_case = updated_case.transition_to(CaseStatus.PROVIDER_SELECTED, updated_at=now)
        await self._case_repo.save(updated_case)

        log.info(
            "quote_accepted",
            quote_id=str(quote_id),
            case_id=str(quote.case_id),
            provider_id=str(quote.provider_id),
        )
        return saved_quote

    async def reject_quote(
        self, quote_id: UUID, reason: str = "", patient_id: UUID | None = None
    ) -> ProviderQuote:
        """Reject a quote."""
        quote = await self._quote_repo.get_by_id(quote_id)
        if not quote:
            raise ValueError(f"Quote {quote_id} not found")

        case = await self._case_repo.get_by_id(quote.case_id)
        if patient_id is not None and case and case.patient_id != patient_id:
            log.warning(
                "quote_reject_unauthorized",
                quote_id=str(quote_id),
                caller_id=str(patient_id),
            )
            raise ValueError("Unauthorized: Cannot reject quote for another patient's case.")

        now = datetime.now(UTC)
        rejected = quote.transition_to(QuoteStatus.REJECTED, updated_at=now)
        if reason:
            rejected = rejected.model_copy(update={"notes": reason})

        saved = await self._quote_repo.save(rejected)
        log.info("quote_rejected", quote_id=str(quote_id), case_id=str(quote.case_id))
        return saved

    async def compare_quotes(
        self, case_id: UUID, target_currency: str = "USD"
    ) -> QuoteComparisonResult:
        """Normalize and generate side-by-side comparison across all received quotes.

        Args:
            case_id: Target medical case ID.
            target_currency: Currency to normalize line items and totals against.

        Returns:
            QuoteComparisonResult with normalized pricing and value differences.
        """
        quotes = await self._quote_repo.list_by_case(case_id)
        if not quotes:
            return QuoteComparisonResult(
                case_id=case_id,
                target_currency=target_currency.upper().strip(),
                quotes=[],
                lowest_quote_id=None,
                highest_quote_id=None,
                summary_text="No quotes received for this case yet.",
                cost_differences={},
            )

        if self._comparison_port:
            return await self._comparison_port.compare_quotes(quotes, target_currency)

        t_curr = target_currency.upper().strip()
        normalized_quotes: list[NormalizedQuote] = []

        # Pre-cache distinct provider profiles to eliminate N+1 queries
        provider_cache: dict[UUID, str] = {}
        if self._provider_repo:
            distinct_provider_ids = {q.provider_id for q in quotes}
            for pid in distinct_provider_ids:
                prof = await self._provider_repo.get_by_id(pid)
                if prof:
                    provider_cache[pid] = prof.name

        for q in quotes:
            conv = await self._currency_port.convert_currency(
                amount=q.total_amount,
                base_currency=q.currency,
                target_currency=t_curr,
            )
            norm_total = conv.converted_amount

            # Normalize individual line items
            norm_items: list[NormalizedLineItem] = []
            for item in q.line_items:
                item_conv = await self._currency_port.convert_currency(
                    amount=item.amount,
                    base_currency=item.currency or q.currency,
                    target_currency=t_curr,
                )
                norm_items.append(
                    NormalizedLineItem(
                        category=item.category,
                        description=item.description,
                        original_amount=item.amount,
                        original_currency=item.currency or q.currency,
                        normalized_amount=item_conv.converted_amount,
                        target_currency=t_curr,
                        is_optional=item.is_optional,
                    )
                )

            # Resolve provider name from pre-cached map
            p_name = provider_cache.get(q.provider_id)

            normalized_quotes.append(
                NormalizedQuote(
                    quote_id=q.quote_id,
                    provider_id=q.provider_id,
                    provider_name=p_name,
                    original_amount=q.total_amount,
                    original_currency=q.currency,
                    normalized_total=norm_total,
                    target_currency=t_curr,
                    estimated_stay_days=q.estimated_stay_days,
                    inclusions=q.inclusions,
                    exclusions=q.exclusions,
                    normalized_line_items=norm_items,
                )
            )

        sorted_quotes = sorted(normalized_quotes, key=lambda n: n.normalized_total)
        lowest = sorted_quotes[0]
        highest = sorted_quotes[-1]

        diffs: dict[str, float] = {}
        for nq in sorted_quotes:
            diffs[str(nq.quote_id)] = round(nq.normalized_total - lowest.normalized_total, 2)

        diff_val = highest.normalized_total - lowest.normalized_total
        summary = (
            f"Compared {len(quotes)} quote(s) in {t_curr}. "
            f"Lowest quote is {lowest.normalized_total:.2f} {t_curr}; "
            f"maximum difference is {diff_val:.2f} {t_curr}."
        )

        return QuoteComparisonResult(
            case_id=case_id,
            target_currency=t_curr,
            quotes=normalized_quotes,
            lowest_quote_id=lowest.quote_id,
            highest_quote_id=highest.quote_id,
            summary_text=summary,
            cost_differences=diffs,
        )
