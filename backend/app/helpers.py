import re
from datetime import datetime, timezone
from typing import Iterable, Optional


def get_today_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def get_now_iso_short() -> str:
    return datetime.now().strftime("%Y-%m-%dT%H:%M")


def generate_id(prefix: str, existing_ids: Iterable[str]) -> str:
    max_num = 1000
    for item_id in existing_ids:
        match = re.search(r"(\d+)$", str(item_id or ""))
        if match:
            n = int(match.group(1))
            if n > max_num:
                max_num = n
    return f"{prefix}-{max_num + 1}"


def calculate_bmi(height_cm, weight_kg) -> Optional[float]:
    try:
        h = float(height_cm) / 100.0
        w = float(weight_kg)
        if h <= 0 or w <= 0:
            return None
        return round(w / (h * h), 1)
    except (TypeError, ValueError):
        return None


def split_csv_list(value, default=None):
    if isinstance(value, list):
        return [str(s).strip() for s in value if str(s).strip()]
    if value is None:
        return default if default is not None else []
    parts = [s.strip() for s in str(value).split(",") if s.strip()]
    return parts


def default_role_permissions() -> dict:
    return {
        "Super Admin": ["all"],
        "Hospital Admin": [
            "dashboard", "patients", "appointments", "consultations", "emr", "vitals",
            "diagnoses", "prescriptions", "doctors", "nursing", "admissions",
            "departments", "staff", "billing", "reports",
            "notifications", "settings",
        ],
        "Doctor": [
            "dashboard", "patients", "appointments", "consultations", "emr", "vitals",
            "diagnoses", "prescriptions", "doctors", "admissions",
            "notifications", "settings",
        ],
        "Nurse": [
            "dashboard", "patients", "appointments", "vitals", "nursing", "admissions",
            "prescriptions", "notifications", "settings",
        ],
        "Receptionist": [
            "dashboard", "patients", "appointments", "doctors", "departments",
            "admissions", "billing", "notifications", "settings",
        ],
        "Billing Staff": [
            "dashboard", "patients", "appointments", "billing", "reports",
            "notifications", "settings",
        ],
        "Other Hospital Staff": [
            "dashboard", "notifications", "settings",
        ],
    }


def default_hospital_settings() -> dict:
    return {
        "hospitalName": "LAX360 Clinical",
        "shortName": "LAX360 Clinical",
        "tagline": "Enterprise Clinical Management",
        "logoUrl": "",
        "registrationNumber": "",
        "hospitalType": "Multi-Specialty Hospital",
        "email": "",
        "primaryCountryCode": "+91",
        "primaryPhone": "",
        "altCountryCode": "+91",
        "altPhone": "",
        "website": "",
        "description": "",
        "addressLine1": "",
        "addressLine2": "",
        "city": "",
        "state": "",
        "country": "India",
        "pinCode": "",
        "mapLocation": "",
        "facilityCode": "",
        "timezone": "UTC+05:30 (IST)",
        "currency": "INR",
        "dateFormat": "MMM DD, YYYY",
        "gstEnabled": True,
        "gstin": "",
        "gstState": "Tamil Nadu",
        "gstRegistrationType": "Regular",
        "defaultTaxMode": "exclusive",
        "defaultGstRate": 0,
        "availableGstRates": [0, 5, 12, 18, 28],
        "defaultServiceTaxClass": "Exempt",
        "enableNotifications": True,
        "enableAppointmentReminders": True,
        "enableAuditBanner": False,
    }
