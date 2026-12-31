from sqlalchemy import Column, String, Integer, Float, Boolean, Text, JSON, DateTime
from datetime import datetime, timezone
from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Staff(Base):
    __tablename__ = "staff"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False, default="")
    email = Column(String, unique=True, index=True, nullable=True)
    password_hash = Column(String, nullable=True)
    role = Column(String, nullable=False, default="Other Hospital Staff")
    department = Column(String, nullable=False, default="")
    designation = Column(String, nullable=False, default="")
    country_code = Column(String, nullable=False, default="+91")
    phone = Column(String, nullable=False, default="")
    status = Column(String, nullable=False, default="Active")
    last_active = Column(String, nullable=False, default="Just added")
    permissions = Column(JSON, nullable=True)
    extra = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class RolePermission(Base):
    __tablename__ = "role_permissions"

    role = Column(String, primary_key=True)
    modules = Column(JSON, nullable=False, default=list)


class HospitalSetting(Base):
    __tablename__ = "hospital_settings"

    id = Column(String, primary_key=True, default="default")
    data = Column(JSON, nullable=False, default=dict)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)


class Patient(Base):
    __tablename__ = "patients"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False, default="")
    registered_date = Column(String, nullable=False, default="")
    status = Column(String, nullable=False, default="Active")
    department = Column(String, nullable=False, default="")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(String, primary_key=True, index=True)
    staff_id = Column(String, index=True, nullable=True)
    name = Column(String, nullable=False, default="")
    email = Column(String, index=True, nullable=True)
    department = Column(String, nullable=False, default="")
    status = Column(String, nullable=False, default="Available")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Department(Base):
    __tablename__ = "departments"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False, default="")
    code = Column(String, nullable=False, default="")
    beds = Column(Integer, nullable=False, default=0)
    status = Column(String, nullable=False, default="Active")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Bed(Base):
    __tablename__ = "beds"

    id = Column(String, primary_key=True, index=True)
    department_id = Column(String, index=True, nullable=True)
    department = Column(String, nullable=False, default="")
    ward = Column(String, nullable=False, default="")
    room = Column(String, nullable=False, default="")
    bed = Column(String, nullable=False, default="")
    status = Column(String, nullable=False, default="Available")
    patient_id = Column(String, nullable=False, default="")
    patient_name = Column(String, nullable=False, default="")
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(String, primary_key=True, index=True)
    patient_id = Column(String, index=True, nullable=True)
    doctor_id = Column(String, index=True, nullable=True)
    date = Column(String, nullable=False, default="")
    status = Column(String, nullable=False, default="Scheduled")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Vital(Base):
    __tablename__ = "vitals"

    id = Column(String, primary_key=True, index=True)
    patient_id = Column(String, index=True, nullable=True)
    recorded_at = Column(String, nullable=False, default="")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Diagnosis(Base):
    __tablename__ = "diagnoses"

    id = Column(String, primary_key=True, index=True)
    patient_id = Column(String, index=True, nullable=True)
    date = Column(String, nullable=False, default="")
    status = Column(String, nullable=False, default="Active")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Consultation(Base):
    __tablename__ = "consultations"

    id = Column(String, primary_key=True, index=True)
    patient_id = Column(String, index=True, nullable=True)
    doctor_id = Column(String, index=True, nullable=True)
    date = Column(String, nullable=False, default="")
    status = Column(String, nullable=False, default="Completed")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(String, primary_key=True, index=True)
    patient_id = Column(String, index=True, nullable=True)
    doctor_id = Column(String, index=True, nullable=True)
    date = Column(String, nullable=False, default="")
    status = Column(String, nullable=False, default="Active")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class NursingTask(Base):
    __tablename__ = "nursing_tasks"

    id = Column(String, primary_key=True, index=True)
    completed = Column(Boolean, nullable=False, default=False)
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class NursingNote(Base):
    __tablename__ = "nursing_notes"

    id = Column(String, primary_key=True, index=True)
    timestamp = Column(String, nullable=False, default="")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class NursingMarRecord(Base):
    __tablename__ = "nursing_mar_records"

    id = Column(String, primary_key=True, index=True)
    status = Column(String, nullable=False, default="Pending")
    administered_by = Column(String, nullable=False, default="")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class NursingAssignment(Base):
    __tablename__ = "nursing_assignments"

    id = Column(String, primary_key=True, index=True)
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Admission(Base):
    __tablename__ = "admissions"

    id = Column(String, primary_key=True, index=True)
    patient_id = Column(String, index=True, nullable=True)
    bed_id = Column(String, index=True, nullable=True)
    status = Column(String, nullable=False, default="Admitted")
    admitted_date = Column(String, nullable=False, default="")
    discharge_date = Column(String, nullable=False, default="")
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(String, primary_key=True, index=True)
    patient_id = Column(String, index=True, nullable=True)
    date = Column(String, nullable=False, default="")
    status = Column(String, nullable=False, default="Unpaid")
    grand_total = Column(Float, nullable=False, default=0.0)
    paid_amount = Column(Float, nullable=False, default=0.0)
    data = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utc_now)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, index=True)
    type = Column(String, nullable=False, default="info")
    title = Column(String, nullable=False, default="")
    message = Column(Text, nullable=False, default="")
    time = Column(String, nullable=False, default="Just now")
    read = Column(Boolean, nullable=False, default=False)
    severity = Column(String, nullable=False, default="info")
    created_at = Column(DateTime(timezone=True), default=utc_now)
