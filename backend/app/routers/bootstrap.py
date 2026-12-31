from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import (
    Patient, Doctor, Department, Bed, Appointment, Vital, Diagnosis,
    Consultation, Prescription, NursingTask, NursingNote, NursingMarRecord,
    NursingAssignment, Admission, Invoice, Staff, Notification, HospitalSetting,
    RolePermission,
)
from ..helpers import default_hospital_settings, default_role_permissions
from .clinical import (
    serialize_patient, serialize_doctor, serialize_department, serialize_bed,
    serialize_appointment, serialize_vital, serialize_diagnosis, serialize_consultation,
    serialize_prescription, serialize_nursing_task, serialize_nursing_note,
    serialize_mar_record, serialize_nursing_assignment, serialize_admission,
    serialize_invoice, serialize_staff, serialize_notification,
)

router = APIRouter(prefix="/api", tags=["Bootstrap"])


@router.get("/health")
def health():
    return {"status": "ok", "service": "LAX360 Clinical API"}


@router.get("/bootstrap")
def bootstrap(db: Session = Depends(get_db)):
    settings_row = db.query(HospitalSetting).filter(HospitalSetting.id == "default").first()
    settings = settings_row.data if settings_row else default_hospital_settings()

    role_perms_rows = db.query(RolePermission).all()
    role_permissions = {r.role: r.modules for r in role_perms_rows} if role_perms_rows else default_role_permissions()

    return {
        "patients": [serialize_patient(x) for x in db.query(Patient).order_by(Patient.created_at.desc()).all()],
        "doctors": [serialize_doctor(x) for x in db.query(Doctor).order_by(Doctor.created_at.desc()).all()],
        "departments": [serialize_department(x) for x in db.query(Department).order_by(Department.created_at.asc()).all()],
        "beds": [serialize_bed(x) for x in db.query(Bed).order_by(Bed.created_at.asc()).all()],
        "appointments": [serialize_appointment(x) for x in db.query(Appointment).order_by(Appointment.created_at.desc()).all()],
        "vitals": [serialize_vital(x) for x in db.query(Vital).order_by(Vital.created_at.desc()).all()],
        "diagnoses": [serialize_diagnosis(x) for x in db.query(Diagnosis).order_by(Diagnosis.created_at.desc()).all()],
        "consultations": [serialize_consultation(x) for x in db.query(Consultation).order_by(Consultation.created_at.desc()).all()],
        "prescriptions": [serialize_prescription(x) for x in db.query(Prescription).order_by(Prescription.created_at.desc()).all()],
        "nursing": {
            "assignments": [serialize_nursing_assignment(x) for x in db.query(NursingAssignment).order_by(NursingAssignment.created_at.desc()).all()],
            "tasks": [serialize_nursing_task(x) for x in db.query(NursingTask).order_by(NursingTask.created_at.desc()).all()],
            "marRecords": [serialize_mar_record(x) for x in db.query(NursingMarRecord).order_by(NursingMarRecord.created_at.asc()).all()],
            "notes": [serialize_nursing_note(x) for x in db.query(NursingNote).order_by(NursingNote.created_at.desc()).all()],
        },
        "admissions": [serialize_admission(x) for x in db.query(Admission).order_by(Admission.created_at.desc()).all()],
        "invoices": [serialize_invoice(x) for x in db.query(Invoice).order_by(Invoice.created_at.desc()).all()],
        "staff": [serialize_staff(x) for x in db.query(Staff).filter(Staff.id != "SUPER_ADMIN").order_by(Staff.created_at.desc()).all()],
        "notifications": [serialize_notification(x) for x in db.query(Notification).order_by(Notification.created_at.desc()).all()],
        "settings": settings,
        "rolePermissions": role_permissions,
    }


@router.post("/reset")
def reset_all_data(db: Session = Depends(get_db)):
    for model in (
        Patient, Doctor, Department, Bed, Appointment, Vital, Diagnosis,
        Consultation, Prescription, NursingTask, NursingNote, NursingMarRecord,
        NursingAssignment, Admission, Invoice, Notification,
    ):
        db.query(model).delete()
    db.query(Staff).filter(Staff.id != "SUPER_ADMIN").delete()

    settings_row = db.query(HospitalSetting).filter(HospitalSetting.id == "default").first()
    if settings_row:
        settings_row.data = default_hospital_settings()
    else:
        db.add(HospitalSetting(id="default", data=default_hospital_settings()))

    db.query(RolePermission).delete()
    for role, modules in default_role_permissions().items():
        db.add(RolePermission(role=role, modules=modules))

    db.commit()
    return {"ok": True}
