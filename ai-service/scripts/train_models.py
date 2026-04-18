from datetime import UTC, datetime
import json
import pathlib
import sys

# Ensure parent folder is importable when running as a standalone script.
BASE_DIR = pathlib.Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from main import train_and_save_models, read_model_registry  # noqa: E402


def main() -> int:
    summary = train_and_save_models(use_backend_snapshot=True)
    registry = read_model_registry()
    latest = registry.get("latest", {})

    output = {
        "status": "ok",
        "ran_at": datetime.now(UTC).isoformat(),
        "latest_version": latest.get("version"),
        "summary": summary
    }
    print(json.dumps(output, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
