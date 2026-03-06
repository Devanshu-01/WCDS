"""
WCDS Backend — FastAPI entry point
Modules add their routers here as they're built.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="WCDS Backend",
    description="WinterCloud Dispatch System API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # tighten this in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check():
    """Health check — used by Docker and load balancers."""
    return {"status": "ok", "service": "WCDS Backend"}

# Modules add their routers below as they're built:
# from app.routes import auth, notifications, chatbot
# app.include_router(auth.router, prefix="/auth")