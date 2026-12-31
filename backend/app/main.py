from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import (
    CORS_ORIGINS,
    DEFAULT_SUPER_ADMIN_EMAIL,
    DEFAULT_SUPER_ADMIN_NAME,
    DEFAULT_SUPER_ADMIN_PASSWORD,
)
from .database import Base, engine, SessionLocal
from .models import Staff, HospitalSetting, RolePermission
from .security import hash_password
from .helpers import default_hospital_settings, default_role_permissions
from .routers import auth, clinical, bootstrap


def seed_defaults():
    db = SessionLocal()
    try:
        # Ensure Super Admin exists
        admin = db.query(Staff).filter(Staff.id == "SUPER_ADMIN").first()
        if not admin:
            admin = Staff(
                id="SUPER_ADMIN",
                name=DEFAULT_SUPER_ADMIN_NAME,
                email=DEFAULT_SUPER_ADMIN_EMAIL.lower(),
                password_hash=hash_password(DEFAULT_SUPER_ADMIN_PASSWORD),
                role="Super Admin",
                department="Administration",
                designation="Super Admin",
                status="Active",
                last_active="Ready",
                permissions=["all"],
                extra={},
            )
            db.add(admin)

        # Ensure default hospital settings exist
        if not db.query(HospitalSetting).filter(HospitalSetting.id == "default").first():
            db.add(HospitalSetting(id="default", data=default_hospital_settings()))

        # Ensure default role permissions exist
        if db.query(RolePermission).count() == 0:
            for role, modules in default_role_permissions().items():
                db.add(RolePermission(role=role, modules=modules))

        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_defaults()
    yield


app = FastAPI(
    title="LAX360 Clinical API",
    version="1.0.0",
    description="Python FastAPI backend for LAX360 Clinical Management System",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(bootstrap.router)
app.include_router(clinical.router)
