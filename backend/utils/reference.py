# utils/reference.py
from sqlalchemy.orm import Session
from sqlalchemy import func


def next_reference(db: Session, prefix: str, model) -> str:
    count = db.query(func.count(model.id)).scalar() or 0
    return f"{prefix}-{str(count + 1).zfill(4)}"
