"""
Entry point for running CoreInventory backend.
Run from the CoreInventory/ root directory:
    python run.py
OR directly:
    uvicorn backend.main:socket_app --reload --port 8000
"""
import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "backend.main:socket_app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info",
    )
