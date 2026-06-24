from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles


def _find_assets_dir(json_file: Path) -> Path | None:
    candidates = [*json_file.parents, Path.cwd()]

    for base in candidates:
        assets_dir = base / "assets"
        if assets_dir.exists():
            return assets_dir.resolve()

    return None


def create_app(json_file: Path) -> FastAPI:
    json_file = json_file.resolve()
    app = FastAPI(title="MyVerse IR Viewer")

    static_dir = Path(__file__).parent / "static"
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

    assets_dir = _find_assets_dir(json_file)
    if assets_dir is not None:
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/")
    def index() -> FileResponse:
        index_file = static_dir / "index.html"
        if not index_file.exists():
            raise HTTPException(status_code=500, detail="index.html not found")
        return FileResponse(index_file)

    @app.get("/api/ir")
    def get_ir() -> JSONResponse:
        if not json_file.exists():
            raise HTTPException(status_code=404, detail=f"IR json not found: {json_file}")

        try:
            with json_file.open("r", encoding="utf-8") as f:
                data: Any = json.load(f)
        except json.JSONDecodeError as e:
            raise HTTPException(status_code=400, detail=f"Invalid JSON: {e}") from e

        return JSONResponse(content=data)

    return app
