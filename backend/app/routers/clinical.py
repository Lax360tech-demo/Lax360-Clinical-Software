import re
import time
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import (
    Patient, Doctor, Department, Bed, Appointment, Vital, Diagnosis,
    Consultation, Prescription, NursingTask, NursingNote, NursingMarRecord,
    NursingAssignment, Admission, Invoice, Staff, Notification, HospitalSetting,
)
from ..helpers import (
    generate_id, get_today_iso, get_now_iso_short, calculate_bmi,
    split_csv_list, default_hospital_settings,
)
from ..gst import calculate_invoice_breakdown, round2
from ..security import hash_password

router = APIRouter(prefix="/api", tags=["Clinical"])


# ---------- Serializers ----------

def serialize_patient(p: Patient) -> dict:
    return {**(p.data or {}), "id": p.id, "name": p.name, "registeredDate": p.registered_date, "status": p.status, "department": p.department}


def serialize_doctor(d: Doctor) -> dict:
    out = {**(d.data or {}), "id": d.id, "name": d.name, "email": d.email or "", "department": d.department, "status": d.status}
    if d.staff_id:
        out["staffId"] = d.staff_id
    return out


def serialize_department(d: Department) -> dict:
    return {**(d.data or {}), "id": d.id, "name": d.name, "code": d.code, "beds": d.beds, "status": d.status}


def serialize_bed(b: Bed) -> dict:
    return {
        "id": b.id,
        "ward": b.ward,
        "departmentId": b.department_id or "",
        "department": b.department,
        "room": b.room,
        "bed": b.bed,
        "status": b.status,
        "patientId": b.patient_id,
        "patientName": b.patient_name,
    }


def serialize_appointment(a: Appointment) -> dict:
    return {**(a.data or {}), "id": a.id, "patientId": a.patient_id or "", "doctorId": a.doctor_id or "", "date": a.date, "status": a.status}


def serialize_vital(v: Vital) -> dict:
    return {**(v.data or {}), "id": v.id, "patientId": v.patient_id or "", "recordedAt": v.recorded_at}


def serialize_diagnosis(d: Diagnosis) -> dict:
    return {**(d.data or {}), "id": d.id, "patientId": d.patient_id or "", "date": d.date, "status": d.status}


def serialize_consultation(c: Consultation) -> dict:
    return {**(c.data or {}), "id": c.id, "patientId": c.patient_id or "", "doctorId": c.doctor_id or "", "date": c.date, "status": c.status}


def serialize_prescription(rx: Prescription) -> dict:
    return {**(rx.data or {}), "id": rx.id, "patientId": rx.patient_id or "", "doctorId": rx.doctor_id or "", "date": rx.date, "status": rx.status}


def serialize_nursing_task(t: NursingTask) -> dict:
    return {**(t.data or {}), "id": t.id, "completed": t.completed}


def serialize_nursing_note(n: NursingNote) -> dict:
    return {**(n.data or {}), "id": n.id, "timestamp": n.timestamp}


def serialize_mar_record(r: NursingMarRecord) -> dict:
    return {**(r.data or {}), "id": r.id, "status": r.status, "administeredBy": r.administered_by}


def serialize_nursing_assignment(a: NursingAssignment) -> dict:
    return {**(a.data or {}), "id": a.id}


def serialize_admission(a: Admission) -> dict:
    return {
        **(a.data or {}),
        "id": a.id,
        "patientId": a.patient_id or "",
        "bedId": a.bed_id or "",
        "status": a.status,
        "admittedDate": a.admitted_date,
        "dischargeDate": a.discharge_date,
    }


def serialize_invoice(inv: Invoice) -> dict:
    return {
        **(inv.data or {}),
        "id": inv.id,
        "patientId": inv.patient_id or "",
        "date": inv.date,
        "status": inv.status,
        "grandTotal": inv.grand_total,
        "paidAmount": inv.paid_amount,
    }


def serialize_staff(s: Staff) -> dict:
    out = {
        **(s.extra or {}),
        "id": s.id,
        "name": s.name,
        "email": s.email or "",
        "role": s.role,
        "department": s.department,
        "designation": s.designation,
        "countryCode": s.country_code,
        "phone": s.phone,
        "status": s.status,
        "lastActive": s.last_active,
    }
    if s.permissions is not None:
        out["permissions"] = s.permissions
    return out


def serialize_notification(n: Notification) -> dict:
    return {
        "id": n.id,
        "type": n.type,
        "title": n.title,
        "message": n.message,
        "time": n.time,
        "read": n.read,
        "severity": n.severity,
    }


# ---------- Helpers ----------

def create_notification(db: Session, notif_type: str, title: str, message: str, severity: str = "info") -> Notification:
    ids = [r[0] for r in db.query(Notification.id).all()]
    n = Notification(
        id=generate_id("NOT", ids),
        type=notif_type,
        title=title,
        message=message,
        time="Just now",
        read=False,
        severity=severity,
    )
    db.add(n)
    db.commit()
    db.refresh(n)
    return n


def matches_department_bed(bed: Bed, dept_id: str, dept_name: str) -> bool:
    if bed.department_id and bed.department_id == dept_id:
        return True
    if bed.department and dept_name and bed.department.lower() == dept_name.lower():
        return True
    ward_name = f"{dept_name or ''} Ward".lower()
    return bool(bed.ward and dept_name and bed.ward.lower() == ward_name)


def build_bed_records(dept: Department, existing_ids: set, count: int, start_index: int = 0) -> List[Bed]:
    code = re.sub(r"[^A-Z0-9]", "", str(dept.code or dept.name or "GEN").upper())[:4] or "GEN"
    ward_name = f"{dept.name} Ward" if dept.name else "General Ward"
    created = []
    for i in range(count):
        seq = start_index + i + 1
        room_num = (seq + 1) // 2
        bed_letter = "A" if seq % 2 == 1 else "B"
        candidate_id = f"{code}-{100 + room_num}{bed_letter}"
        suffix = 1
        while candidate_id in existing_ids:
            candidate_id = f"{code}-{100 + room_num}{bed_letter}-{suffix}"
            suffix += 1
        existing_ids.add(candidate_id)
        created.append(Bed(
            id=candidate_id,
            department_id=dept.id,
            department=dept.name,
            ward=ward_name,
            room=f"{code}-{100 + room_num}",
            bed=bed_letter,
            status="Available",
            patient_id="",
            patient_name="",
        ))
    return created


def safe_non_neg_int(val, default: int = 0) -> int:
    if val in (None, ""):
        return default
    try:
        return max(0, int(float(val)))
    except (TypeError, ValueError):
        return default


# ---------- Patients ----------

@router.get("/patients")
def list_patients(db: Session = Depends(get_db)):
    return [serialize_patient(p) for p in db.query(Patient).order_by(Patient.created_at.desc()).all()]


@router.post("/patients")
def create_patient(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Patient.id).all()]
    pid = generate_id("PAT", ids)
    registered_date = get_today_iso()
    payload = {
        **body,
        "id": pid,
        "registeredDate": registered_date,
        "allergies": split_csv_list(body.get("allergies"), ["None Known"]),
        "conditions": split_csv_list(body.get("conditions"), ["None"]),
        "medications": split_csv_list(body.get("medications"), []),
    }
    p = Patient(
        id=pid,
        name=str(payload.get("name") or ""),
        registered_date=registered_date,
        status=str(payload.get("status") or "Active"),
        department=str(payload.get("department") or ""),
        data=payload,
    )
    db.add(p)
    db.commit()
    db.refresh(p)

    dept_msg = f" registered in {p.department}" if p.department else " registered"
    notif = create_notification(db, "patient", "New Patient Registered", f"{p.name} ({p.id}){dept_msg}.", "success")
    return {"patient": serialize_patient(p), "notification": serialize_notification(notif)}


@router.put("/patients/{patient_id}")
def update_patient(patient_id: str, body: dict, db: Session = Depends(get_db)):
    p = db.query(Patient).filter(Patient.id == patient_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")
    merged = {**(p.data or {}), **body, "id": p.id}
    if "allergies" in body:
        merged["allergies"] = split_csv_list(body.get("allergies"), [])
    if "conditions" in body:
        merged["conditions"] = split_csv_list(body.get("conditions"), [])
    if "medications" in body:
        merged["medications"] = split_csv_list(body.get("medications"), [])
    p.name = str(merged.get("name") or p.name)
    p.status = str(merged.get("status") or p.status)
    p.department = str(merged.get("department") or "")
    p.data = merged
    db.commit()
    db.refresh(p)
    return serialize_patient(p)


@router.delete("/patients/{patient_id}")
def delete_patient(patient_id: str, db: Session = Depends(get_db)):
    p = db.query(Patient).filter(Patient.id == patient_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Patient not found")
    db.delete(p)
    db.commit()
    return {"ok": True}


# ---------- Doctors ----------

@router.get("/doctors")
def list_doctors(db: Session = Depends(get_db)):
    return [serialize_doctor(d) for d in db.query(Doctor).order_by(Doctor.created_at.desc()).all()]


@router.post("/doctors")
def create_doctor(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Doctor.id).all()]
    did = generate_id("DOC", ids)
    payload = {
        **body,
        "id": did,
        "rating": float(body.get("rating") or 4.8),
        "experience": int(float(body.get("experience") or 1)),
        "fee": float(body.get("fee") or 120),
    }
    d = Doctor(
        id=did,
        staff_id=body.get("staffId") or None,
        name=str(payload.get("name") or ""),
        email=str(payload.get("email") or "").strip().lower() or None,
        department=str(payload.get("department") or ""),
        status=str(payload.get("status") or "Available"),
        data=payload,
    )
    db.add(d)
    db.commit()
    db.refresh(d)
    return serialize_doctor(d)


@router.put("/doctors/{doctor_id}")
def update_doctor(doctor_id: str, body: dict, db: Session = Depends(get_db)):
    d = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Doctor not found")
    merged = {**(d.data or {}), **body, "id": d.id}
    d.name = str(merged.get("name") or d.name)
    d.email = str(merged.get("email") or "").strip().lower() or d.email
    d.department = str(merged.get("department") or "")
    d.status = str(merged.get("status") or d.status)
    if "staffId" in body:
        d.staff_id = body.get("staffId") or None
    d.data = merged
    db.commit()
    db.refresh(d)
    return serialize_doctor(d)


@router.delete("/doctors/{doctor_id}")
def delete_doctor(doctor_id: str, db: Session = Depends(get_db)):
    d = db.query(Doctor).filter(Doctor.id == doctor_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Doctor not found")
    db.delete(d)
    db.commit()
    return {"ok": True}


# ---------- Departments ----------

@router.get("/departments")
def list_departments(db: Session = Depends(get_db)):
    return [serialize_department(d) for d in db.query(Department).order_by(Department.created_at.asc()).all()]


@router.post("/departments")
def create_department(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Department.id).all()]
    dep_id = generate_id("DEP", ids)
    name = str(body.get("name") or "").strip()
    code = str(body.get("code") or "").strip().upper()
    rooms = safe_non_neg_int(body.get("rooms"), 0)
    bed_count = safe_non_neg_int(body.get("beds"), 0)
    active_doctors = safe_non_neg_int(body.get("activeDoctors"), 0)

    payload = {
        **body,
        "id": dep_id,
        "name": name,
        "code": code,
        "floor": str(body.get("floor") or "").strip() or "Floor 1, Wing A",
        "head": body.get("head") or "Unassigned",
        "rooms": rooms,
        "beds": bed_count,
        "activeDoctors": active_doctors,
        "status": body.get("status") or "Active",
        "description": str(body.get("description") or "").strip(),
    }
    dep = Department(id=dep_id, name=name, code=code, beds=bed_count, status=payload["status"], data=payload)
    db.add(dep)
    db.flush()

    created_beds = []
    if bed_count > 0:
        existing_bed_ids = {r[0] for r in db.query(Bed.id).all()}
        created_beds = build_bed_records(dep, existing_bed_ids, bed_count, 0)
        db.add_all(created_beds)

    db.commit()
    db.refresh(dep)
    return {
        "department": serialize_department(dep),
        "createdBeds": [serialize_bed(b) for b in created_beds],
    }


@router.put("/departments/{dept_id}")
def update_department(dept_id: str, body: dict, db: Session = Depends(get_db)):
    dep = db.query(Department).filter(Department.id == dept_id).first()
    if not dep:
        raise HTTPException(status_code=404, detail="Department not found")

    old_name = dep.name
    code = str(body.get("code")).strip().upper() if "code" in body else dep.code
    name = str(body.get("name")).strip() if "name" in body else dep.name
    rooms = safe_non_neg_int(body.get("rooms"), (dep.data or {}).get("rooms", 0)) if "rooms" in body else (dep.data or {}).get("rooms", 0)
    desired_beds = safe_non_neg_int(body.get("beds"), dep.beds) if "beds" in body else dep.beds
    active_doctors = safe_non_neg_int(body.get("activeDoctors"), (dep.data or {}).get("activeDoctors", 0)) if "activeDoctors" in body else (dep.data or {}).get("activeDoctors", 0)

    all_beds = db.query(Bed).order_by(Bed.created_at.asc()).all()
    dept_beds = [b for b in all_beds if matches_department_bed(b, dep.id, old_name)]
    occupied_count = sum(1 for b in dept_beds if b.status == "Occupied")
    final_bed_count = max(desired_beds, occupied_count)

    merged = {
        **(dep.data or {}),
        **body,
        "id": dep.id,
        "name": name,
        "code": code,
        "floor": str(body.get("floor") or "").strip() if "floor" in body else (dep.data or {}).get("floor", ""),
        "head": (body.get("head") or "Unassigned") if "head" in body else (dep.data or {}).get("head", "Unassigned"),
        "rooms": rooms,
        "beds": final_bed_count,
        "activeDoctors": active_doctors,
        "description": str(body.get("description") or "").strip() if "description" in body else (dep.data or {}).get("description", ""),
    }
    dep.name = name
    dep.code = code
    dep.beds = final_bed_count
    dep.status = str(merged.get("status") or dep.status)
    dep.data = merged

    for b in dept_beds:
        b.department_id = dep.id
        b.department = dep.name
        b.ward = f"{dep.name} Ward"

    if final_bed_count > len(dept_beds):
        existing_ids = {b.id for b in all_beds}
        extra = build_bed_records(dep, existing_ids, final_bed_count - len(dept_beds), len(dept_beds))
        db.add_all(extra)
    elif final_bed_count < len(dept_beds):
        to_remove = len(dept_beds) - final_bed_count
        for b in reversed(dept_beds):
            if to_remove <= 0:
                break
            if b.status != "Occupied":
                db.delete(b)
                to_remove -= 1

    db.commit()
    db.refresh(dep)
    all_beds_after = [serialize_bed(b) for b in db.query(Bed).order_by(Bed.created_at.asc()).all()]
    return {
        "department": serialize_department(dep),
        "beds": all_beds_after,
        "finalBedCount": final_bed_count,
        "clampedByOccupied": final_bed_count > desired_beds,
    }


@router.delete("/departments/{dept_id}")
def delete_department(dept_id: str, db: Session = Depends(get_db)):
    dep = db.query(Department).filter(Department.id == dept_id).first()
    if not dep:
        raise HTTPException(status_code=404, detail="Department not found")
    all_beds = db.query(Bed).all()
    for b in all_beds:
        if matches_department_bed(b, dep.id, dep.name) and b.status != "Occupied":
            db.delete(b)
    db.delete(dep)
    db.commit()
    all_beds_after = [serialize_bed(b) for b in db.query(Bed).order_by(Bed.created_at.asc()).all()]
    return {"ok": True, "beds": all_beds_after}


# ---------- Beds ----------

@router.get("/beds")
def list_beds(db: Session = Depends(get_db)):
    return [serialize_bed(b) for b in db.query(Bed).order_by(Bed.created_at.asc()).all()]


# ---------- Appointments ----------

@router.get("/appointments")
def list_appointments(db: Session = Depends(get_db)):
    return [serialize_appointment(a) for a in db.query(Appointment).order_by(Appointment.created_at.desc()).all()]


@router.post("/appointments")
def create_appointment(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Appointment.id).all()]
    apt_id = generate_id("APT", ids)
    patient = db.query(Patient).filter(Patient.id == body.get("patientId")).first() if body.get("patientId") else None
    doctor = db.query(Doctor).filter(Doctor.id == body.get("doctorId")).first() if body.get("doctorId") else None

    payload = {
        **body,
        "id": apt_id,
        "patientName": body.get("patientName") or (patient.name if patient else "Unknown Patient"),
        "doctorName": body.get("doctorName") or (doctor.name if doctor else "Assigned Doctor"),
        "department": body.get("department") or (doctor.department if doctor else ""),
        "status": body.get("status") or "Scheduled",
    }
    apt = Appointment(
        id=apt_id,
        patient_id=body.get("patientId") or None,
        doctor_id=body.get("doctorId") or None,
        date=str(payload.get("date") or ""),
        status=str(payload["status"]),
        data=payload,
    )
    db.add(apt)
    db.commit()
    db.refresh(apt)

    notif = create_notification(
        db, "appointment", "Appointment Scheduled",
        f"{payload['patientName']} scheduled with {payload['doctorName']} on {payload.get('date', '')} at {payload.get('time', '')}.",
        "info",
    )
    return {"appointment": serialize_appointment(apt), "notification": serialize_notification(notif)}


@router.put("/appointments/{apt_id}")
def update_appointment(apt_id: str, body: dict, db: Session = Depends(get_db)):
    apt = db.query(Appointment).filter(Appointment.id == apt_id).first()
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    merged = {**(apt.data or {}), **body, "id": apt.id}
    apt.date = str(merged.get("date") or apt.date)
    apt.status = str(merged.get("status") or apt.status)
    apt.data = merged
    db.commit()
    db.refresh(apt)
    return serialize_appointment(apt)


@router.delete("/appointments/{apt_id}")
def delete_appointment(apt_id: str, db: Session = Depends(get_db)):
    apt = db.query(Appointment).filter(Appointment.id == apt_id).first()
    if not apt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    db.delete(apt)
    db.commit()
    return {"ok": True}


# ---------- Vitals ----------

@router.get("/vitals")
def list_vitals(db: Session = Depends(get_db)):
    return [serialize_vital(v) for v in db.query(Vital).order_by(Vital.created_at.desc()).all()]


@router.post("/vitals")
def create_vital(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Vital.id).all()]
    vid = generate_id("VIT", ids)
    patient = db.query(Patient).filter(Patient.id == body.get("patientId")).first() if body.get("patientId") else None
    bmi = calculate_bmi(body.get("heightCm"), body.get("weightKg"))
    recorded_at = body.get("recordedAt") or get_now_iso_short()
    payload = {
        **body,
        "id": vid,
        "patientName": body.get("patientName") or (patient.name if patient else "Unknown Patient"),
        "recordedAt": recorded_at,
        "systolic": float(body.get("systolic") or 0),
        "diastolic": float(body.get("diastolic") or 0),
        "heartRate": float(body.get("heartRate") or 0),
        "respiratoryRate": float(body.get("respiratoryRate") or 0),
        "temperature": float(body.get("temperature") or 0),
        "oxygenSat": float(body.get("oxygenSat") or 0),
        "heightCm": float(body.get("heightCm") or 0),
        "weightKg": float(body.get("weightKg") or 0),
        "bmi": bmi if bmi is not None else 0,
    }
    v = Vital(id=vid, patient_id=body.get("patientId") or None, recorded_at=recorded_at, data=payload)
    db.add(v)
    db.commit()
    db.refresh(v)
    return serialize_vital(v)


@router.put("/vitals/{vital_id}")
def update_vital(vital_id: str, body: dict, db: Session = Depends(get_db)):
    v = db.query(Vital).filter(Vital.id == vital_id).first()
    if not v:
        raise HTTPException(status_code=404, detail="Vital record not found")
    cur = v.data or {}
    height_cm = float(body["heightCm"]) if "heightCm" in body else float(cur.get("heightCm") or 0)
    weight_kg = float(body["weightKg"]) if "weightKg" in body else float(cur.get("weightKg") or 0)
    bmi = calculate_bmi(height_cm, weight_kg)
    recorded_at = get_now_iso_short()
    merged = {
        **cur,
        **body,
        "id": v.id,
        "heightCm": height_cm,
        "weightKg": weight_kg,
        "bmi": bmi if bmi is not None else cur.get("bmi", 0),
        "recordedAt": recorded_at,
    }
    for num_key in ("systolic", "diastolic", "heartRate", "respiratoryRate", "temperature", "oxygenSat"):
        if num_key in body:
            merged[num_key] = float(body[num_key] or 0)
    v.recorded_at = recorded_at
    v.data = merged
    db.commit()
    db.refresh(v)
    return serialize_vital(v)


# ---------- Diagnoses ----------

@router.get("/diagnoses")
def list_diagnoses(db: Session = Depends(get_db)):
    return [serialize_diagnosis(d) for d in db.query(Diagnosis).order_by(Diagnosis.created_at.desc()).all()]


@router.post("/diagnoses")
def create_diagnosis(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Diagnosis.id).all()]
    dx_id = generate_id("DX", ids)
    patient = db.query(Patient).filter(Patient.id == body.get("patientId")).first() if body.get("patientId") else None
    date = body.get("date") or get_today_iso()
    status = body.get("status") or "Active"
    payload = {
        **body,
        "id": dx_id,
        "patientName": body.get("patientName") or (patient.name if patient else "Unknown Patient"),
        "date": date,
        "status": status,
    }
    dx = Diagnosis(id=dx_id, patient_id=body.get("patientId") or None, date=date, status=status, data=payload)
    db.add(dx)
    db.commit()
    db.refresh(dx)
    return serialize_diagnosis(dx)


@router.delete("/diagnoses/{dx_id}")
def delete_diagnosis(dx_id: str, db: Session = Depends(get_db)):
    dx = db.query(Diagnosis).filter(Diagnosis.id == dx_id).first()
    if not dx:
        raise HTTPException(status_code=404, detail="Diagnosis not found")
    db.delete(dx)
    db.commit()
    return {"ok": True}


# ---------- Consultations ----------

@router.get("/consultations")
def list_consultations(db: Session = Depends(get_db)):
    return [serialize_consultation(c) for c in db.query(Consultation).order_by(Consultation.created_at.desc()).all()]


@router.post("/consultations")
def create_consultation(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Consultation.id).all()]
    con_id = generate_id("CON", ids)
    patient = db.query(Patient).filter(Patient.id == body.get("patientId")).first() if body.get("patientId") else None
    doctor = db.query(Doctor).filter(Doctor.id == body.get("doctorId")).first() if body.get("doctorId") else None
    date = body.get("date") or get_today_iso()
    status = body.get("status") or "Completed"
    payload = {
        **body,
        "id": con_id,
        "patientName": body.get("patientName") or (patient.name if patient else "Unknown Patient"),
        "doctorName": body.get("doctorName") or (doctor.name if doctor else "Assigned Doctor"),
        "department": body.get("department") or (doctor.department if doctor else ""),
        "date": date,
        "status": status,
    }
    con = Consultation(
        id=con_id,
        patient_id=body.get("patientId") or None,
        doctor_id=body.get("doctorId") or None,
        date=date,
        status=status,
        data=payload,
    )
    db.add(con)
    db.commit()
    db.refresh(con)
    return serialize_consultation(con)


@router.put("/consultations/{con_id}")
def update_consultation(con_id: str, body: dict, db: Session = Depends(get_db)):
    con = db.query(Consultation).filter(Consultation.id == con_id).first()
    if not con:
        raise HTTPException(status_code=404, detail="Consultation not found")
    merged = {**(con.data or {}), **body, "id": con.id}
    con.status = str(merged.get("status") or con.status)
    con.date = str(merged.get("date") or con.date)
    con.data = merged
    db.commit()
    db.refresh(con)
    return serialize_consultation(con)


# ---------- Prescriptions ----------

@router.get("/prescriptions")
def list_prescriptions(db: Session = Depends(get_db)):
    return [serialize_prescription(r) for r in db.query(Prescription).order_by(Prescription.created_at.desc()).all()]


@router.post("/prescriptions")
def create_prescription(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Prescription.id).all()]
    rx_id = generate_id("RX", ids)
    patient = db.query(Patient).filter(Patient.id == body.get("patientId")).first() if body.get("patientId") else None
    doctor = db.query(Doctor).filter(Doctor.id == body.get("doctorId")).first() if body.get("doctorId") else None
    date = body.get("date") or get_today_iso()
    status = body.get("status") or "Active"
    payload = {
        **body,
        "id": rx_id,
        "patientName": body.get("patientName") or (patient.name if patient else "Unknown Patient"),
        "doctorName": body.get("doctorName") or (doctor.name if doctor else "Assigned Doctor"),
        "department": body.get("department") or (doctor.department if doctor else ""),
        "date": date,
        "status": status,
    }
    rx = Prescription(
        id=rx_id,
        patient_id=body.get("patientId") or None,
        doctor_id=body.get("doctorId") or None,
        date=date,
        status=status,
        data=payload,
    )
    db.add(rx)
    db.commit()
    db.refresh(rx)
    return serialize_prescription(rx)


@router.put("/prescriptions/{rx_id}")
def update_prescription(rx_id: str, body: dict, db: Session = Depends(get_db)):
    rx = db.query(Prescription).filter(Prescription.id == rx_id).first()
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")
    merged = {**(rx.data or {}), **body, "id": rx.id}
    rx.status = str(merged.get("status") or rx.status)
    rx.date = str(merged.get("date") or rx.date)
    rx.data = merged
    db.commit()
    db.refresh(rx)
    return serialize_prescription(rx)


@router.delete("/prescriptions/{rx_id}")
def delete_prescription(rx_id: str, db: Session = Depends(get_db)):
    rx = db.query(Prescription).filter(Prescription.id == rx_id).first()
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")
    db.delete(rx)
    db.commit()
    return {"ok": True}


# ---------- Nursing ----------

@router.post("/nursing/tasks")
def create_nursing_task(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(NursingTask.id).all()]
    tid = generate_id("NT", ids)
    payload = {**body, "id": tid, "completed": False}
    t = NursingTask(id=tid, completed=False, data=payload)
    db.add(t)
    db.commit()
    db.refresh(t)
    return serialize_nursing_task(t)


@router.patch("/nursing/tasks/{task_id}/toggle")
def toggle_nursing_task(task_id: str, db: Session = Depends(get_db)):
    t = db.query(NursingTask).filter(NursingTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found")
    t.completed = not t.completed
    t.data = {**(t.data or {}), "completed": t.completed}
    db.commit()
    db.refresh(t)
    return serialize_nursing_task(t)


@router.post("/nursing/notes")
def create_nursing_note(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(NursingNote.id).all()]
    nid = generate_id("NN", ids)
    ts = get_now_iso_short()
    payload = {**body, "id": nid, "timestamp": ts}
    n = NursingNote(id=nid, timestamp=ts, data=payload)
    db.add(n)
    db.commit()
    db.refresh(n)
    return serialize_nursing_note(n)


@router.post("/nursing/mar/{mar_id}/administer")
def administer_medication(mar_id: str, body: dict, db: Session = Depends(get_db)):
    r = db.query(NursingMarRecord).filter(NursingMarRecord.id == mar_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="MAR record not found")
    nurse_name = str(body.get("nurseName") or "")
    r.status = "Administered"
    r.administered_by = nurse_name
    r.data = {**(r.data or {}), "status": "Administered", "administeredBy": nurse_name}
    db.commit()
    db.refresh(r)
    return serialize_mar_record(r)


# ---------- Admissions & Beds ----------

@router.post("/admissions/admit")
def admit_patient(body: dict, db: Session = Depends(get_db)):
    patient_id = body.get("patientId")
    if patient_id:
        existing = db.query(Admission).filter(Admission.patient_id == patient_id, Admission.status == "Admitted").first()
        if existing:
            return {"admission": None, "reason": "Patient is already admitted"}

    patient = db.query(Patient).filter(Patient.id == patient_id).first() if patient_id else None
    bed = db.query(Bed).filter(Bed.id == body.get("bedId")).first() if body.get("bedId") else None

    ids = [r[0] for r in db.query(Admission.id).all()]
    adm_id = generate_id("ADM", ids)
    today = get_today_iso()
    patient_name = body.get("patientName") or (patient.name if patient else "Unknown Patient")
    ward = (bed.ward if bed else None) or body.get("ward") or "General Medicine Ward"

    payload = {
        **body,
        "id": adm_id,
        "patientName": patient_name,
        "ward": ward,
        "admittedDate": today,
        "dischargeDate": "",
        "status": "Admitted",
    }
    adm = Admission(
        id=adm_id,
        patient_id=patient_id or None,
        bed_id=bed.id if bed else None,
        status="Admitted",
        admitted_date=today,
        discharge_date="",
        data=payload,
    )
    db.add(adm)

    if bed:
        bed.status = "Occupied"
        bed.patient_id = patient_id or ""
        bed.patient_name = patient_name
    if patient:
        patient.status = "Admitted"
        patient.data = {**(patient.data or {}), "status": "Admitted"}

    db.commit()
    db.refresh(adm)
    return {
        "admission": serialize_admission(adm),
        "beds": [serialize_bed(b) for b in db.query(Bed).order_by(Bed.created_at.asc()).all()],
        "patient": serialize_patient(patient) if patient else None,
    }


@router.post("/admissions/{adm_id}/transfer")
def transfer_patient_bed(adm_id: str, body: dict, db: Session = Depends(get_db)):
    adm = db.query(Admission).filter(Admission.id == adm_id).first()
    new_bed_id = body.get("newBedId")
    new_bed = db.query(Bed).filter(Bed.id == new_bed_id).first() if new_bed_id else None
    if not adm or not new_bed:
        raise HTTPException(status_code=404, detail="Admission or target bed not found")

    if adm.bed_id:
        old_bed = db.query(Bed).filter(Bed.id == adm.bed_id).first()
        if old_bed:
            old_bed.status = "Available"
            old_bed.patient_id = ""
            old_bed.patient_name = ""

    new_bed.status = "Occupied"
    new_bed.patient_id = adm.patient_id or ""
    new_bed.patient_name = (adm.data or {}).get("patientName", "")
    adm.bed_id = new_bed.id
    adm.data = {**(adm.data or {}), "bedId": new_bed.id, "ward": new_bed.ward}
    db.commit()
    db.refresh(adm)
    return {
        "admission": serialize_admission(adm),
        "beds": [serialize_bed(b) for b in db.query(Bed).order_by(Bed.created_at.asc()).all()],
    }


@router.post("/admissions/{adm_id}/discharge")
def discharge_patient(adm_id: str, db: Session = Depends(get_db)):
    adm = db.query(Admission).filter(Admission.id == adm_id).first()
    if not adm:
        raise HTTPException(status_code=404, detail="Admission not found")

    today = get_today_iso()
    adm.status = "Discharged"
    adm.discharge_date = today
    adm.data = {**(adm.data or {}), "status": "Discharged", "dischargeDate": today}

    if adm.bed_id:
        bed = db.query(Bed).filter(Bed.id == adm.bed_id).first()
        if bed:
            bed.status = "Available"
            bed.patient_id = ""
            bed.patient_name = ""

    patient = db.query(Patient).filter(Patient.id == adm.patient_id).first() if adm.patient_id else None
    if patient:
        patient.status = "Discharged"
        patient.data = {**(patient.data or {}), "status": "Discharged"}

    db.commit()
    db.refresh(adm)
    return {
        "admission": serialize_admission(adm),
        "beds": [serialize_bed(b) for b in db.query(Bed).order_by(Bed.created_at.asc()).all()],
        "patient": serialize_patient(patient) if patient else None,
    }


# ---------- Invoices / Billing ----------

@router.get("/invoices")
def list_invoices(db: Session = Depends(get_db)):
    return [serialize_invoice(inv) for inv in db.query(Invoice).order_by(Invoice.created_at.desc()).all()]


@router.post("/invoices")
def create_invoice(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Invoice.id).all()]
    inv_id = generate_id("INV", ids)
    patient = db.query(Patient).filter(Patient.id == body.get("patientId")).first() if body.get("patientId") else None
    items = body.get("items") if isinstance(body.get("items"), list) else []

    temp = {
        **body,
        "items": items,
        "discount": float(body.get("discount") or 0),
        "taxRate": float(body.get("taxRate") or 0),
        "supplyType": "inter" if body.get("supplyType") == "inter" else "intra",
        "pricingMode": "inclusive" if body.get("pricingMode") == "inclusive" else "exclusive",
    }
    b = calculate_invoice_breakdown(temp)
    total = b["grandTotal"]
    paid_amount = round2(min(total, max(0.0, float(body.get("paidAmount") or 0))))

    if body.get("status") == "Cancelled":
        status = "Cancelled"
    elif paid_amount >= total and total > 0:
        status = "Paid"
    elif paid_amount > 0:
        status = "Partial"
    else:
        status = "Unpaid"

    payments = body.get("payments") if isinstance(body.get("payments"), list) else (
        [{
            "id": f"PAY-{int(time.time() * 1000)}",
            "amount": paid_amount,
            "method": body.get("paymentMethod") or "Cash",
            "reference": str(body.get("paymentRef") or "").strip(),
            "date": body.get("paymentDate") or get_today_iso(),
            "type": "payment",
            "status": "Success",
        }] if paid_amount > 0 else []
    )

    date = body.get("date") or get_today_iso()
    payload = {
        **body,
        "id": inv_id,
        "patientName": body.get("patientName") or (patient.name if patient else "Unknown Patient"),
        "date": date,
        "subtotal": b["subtotal"],
        "discount": b["discount"],
        "taxableAmount": b["taxableAmount"],
        "cgst": b["cgst"],
        "sgst": b["sgst"],
        "igst": b["igst"],
        "totalGst": b["totalGst"],
        "grandTotal": total,
        "paidAmount": paid_amount,
        "status": status,
        "paymentMethod": (body.get("paymentMethod") or "Cash") if paid_amount > 0 else "",
        "payments": payments,
    }
    inv = Invoice(
        id=inv_id,
        patient_id=body.get("patientId") or None,
        date=date,
        status=status,
        grand_total=total,
        paid_amount=paid_amount,
        data=payload,
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)
    return serialize_invoice(inv)


@router.patch("/invoices/{inv_id}/status")
def update_invoice_status(inv_id: str, body: dict, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == inv_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    cur = dict(inv.data or {})
    status = body.get("status")
    paid_amount = body.get("paidAmount")
    meta = body.get("paymentMeta") or {}

    b = calculate_invoice_breakdown(cur)
    total = b["grandTotal"]
    existing_payments = list(cur.get("payments") or [])
    next_payments = list(existing_payments)
    next_paid = b["netPaid"]

    if meta.get("type") == "refund":
        refund_amt = round2(max(0.0, float(meta.get("amount") or 0)))
        next_payments.append({
            "id": f"REF-{int(time.time() * 1000)}",
            "amount": refund_amt,
            "method": meta.get("method") or cur.get("paymentMethod") or "Cash",
            "reference": str(meta.get("reference") or "").strip(),
            "date": meta.get("date") or get_today_iso(),
            "type": "refund",
            "status": "Refunded",
            "note": meta.get("note") or "",
        })
        next_paid = round2(max(0.0, b["netPaid"] - refund_amt))
    elif meta.get("status") == "Failed":
        fail_amt = round2(max(0.0, float(meta.get("amount") or 0)))
        next_payments.append({
            "id": f"PAY-{int(time.time() * 1000)}",
            "amount": fail_amt,
            "method": meta.get("method") or "UPI",
            "reference": str(meta.get("reference") or "").strip(),
            "date": meta.get("date") or get_today_iso(),
            "type": "payment",
            "status": "Failed",
            "note": meta.get("note") or "Payment failed",
        })
    elif paid_amount is not None and status != "Cancelled":
        target_paid = round2(min(total, max(0.0, float(paid_amount))))
        delta = round2(max(0.0, target_paid - b["netPaid"]))
        if delta > 0 and meta.get("recordPayment") is not False:
            next_payments.append({
                "id": f"PAY-{int(time.time() * 1000)}",
                "amount": delta,
                "method": meta.get("method") or cur.get("paymentMethod") or "Cash",
                "reference": str(meta.get("reference") or "").strip(),
                "date": meta.get("date") or get_today_iso(),
                "type": "payment",
                "status": "Success",
            })
        next_paid = target_paid

    if status == "Cancelled":
        next_status = "Cancelled"
    elif next_paid >= total - 0.01 and total > 0:
        next_status = "Paid"
    elif next_paid > 0:
        next_status = "Partial"
    else:
        next_status = "Unpaid"

    success_payments = [p for p in next_payments if p.get("type") != "refund" and p.get("status") != "Failed"]
    if not success_payments:
        method_summary = ""
    elif len({p.get("method") for p in success_payments}) > 1:
        method_summary = "Mixed"
    else:
        method_summary = success_payments[-1].get("method") or ""

    cur.update({
        "status": next_status,
        "paidAmount": next_paid,
        "paymentMethod": method_summary,
        "payments": next_payments,
    })
    inv.status = next_status
    inv.paid_amount = next_paid
    inv.data = cur
    db.commit()
    db.refresh(inv)
    return serialize_invoice(inv)


@router.post("/invoices/{inv_id}/cancel")
def cancel_invoice(inv_id: str, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == inv_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    inv.status = "Cancelled"
    inv.data = {**(inv.data or {}), "status": "Cancelled"}
    db.commit()
    db.refresh(inv)
    return serialize_invoice(inv)


# ---------- Staff ----------

@router.get("/staff")
def list_staff(db: Session = Depends(get_db)):
    return [serialize_staff(s) for s in db.query(Staff).filter(Staff.id != "SUPER_ADMIN").order_by(Staff.created_at.desc()).all()]


@router.post("/staff")
def create_staff(body: dict, db: Session = Depends(get_db)):
    ids = [r[0] for r in db.query(Staff.id).filter(Staff.id != "SUPER_ADMIN").all()]
    sid = generate_id("STF", ids)
    email = str(body.get("email") or "").strip().lower() or None
    if email:
        existing = db.query(Staff).filter(Staff.email.ilike(email)).first()
        if existing:
            raise HTTPException(status_code=400, detail="A staff account with this email already exists")

    raw_password = str(body.get("password") or "lax360123")
    role = str(body.get("role") or "Other Hospital Staff")
    status = str(body.get("status") or "Active")

    known_keys = {"id", "name", "email", "password", "role", "department", "designation", "countryCode", "phone", "status", "lastActive", "permissions"}
    extra = {k: v for k, v in body.items() if k not in known_keys}

    s = Staff(
        id=sid,
        name=str(body.get("name") or ""),
        email=email,
        password_hash=hash_password(raw_password),
        role=role,
        department=str(body.get("department") or ""),
        designation=str(body.get("designation") or ""),
        country_code=str(body.get("countryCode") or "+91"),
        phone=str(body.get("phone") or ""),
        status=status,
        last_active="Just added",
        permissions=body.get("permissions") if isinstance(body.get("permissions"), list) else None,
        extra=extra,
    )
    db.add(s)
    db.flush()

    linked_doc = None
    if role == "Doctor":
        doc_exists = db.query(Doctor).filter(Doctor.staff_id == sid).first()
        if not doc_exists and email:
            doc_exists = db.query(Doctor).filter(Doctor.email.ilike(email)).first()
        if not doc_exists:
            doc_ids = [r[0] for r in db.query(Doctor.id).all()]
            did = generate_id("DOC", doc_ids)
            doc_payload = {
                "id": did,
                "staffId": sid,
                "name": s.name or "Doctor",
                "specialization": s.designation or s.department or "General",
                "department": s.department or "",
                "qualification": "",
                "experience": 1,
                "email": s.email or "",
                "countryCode": s.country_code or "+91",
                "phone": s.phone or "",
                "availability": "Mon - Fri",
                "schedule": "09:00 AM - 05:00 PM",
                "status": "Available" if status == "Active" else "On Leave",
                "room": "",
                "fee": 500,
                "rating": 4.8,
            }
            linked_doc = Doctor(
                id=did,
                staff_id=sid,
                name=doc_payload["name"],
                email=email,
                department=doc_payload["department"],
                status=doc_payload["status"],
                data=doc_payload,
            )
            db.add(linked_doc)

    db.commit()
    db.refresh(s)
    if linked_doc:
        db.refresh(linked_doc)
    return {
        "staff": serialize_staff(s),
        "linkedDoctor": serialize_doctor(linked_doc) if linked_doc else None,
    }


@router.put("/staff/{staff_id}")
def update_staff(staff_id: str, body: dict, db: Session = Depends(get_db)):
    s = db.query(Staff).filter(Staff.id == staff_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Staff member not found")

    old_email = s.email
    if "name" in body:
        s.name = str(body["name"] or "")
    if "email" in body:
        s.email = str(body["email"] or "").strip().lower() or None
    if "password" in body and body["password"]:
        s.password_hash = hash_password(str(body["password"]))
    if "role" in body:
        s.role = str(body["role"] or s.role)
    if "department" in body:
        s.department = str(body["department"] or "")
    if "designation" in body:
        s.designation = str(body["designation"] or "")
    if "countryCode" in body:
        s.country_code = str(body["countryCode"] or "+91")
    if "phone" in body:
        s.phone = str(body["phone"] or "")
    if "status" in body:
        s.status = str(body["status"] or s.status)
    if "permissions" in body:
        s.permissions = body["permissions"] if isinstance(body["permissions"], list) else None

    updated_doc = None
    if s.role == "Doctor":
        d = db.query(Doctor).filter(Doctor.staff_id == s.id).first()
        if not d and old_email:
            d = db.query(Doctor).filter(Doctor.email.ilike(old_email)).first()
        if d:
            next_status = (
                "On Leave" if body.get("status") == "Inactive"
                else ("Available" if body.get("status") == "Active" and d.status == "On Leave" else d.status)
            )
            d.staff_id = s.id
            d.name = s.name
            d.email = s.email
            d.department = s.department
            d.status = next_status
            d.data = {
                **(d.data or {}),
                "staffId": s.id,
                "name": s.name,
                "email": s.email or "",
                "countryCode": s.country_code,
                "phone": s.phone,
                "department": s.department,
                "specialization": body.get("designation") or (d.data or {}).get("specialization", ""),
                "status": next_status,
            }
            updated_doc = d

    db.commit()
    db.refresh(s)
    if updated_doc:
        db.refresh(updated_doc)
    return {
        "staff": serialize_staff(s),
        "updatedDoctor": serialize_doctor(updated_doc) if updated_doc else None,
    }


@router.delete("/staff/{staff_id}")
def delete_staff(staff_id: str, db: Session = Depends(get_db)):
    s = db.query(Staff).filter(Staff.id == staff_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Staff member not found")
    db.delete(s)
    db.commit()
    return {"ok": True}


# ---------- Notifications ----------

@router.get("/notifications")
def list_notifications(db: Session = Depends(get_db)):
    return [serialize_notification(n) for n in db.query(Notification).order_by(Notification.created_at.desc()).all()]


@router.post("/notifications")
def push_notification(body: dict, db: Session = Depends(get_db)):
    n = create_notification(
        db,
        str(body.get("type") or "info"),
        str(body.get("title") or ""),
        str(body.get("message") or ""),
        str(body.get("severity") or "info"),
    )
    return serialize_notification(n)


@router.patch("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: str, db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notif_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.read = True
    db.commit()
    return serialize_notification(n)


@router.post("/notifications/read-all")
def mark_all_notifications_read(db: Session = Depends(get_db)):
    db.query(Notification).update({Notification.read: True})
    db.commit()
    return {"ok": True}


@router.delete("/notifications/{notif_id}")
def delete_notification(notif_id: str, db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notif_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    db.delete(n)
    db.commit()
    return {"ok": True}


# ---------- Settings ----------

@router.get("/settings")
def get_settings(db: Session = Depends(get_db)):
    row = db.query(HospitalSetting).filter(HospitalSetting.id == "default").first()
    return row.data if row else default_hospital_settings()


@router.put("/settings")
def update_settings(body: dict, db: Session = Depends(get_db)):
    row = db.query(HospitalSetting).filter(HospitalSetting.id == "default").first()
    if not row:
        merged = {**default_hospital_settings(), **body}
        row = HospitalSetting(id="default", data=merged)
        db.add(row)
    else:
        merged = {**(row.data or default_hospital_settings()), **body}
        row.data = merged
    db.commit()
    db.refresh(row)
    return row.data
