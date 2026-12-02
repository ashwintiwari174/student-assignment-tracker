"""
docs/export_openapi.py — Export OpenAPI Specification
Student Assignment Tracker

Generates openapi.json and openapi.yaml from the live FastAPI app.
Run from the repo root:

    python docs/export_openapi.py

Output files:
    docs/api/openapi.json
    docs/api/openapi.yaml
"""

import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = REPO_ROOT / "backend"
DOCS_API_DIR = REPO_ROOT / "docs" / "api"

# The backend lives in its own folder; make its top-level packages importable.
sys.path.insert(0, str(BACKEND_DIR))

from api.main import app  # noqa: E402

DOCS_API_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Export JSON
# ---------------------------------------------------------------------------
schema = app.openapi()

json_path = DOCS_API_DIR / "openapi.json"
with open(json_path, "w", encoding="utf-8") as f:
    json.dump(schema, f, indent=2, default=str)
print(f"Exported: {json_path.relative_to(REPO_ROOT)}")

# ---------------------------------------------------------------------------
# Export YAML
# ---------------------------------------------------------------------------
try:
    import yaml  # type: ignore[import]

    yaml_path = DOCS_API_DIR / "openapi.yaml"
    with open(yaml_path, "w", encoding="utf-8") as f:
        yaml.dump(schema, f, default_flow_style=False, allow_unicode=True, sort_keys=False)
    print(f"Exported: {yaml_path.relative_to(REPO_ROOT)}")
except ImportError:
    print("PyYAML not installed - skipping YAML export.")
    print("   Run: pip install pyyaml")
