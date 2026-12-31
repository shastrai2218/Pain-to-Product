"""
Pain-to-Product FastAPI AI & Clustering Microservice (Phase 4).
Run locally: uvicorn backend.main:app --reload --port 8000
"""
from __future__ import annotations

import os
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.ai_engine import (
    get_embedding_provider,
    match_submission,
    synthesize_master_problem,
)

app = FastAPI(
    title="Pain-to-Product AI API",
    version="2.0.0",
    description="Semantic problem discovery, 6-type relationship classification, and cluster synthesis.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class EmbedRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=5000)


class MatchRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=240)
    description: str = Field(..., min_length=5, max_length=5000)
    existing_posts: list[dict[str, Any]] = Field(default_factory=list)
    clusters: list[dict[str, Any]] = Field(default_factory=list)
    top_k: int = Field(default=5, ge=1, le=20)
    auto_link_threshold: float = Field(default=0.78, ge=0.4, le=0.98)


class SynthesizeRequest(BaseModel):
    posts: list[dict[str, Any]] = Field(default_factory=list)


@app.get("/health")
def health() -> dict[str, str]:
    provider = get_embedding_provider()
    return {"status": "ok", "version": "2.0.0", "embedding_model": provider.model_name}


@app.post("/ai/embed")
def embed(payload: EmbedRequest) -> dict[str, Any]:
    provider = get_embedding_provider()
    vec = provider.embed(payload.text)
    return {"model": provider.model_name, "dimensions_nonzero": len(vec), "vector": vec}


@app.post("/ai/match")
def match(payload: MatchRequest) -> dict[str, Any]:
    return match_submission(
        title=payload.title,
        description=payload.description,
        existing_posts=payload.existing_posts,
        clusters=payload.clusters,
        top_k=payload.top_k,
        auto_link_threshold=payload.auto_link_threshold,
    )


@app.post("/ai/synthesize-cluster")
def synthesize(payload: SynthesizeRequest) -> dict[str, Any]:
    return synthesize_master_problem(payload.posts)
