"""SQLAlchemy ORM models for the Verified Community Hospital Insights Hub."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from medikiosk.adapters.database.models import Base


class CommunityHospitalModel(Base):
    """ORM model for public regional corridor hospitals and baseline metadata."""

    __tablename__ = "community_hospitals"

    hospital_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    city: Mapped[str] = mapped_column(String(80), nullable=False)
    district: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    state: Mapped[str] = mapped_column(String(80), default="West Bengal", nullable=False)
    corridor_category: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    hospital_category: Mapped[str] = mapped_column(String(32), nullable=False)
    abdm_hfr_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    abdm_hip_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    pmjay_empaneled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    swasthya_sathi_empaneled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    cashless_desks_json: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    specialties_json: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    average_opd_wait_mins: Mapped[int] = mapped_column(Integer, default=45, nullable=False)
    emergency_24x7: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    icu_beds_estimate: Mapped[int | None] = mapped_column(Integer, nullable=True)
    baseline_transparency_score: Mapped[float] = mapped_column(Float, default=4.0, nullable=False)
    baseline_trust_score: Mapped[float] = mapped_column(Float, default=4.0, nullable=False)
    baseline_median_oop_inr: Mapped[int | None] = mapped_column(Integer, nullable=True)
    baseline_cashless_honored_rate: Mapped[float] = mapped_column(
        Float, default=0.85, nullable=False
    )
    highlights_json: Mapped[list[str]] = mapped_column(JSON, nullable=False)

    reviews: Mapped[list[CommunityReviewModel]] = relationship(
        "CommunityReviewModel",
        back_populates="hospital",
        cascade="all, delete-orphan",
    )


class CommunityReviewModel(Base):
    """ORM model for anti-PII-vetted patient & peer-reviewed contributor insights."""

    __tablename__ = "community_reviews"

    review_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    hospital_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("community_hospitals.hospital_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    verification_tier: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    session_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    reviewer_alias: Mapped[str] = mapped_column(String(64), nullable=False)
    visit_month: Mapped[str] = mapped_column(String(10), nullable=False)
    department: Mapped[str] = mapped_column(String(80), nullable=False)
    overall_rating: Mapped[int] = mapped_column(Integer, nullable=False)
    wait_time_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    hygiene_rating: Mapped[int] = mapped_column(Integer, nullable=False)
    billing_transparency_rating: Mapped[int] = mapped_column(Integer, nullable=False)
    staff_respect_rating: Mapped[int] = mapped_column(Integer, nullable=False)
    swasthya_sathi_honored: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    pmjay_honored: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    oop_cost_inr: Mapped[int | None] = mapped_column(Integer, nullable=True)
    pros: Mapped[str] = mapped_column(Text, nullable=False)
    cautions: Mapped[str] = mapped_column(Text, default="", nullable=False)
    content_hash: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    author_fingerprint: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    helpful_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    hospital: Mapped[CommunityHospitalModel] = relationship(
        "CommunityHospitalModel",
        back_populates="reviews",
    )
