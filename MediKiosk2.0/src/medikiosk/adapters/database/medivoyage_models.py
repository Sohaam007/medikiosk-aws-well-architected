"""SQLAlchemy ORM models for MediVoyage medical tourism portal.

All models use SQLAlchemy 2.0 mapped_column style with Mapped[] annotations.
UUIDs are stored as String(36) for cross-database compatibility (SQLite / Postgres).
Complex structures are stored as JSON.
"""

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


class PatientAccountModel(Base):
    """ORM model for MediVoyage PatientAccount."""

    __tablename__ = "patient_accounts"

    patient_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    date_of_birth: Mapped[str | None] = mapped_column(String(20), nullable=True)
    gender: Mapped[str | None] = mapped_column(String(20), nullable=True)
    nationality: Mapped[str | None] = mapped_column(String(100), nullable=True)
    country_of_residence: Mapped[str | None] = mapped_column(String(100), nullable=True)
    preferred_language: Mapped[str] = mapped_column(String(10), default="en", nullable=False)
    profile_image_ref: Mapped[str | None] = mapped_column(String(500), nullable=True)
    abha_id: Mapped[str | None] = mapped_column(String(50), nullable=True)
    passport_country: Mapped[str | None] = mapped_column(String(100), nullable=True)
    emergency_contact_json: Mapped[dict[str, object] | None] = mapped_column(JSON, nullable=True)
    consent_preferences_json: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    cases: Mapped[list[MedicalCaseModel]] = relationship(
        "MedicalCaseModel", back_populates="patient", cascade="all, delete-orphan"
    )
    bookings: Mapped[list[BookingModel]] = relationship(
        "BookingModel", back_populates="patient", cascade="all, delete-orphan"
    )
    reviews: Mapped[list[ReviewModel]] = relationship(
        "ReviewModel", back_populates="patient", cascade="all, delete-orphan"
    )


class MedicalCaseModel(Base):
    """ORM model for MediVoyage MedicalCase."""

    __tablename__ = "medical_cases"

    case_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    patient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("patient_accounts.patient_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    treatment_category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    condition_description: Mapped[str] = mapped_column(Text, nullable=False)
    condition_structured: Mapped[dict[str, object] | None] = mapped_column(JSON, nullable=True)
    preferred_destinations: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    preferred_timeline: Mapped[str | None] = mapped_column(String(100), nullable=True)
    budget_range: Mapped[dict[str, object] | None] = mapped_column(JSON, nullable=True)
    urgency_level: Mapped[str] = mapped_column(String(20), default="routine", nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="draft", index=True, nullable=False)
    case_brief: Mapped[dict[str, object] | None] = mapped_column(JSON, nullable=True)
    selected_provider_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    selected_quote_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    booking_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    document_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    patient: Mapped[PatientAccountModel] = relationship(
        "PatientAccountModel", back_populates="cases"
    )
    quotes: Mapped[list[QuoteModel]] = relationship(
        "QuoteModel", back_populates="case", cascade="all, delete-orphan"
    )
    bookings: Mapped[list[BookingModel]] = relationship(
        "BookingModel", back_populates="case", cascade="all, delete-orphan"
    )
    threads: Mapped[list[MessageThreadModel]] = relationship(
        "MessageThreadModel", back_populates="case", cascade="all, delete-orphan"
    )


class ProviderProfileModel(Base):
    """ORM model for MediVoyage ProviderProfile."""

    __tablename__ = "provider_profiles"

    provider_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    provider_type: Mapped[str] = mapped_column(String(30), default="hospital", nullable=False)
    country: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    city: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    geo_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    geo_lng: Mapped[float | None] = mapped_column(Float, nullable=True)
    accreditations: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    specialties: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    departments: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    languages: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    bed_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    established_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    international_patient_desk: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    logo_ref: Mapped[str | None] = mapped_column(String(500), nullable=True)
    images: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    virtual_tour_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    website_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    rating: Mapped[float] = mapped_column(Float, default=4.5, nullable=False)
    review_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    doctor_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    package_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    contact_phone: Mapped[str | None] = mapped_column(String(50), nullable=True)

    quotes: Mapped[list[QuoteModel]] = relationship(
        "QuoteModel", back_populates="provider", cascade="all, delete-orphan"
    )
    bookings: Mapped[list[BookingModel]] = relationship(
        "BookingModel", back_populates="provider", cascade="all, delete-orphan"
    )
    reviews: Mapped[list[ReviewModel]] = relationship(
        "ReviewModel", back_populates="provider", cascade="all, delete-orphan"
    )


class QuoteModel(Base):
    """ORM model for MediVoyage ProviderQuote."""

    __tablename__ = "quotes"

    quote_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    case_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("medical_cases.case_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    provider_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("provider_profiles.provider_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    doctor_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="submitted", index=True, nullable=False)
    line_items: Mapped[list[dict[str, object]]] = mapped_column(JSON, nullable=False)
    total_amount: Mapped[float] = mapped_column(Float, nullable=False)
    currency: Mapped[str] = mapped_column(String(10), default="USD", nullable=False)
    converted_amount: Mapped[float | None] = mapped_column(Float, nullable=True)
    patient_currency: Mapped[str | None] = mapped_column(String(10), nullable=True)
    estimated_stay_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    room_category: Mapped[str | None] = mapped_column(String(100), nullable=True)
    inclusions: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    exclusions: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    terms_conditions: Mapped[str | None] = mapped_column(Text, nullable=True)
    valid_until: Mapped[str] = mapped_column(String(20), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    case: Mapped[MedicalCaseModel] = relationship("MedicalCaseModel", back_populates="quotes")
    provider: Mapped[ProviderProfileModel] = relationship(
        "ProviderProfileModel", back_populates="quotes"
    )
    bookings: Mapped[list[BookingModel]] = relationship(
        "BookingModel", back_populates="quote", cascade="all, delete-orphan"
    )


class BookingModel(Base):
    """ORM model for MediVoyage Booking."""

    __tablename__ = "bookings"

    booking_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    case_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("medical_cases.case_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    patient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("patient_accounts.patient_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    provider_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("provider_profiles.provider_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    quote_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("quotes.quote_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    doctor_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="confirmed", index=True, nullable=False)
    treatment_date_start: Mapped[str | None] = mapped_column(String(20), nullable=True)
    treatment_date_end: Mapped[str | None] = mapped_column(String(20), nullable=True)
    total_amount: Mapped[float] = mapped_column(Float, nullable=False)
    currency: Mapped[str] = mapped_column(String(10), default="USD", nullable=False)
    amount_paid: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    travel_services: Mapped[list[dict[str, object]]] = mapped_column(JSON, nullable=False)
    pre_travel_checklist: Mapped[list[dict[str, object]]] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    case: Mapped[MedicalCaseModel] = relationship("MedicalCaseModel", back_populates="bookings")
    patient: Mapped[PatientAccountModel] = relationship(
        "PatientAccountModel", back_populates="bookings"
    )
    provider: Mapped[ProviderProfileModel] = relationship(
        "ProviderProfileModel", back_populates="bookings"
    )
    quote: Mapped[QuoteModel] = relationship("QuoteModel", back_populates="bookings")


class ReviewModel(Base):
    """ORM model for MediVoyage Review."""

    __tablename__ = "reviews"

    review_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    patient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("patient_accounts.patient_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    case_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    provider_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("provider_profiles.provider_id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    doctor_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    rating_overall: Mapped[int] = mapped_column(Integer, nullable=False)
    rating_treatment: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rating_communication: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rating_facilities: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rating_value: Mapped[int | None] = mapped_column(Integer, nullable=True)
    title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_verified_patient: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    response_from_provider: Mapped[str | None] = mapped_column(Text, nullable=True)

    patient: Mapped[PatientAccountModel] = relationship(
        "PatientAccountModel", back_populates="reviews"
    )
    provider: Mapped[ProviderProfileModel | None] = relationship(
        "ProviderProfileModel", back_populates="reviews"
    )


class MessageThreadModel(Base):
    """ORM model for MediVoyage MessageThread."""

    __tablename__ = "message_threads"

    thread_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    case_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("medical_cases.case_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    participants: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_message_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    case: Mapped[MedicalCaseModel] = relationship("MedicalCaseModel", back_populates="threads")
    messages: Mapped[list[MessageModel]] = relationship(
        "MessageModel", back_populates="thread", cascade="all, delete-orphan"
    )


class MessageModel(Base):
    """ORM model for MediVoyage Message."""

    __tablename__ = "messages"

    message_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    thread_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("message_threads.thread_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    sender_id: Mapped[str] = mapped_column(String(36), nullable=False)
    sender_role: Mapped[str] = mapped_column(String(30), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    attachments: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    thread: Mapped[MessageThreadModel] = relationship(
        "MessageThreadModel", back_populates="messages"
    )


class TreatmentModel(Base):
    """ORM model for MediVoyage Treatment Catalogue."""

    __tablename__ = "treatments"

    treatment_id: Mapped[str] = mapped_column(String(50), primary_key=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    typical_duration_days: Mapped[int] = mapped_column(Integer, nullable=False)
    cost_range_usd_min: Mapped[float] = mapped_column(Float, nullable=False)
    cost_range_usd_max: Mapped[float] = mapped_column(Float, nullable=False)
    popular_destinations: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    recovery_time_weeks: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    success_rate_percentage: Mapped[float] = mapped_column(Float, default=95.0, nullable=False)


class DestinationModel(Base):
    """ORM model for MediVoyage Destination Country."""

    __tablename__ = "destinations"

    country_code: Mapped[str] = mapped_column(String(10), primary_key=True)
    country_name: Mapped[str] = mapped_column(String(100), nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    capital: Mapped[str] = mapped_column(String(100), nullable=False)
    visa_requirements_summary: Mapped[str] = mapped_column(Text, nullable=False)
    currency: Mapped[str] = mapped_column(String(10), nullable=False)
    average_cost_savings_vs_us: Mapped[int] = mapped_column(Integer, nullable=False)
    popular_specialties: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    jci_accredited_count: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
