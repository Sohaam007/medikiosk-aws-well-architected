"""Unified search and catalogue discovery orchestration service for MediVoyage.

Provides keyword-based multi-entity search across:
- Clinical treatments and procedure packages.
- Accredited international hospital/clinic provider profiles.
- Medical tourism destination countries.
"""

from __future__ import annotations

import structlog

from medikiosk.domain.contracts.medivoyage import (
    Destination,
    ProviderProfile,
    Treatment,
    TreatmentCategory,
    UnifiedSearchResults,
)
from medikiosk.ports.medivoyage import (
    DestinationRepository,
    ProviderProfileRepository,
    TreatmentCatalogueRepository,
)

log = structlog.get_logger(__name__)


class SearchService:
    """Orchestrates cross-entity discovery across treatments, providers, and destinations."""

    def __init__(
        self,
        treatment_repo: TreatmentCatalogueRepository,
        provider_repo: ProviderProfileRepository,
        destination_repo: DestinationRepository | None = None,
    ) -> None:
        self._treatment_repo = treatment_repo
        self._provider_repo = provider_repo
        self._destination_repo = destination_repo

    async def search_treatments(
        self, query: str, category: TreatmentCategory | None = None
    ) -> list[Treatment]:
        """Search published treatments by name, keyword, and category."""
        all_treatments = await self._treatment_repo.list_treatments(category=category)
        q = query.strip().lower()
        if not q:
            return all_treatments

        results: list[Treatment] = []
        for t in all_treatments:
            matches_title = q in t.title.lower()
            matches_desc = q in t.description.lower()
            matches_cat = q in t.category.value.lower()
            matches_slug = q in t.slug.lower()
            if matches_title or matches_desc or matches_cat or matches_slug:
                results.append(t)
        return results

    async def search_providers(
        self,
        query: str,
        country: str | None = None,
        specialty: str | None = None,
    ) -> list[ProviderProfile]:
        """Search hospital and clinic profiles by keyword, country, and specialty."""
        q = query.strip().lower()
        if q:
            matches = await self._provider_repo.search(query=q, country=country)
        else:
            matches = await self._provider_repo.list_all(country=country, specialty=specialty)

        if specialty:
            s_low = specialty.strip().lower()
            matches = [m for m in matches if any(s_low in s.lower() for s in m.specialties)]

        return matches

    async def search_destinations(self, query: str) -> list[Destination]:
        """Search destination countries by name, code, or description."""
        if self._destination_repo:
            all_destinations = await self._destination_repo.list_all()
        else:
            all_destinations = await self._treatment_repo.list_destinations()

        q = query.strip().lower()
        if not q:
            return all_destinations

        results: list[Destination] = []
        for d in all_destinations:
            matches_name = q in d.country_name.lower()
            matches_code = q == d.country_code.lower()
            matches_desc = q in d.description.lower()
            matches_visa = q in d.visa_requirements_summary.lower()
            matches_specs = any(q in s.lower() for s in d.popular_specialties)
            if matches_name or matches_code or matches_desc or matches_visa or matches_specs:
                results.append(d)
        return results

    async def search_all(
        self,
        query: str,
        category: str | None = None,
        country: str | None = None,
        max_budget: float | None = None,
        limit: int = 10,
    ) -> UnifiedSearchResults:
        """Execute unified search across treatments, providers, and destinations.

        Args:
            query: Keyword search string.
            category: Optional treatment category filter.
            country: Optional ISO destination country filter.
            max_budget: Optional upper bound filter on typical costs.
            limit: Maximum results per category slice.

        Returns:
            UnifiedSearchResults containing aggregated matches.
        """
        cat_enum: TreatmentCategory | None = None
        if category:
            try:
                cat_enum = TreatmentCategory(category.lower())
            except ValueError:
                cat_enum = None

        treatments = await self.search_treatments(query, category=cat_enum)
        if max_budget is not None and max_budget > 0:
            treatments = [t for t in treatments if t.cost_range_usd_min <= max_budget]
        treatments = treatments[:limit]

        providers = await self.search_providers(query, country=country, specialty=category)
        providers = providers[:limit]

        destinations = await self.search_destinations(query)
        if country:
            destinations = [d for d in destinations if d.country_code.upper() == country.upper()]
        destinations = destinations[:limit]

        total = len(treatments) + len(providers) + len(destinations)

        log.info(
            "unified_search_executed",
            query=query,
            treatments=len(treatments),
            providers=len(providers),
            destinations=len(destinations),
        )

        return UnifiedSearchResults(
            query=query,
            treatments=treatments,
            providers=providers,
            destinations=destinations,
            total_results=total,
        )
