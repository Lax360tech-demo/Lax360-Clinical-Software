from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Staff, RolePermission
from ..security import create_access_token, decode_access_token, verify_password, hash_password
from ..helpers import default_role_permissions

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def serialize_user(s: Staff) -> dict:
    return {
        "id": s.id,
        "name": s.name,
        "email": s.email,
        "role": s.role,
        "department": s.department or ("Administration" if s.role == "Super Admin" else "General"),
        "permissions": s.permissions,
        "status": s.status,
        "loginAt": datetime.now(timezone.utc).isoformat(),
    }


def get_current_user(authorization: str = Header(default=""), db: Session = Depends(get_db)) -> Staff:
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.split(" ", 1)[1].strip()
    payload = decode_access_token(token)
    if not payload or not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = db.query(Staff).filter(Staff.id == payload["sub"]).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def get_role_permissions_map(db: Session) -> dict:
    rows = db.query(RolePermission).all()
    if not rows:
        return default_role_permissions()
    return {r.role: r.modules for r in rows}


@router.post("/login")
def login(body: dict, db: Session = Depends(get_db)):
    email = str(body.get("email") or "").strip().lower()
    password = str(body.get("password") or "")
    remember = bool(body.get("remember", False))

    if not email or not password:
        raise HTTPException(status_code=400, detail="Email and password are required")

    user = db.query(Staff).filter(Staff.email.ilike(email)).first()
    if not user:
        raise HTTPException(status_code=401, detail="No account found for this email. Contact your Super Admin to obtain login credentials.")
    if user.status != "Active":
        raise HTTPException(status_code=403, detail="This account is inactive. Please contact your Super Admin.")
    if not verify_password(password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect password. Please try again.")

    user.last_active = "Online now"
    db.commit()

    expires_hours = 24 * 7 if remember else 24
    token = create_access_token({"sub": user.id, "role": user.role, "email": user.email}, expires_hours=expires_hours)
    user_dict = serialize_user(user)
    user_dict["remember"] = remember
    return {"token": token, "user": user_dict}


@router.get("/me")
def me(current_user: Staff = Depends(get_current_user), db: Session = Depends(get_db)):
    return {
        "user": serialize_user(current_user),
        "rolePermissions": get_role_permissions_map(db),
    }


@router.put("/profile")
def update_profile(body: dict, current_user: Staff = Depends(get_current_user), db: Session = Depends(get_db)):
    if "name" in body and body["name"]:
        current_user.name = str(body["name"]).strip()
    if "department" in body:
        current_user.department = str(body["department"] or "").strip()
    if "password" in body and body["password"]:
        current_user.password_hash = hash_password(str(body["password"]))
    db.commit()
    db.refresh(current_user)
    return {"user": serialize_user(current_user)}


@router.get("/role-permissions")
def list_role_permissions(db: Session = Depends(get_db)):
    return get_role_permissions_map(db)


@router.post("/role-permissions/toggle")
def toggle_role_permission(body: dict, db: Session = Depends(get_db)):
    role = str(body.get("role") or "")
    module_key = str(body.get("moduleKey") or "")
    if not role or not module_key:
        raise HTTPException(status_code=400, detail="role and moduleKey are required")
    if role == "Super Admin":
        return get_role_permissions_map(db)

    rp = db.query(RolePermission).filter(RolePermission.role == role).first()
    if not rp:
        defaults = default_role_permissions().get(role, [])
        rp = RolePermission(role=role, modules=list(defaults))
        db.add(rp)
        db.flush()

    modules = list(rp.modules or [])
    if module_key in modules:
        modules = [m for m in modules if m != module_key]
    else:
        modules.append(module_key)
    rp.modules = modules
    db.commit()
    return get_role_permissions_map(db)
