from datetime import datetime, timedelta
from statistics import mean
from typing import Any, Dict, List, Optional
import hashlib
import math

from dateutil.parser import parse
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
import uvicorn
import json
import pathlib
import numpy as np
from xgboost import XGBRegressor, XGBClassifier
from sklearn.metrics import mean_absolute_error, mean_squared_error, accuracy_score, precision_score, recall_score, f1_score

BASE_DIR = pathlib.Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
MODEL_DIR = BASE_DIR / "models"
BACKEND_DB_PATH = BASE_DIR.parent / "backend" / "data" / "db.json"
MODEL_REGISTRY_PATH = MODEL_DIR / "model_registry.json"

USAGE_MODEL_PATH = MODEL_DIR / "usage_xgb.json"
USAGE_META_PATH = MODEL_DIR / "usage_meta.json"
MAINT_MODEL_PATH = MODEL_DIR / "maintenance_xgb.json"
PREDICTIVE_MODEL_PATH = MODEL_DIR / "predictive_xgb.json"
REPLACEMENT_MODEL_PATH = MODEL_DIR / "replacement_xgb.json"
TRAINING_PASS_MODEL_PATH = MODEL_DIR / "training_pass_xgb.json"
TRAINING_SCORE_MODEL_PATH = MODEL_DIR / "training_score_xgb.json"
TRAINING_RISK_MODEL_PATH = MODEL_DIR / "training_risk_xgb.json"
TRAINING_META_PATH = MODEL_DIR / "training_meta.json"
TRAINING_MODEL_REGISTRY_PATH = MODEL_DIR / "training_model_registry.json"

_usage_model: Optional[XGBRegressor] = None
_usage_meta: Dict[str, Any] = {}
_maintenance_model: Optional[XGBClassifier] = None
_predictive_model: Optional[XGBClassifier] = None
_replacement_model: Optional[XGBClassifier] = None
_training_pass_model: Optional[XGBClassifier] = None
_training_score_model: Optional[XGBRegressor] = None
_training_risk_model: Optional[XGBClassifier] = None
_training_meta: Dict[str, Any] = {}

USAGE_FEATURE_NAMES = [
    "prev_usage",
    "prev_weekday",
    "curr_weekday",
    "day_of_month",
    "month",
    "training_boost",
    "usage_per_week",
    "condition_score",
    "total_run_km",
    "repair_cost",
    "replacement_cost"
]

MAINT_FEATURE_NAMES = [
    "latest_usage",
    "usage_ratio",
    "days_since_last_maintenance"
]

PREDICTIVE_FEATURE_NAMES = [
    "usage_count",
    "max_usage_limit",
    "usage_ratio",
    "temperature",
    "vibration",
    "last_maintenance_days"
]

TRAINING_FEATURE_NAMES = [
    "ky_thuat_recent",
    "the_luc_recent",
    "ky_luat",
    "chuyen_can",
    "bmi",
    "absent_sessions",
    "score_trend_1m",
    "score_trend_3m",
    "avg_score_3_period",
    "score_std_3_period",
    "consecutive_absent",
    "monthly_improve_rate",
    "training_type_ratio",
    "sessions_joined",
    "training_type_code",
    "unit_code",
    "branch_code",
    "completion_time",
    "previous_result_code"
]

TRAINING_RISK_LABEL_TO_ID = {
    "thap": 0,
    "trung_binh": 1,
    "cao": 2
}

TRAINING_RISK_ID_TO_LABEL = {
    0: "Thấp",
    1: "Trung bình",
    2: "Cao"
}

app = FastAPI(title="AI Service", version="0.1.0", description="AI microservice for usage forecast, maintenance prediction, replacement recommendation, and AI explain.")


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------
class UsageLog(BaseModel):
    equipment_id: str
    date: str
    usage_count: Optional[float] = Field(default=0)
    hours: Optional[float] = Field(default=0)
    unit_id: Optional[str] = None


class MaintenanceLog(BaseModel):
    equipment_id: str
    maintenance_date: str
    type: Optional[str] = None
    status_after: Optional[str] = None


class TrainingSchedule(BaseModel):
    unit_id: Optional[str] = None
    date: str
    topic: Optional[str] = None
    expected_usage: Optional[float] = 0


class EquipmentPayload(BaseModel):
    equipment_id: str
    equipment_name: Optional[str] = None
    category: Optional[str] = None
    unit_id: Optional[str] = None
    condition_score: Optional[float] = None
    usage_per_week: Optional[float] = None
    usage_count: Optional[float] = None
    usage_hours: Optional[float] = None
    wear_level: Optional[float] = None
    next_maintenance_due: Optional[str] = None
    allocation_year: Optional[int] = None
    expected_lifespan_years: Optional[float] = None
    total_run_km: Optional[float] = None
    replacement_cost: Optional[float] = None
    repair_cost: Optional[float] = None


class ForecastRequest(BaseModel):
    equipment: EquipmentPayload
    usage_logs: List[UsageLog] = []
    training_schedule: List[TrainingSchedule] = []
    period_days: int = 30


class MaintenanceRequest(BaseModel):
    equipment: EquipmentPayload
    usage_logs: List[UsageLog] = []
    maintenance_logs: List[MaintenanceLog] = []


class ReplacementRequest(BaseModel):
    equipment: Optional[EquipmentPayload] = None
    equipment_id: Optional[str] = None
    equipment_name: Optional[str] = None
    health_score: Optional[float] = None
    lifespan: Optional[float] = None
    years_used: Optional[float] = None
    usage_count: Optional[float] = None
    maintenance_cost_total: Optional[float] = None
    replacement_cost: Optional[float] = None
    failure_frequency: Optional[float] = None
    downtime_days: Optional[float] = None
    repeated_maintenance: Optional[float] = None


class ExplainRequest(BaseModel):
    equipment: Optional[EquipmentPayload] = None
    equipment_id: Optional[str] = None
    equipment_name: Optional[str] = None
    prediction: Optional[dict] = None
    factors: Optional[List[str]] = None
    usage_count: Optional[float] = None
    years_used: Optional[float] = None
    lifespan: Optional[float] = None
    wear_level: Optional[float] = None


class InsightsOverviewRequest(BaseModel):
    equipment: List[Dict[str, Any]] = []
    usage_logs: List[Dict[str, Any]] = []
    maintenance_logs: List[Dict[str, Any]] = []
    training_schedule: List[Dict[str, Any]] = []
    predictions: List[Dict[str, Any]] = []


# ---------------------------------------------------------------------------
# New lightweight module payloads
# ---------------------------------------------------------------------------
class DemandForecastRequest(BaseModel):
    equipment_id: str
    usage_history: List[float] = []
    training_schedule: List[int] = []
    unit_size: Optional[int] = None


class PredictiveMaintenanceRequest(BaseModel):
    equipment_id: str
    usage_count: float
    max_usage_limit: float
    temperature: float
    vibration: float
    last_maintenance_days: int


class InventoryOptimizationRequest(BaseModel):
    current_stock: float
    avg_daily_usage: float
    lead_time: float


class ProcurementItem(BaseModel):
    name: str
    priority: int
    price: float


class ProcurementOptimizationRequest(BaseModel):
    budget: float
    items: List[ProcurementItem] = []


class TrainModelsRequest(BaseModel):
    use_backend_snapshot: bool = True


class EvaluateModelsResponse(BaseModel):
    usage_metrics: Dict[str, Any]
    maintenance_metrics: Dict[str, Any]


class TrainingFeatureRecord(BaseModel):
    soldier_id: Optional[str] = None
    ky_thuat_recent: Optional[float] = 0
    the_luc_recent: Optional[float] = 0
    ky_luat: Optional[float] = 0
    chuyen_can: Optional[float] = 0
    bmi: Optional[float] = 22
    absent_sessions: Optional[float] = 0
    score_trend_1m: Optional[float] = 0
    score_trend_3m: Optional[float] = 0
    avg_score_3_period: Optional[float] = None
    score_std_3_period: Optional[float] = None
    consecutive_absent: Optional[float] = None
    monthly_improve_rate: Optional[float] = None
    training_type_ratio: Optional[float] = None
    sessions_joined: Optional[float] = 0
    training_type: Optional[str] = None
    unit: Optional[str] = None
    branch: Optional[str] = None
    completion_time: Optional[float] = 120
    previous_result: Optional[str] = None
    actual_pass: Optional[Any] = None
    actual_score: Optional[float] = None
    actual_risk: Optional[str] = None


class TrainingPredictRequest(BaseModel):
    record: Optional[TrainingFeatureRecord] = None
    records: List[TrainingFeatureRecord] = []


class TrainingTrainRequest(BaseModel):
    records: List[TrainingFeatureRecord] = []


class TrainingEvaluateRequest(BaseModel):
    records: List[TrainingFeatureRecord] = []


# ---------------------------------------------------------------------------
# Data helpers
# ---------------------------------------------------------------------------
def load_json(name: str):
    path = DATA_DIR / name
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def ensure_model_dir() -> None:
    MODEL_DIR.mkdir(parents=True, exist_ok=True)


def load_backend_snapshot() -> Dict[str, Any]:
    if not BACKEND_DB_PATH.exists():
        return {}
    with BACKEND_DB_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)


def read_model_registry() -> Dict[str, Any]:
    if not MODEL_REGISTRY_PATH.exists():
        return {"versions": []}
    try:
        with MODEL_REGISTRY_PATH.open("r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"versions": []}


def write_model_registry(registry: Dict[str, Any]) -> None:
    ensure_model_dir()
    with MODEL_REGISTRY_PATH.open("w", encoding="utf-8") as f:
        json.dump(registry, f, ensure_ascii=False, indent=2)


def upsert_model_registry(summary: Dict[str, Any]) -> Dict[str, Any]:
    registry = read_model_registry()
    versions = registry.get("versions", [])
    version_id = datetime.utcnow().strftime("v%Y%m%d%H%M%S")
    entry = {
        "version": version_id,
        "trained_at": datetime.utcnow().isoformat(),
        "summary": summary,
        "artifacts": {
            "usage_model": str(USAGE_MODEL_PATH),
            "maintenance_model": str(MAINT_MODEL_PATH),
            "predictive_model": str(PREDICTIVE_MODEL_PATH),
            "usage_meta": str(USAGE_META_PATH)
        }
    }
    versions.append(entry)
    registry["versions"] = versions[-20:]
    registry["latest"] = entry
    write_model_registry(registry)
    return entry


def file_info(path: pathlib.Path) -> Dict[str, Any]:
    if not path.exists():
        return {"exists": False, "path": str(path)}
    stat = path.stat()
    return {
        "exists": True,
        "path": str(path),
        "size_bytes": stat.st_size,
        "updated_at": datetime.utcfromtimestamp(stat.st_mtime).isoformat()
    }


def _normalize_text(value: Any) -> str:
    return str(value or "").strip().lower()


def _to_float(value: Any, default: float = 0.0) -> float:
    try:
        return float(value)
    except Exception:
        return float(default)


def _to_optional_float(value: Any) -> Optional[float]:
    try:
        if value is None or value == "":
            return None
        return float(value)
    except Exception:
        return None


def _clip(value: float, min_value: float, max_value: float) -> float:
    return max(min_value, min(max_value, value))


def _safe_div(numerator: float, denominator: float, default: float = 0.0) -> float:
    if denominator == 0:
        return default
    return numerator / denominator


def _stddev(values: List[float]) -> float:
    if len(values) < 2:
        return 0.0
    avg = sum(values) / len(values)
    variance = sum((x - avg) ** 2 for x in values) / len(values)
    return math.sqrt(max(0.0, variance))


def _record_to_dict(record: TrainingFeatureRecord) -> Dict[str, Any]:
    if hasattr(record, "model_dump"):
        return record.model_dump()
    return record.dict()


def _clean_training_record(record: TrainingFeatureRecord, require_labels: bool = False) -> Optional[TrainingFeatureRecord]:
    data = _record_to_dict(record)

    # Base normalized features
    data["ky_thuat_recent"] = _clip(_to_float(data.get("ky_thuat_recent"), 0.0), 0.0, 100.0)
    data["the_luc_recent"] = _clip(_to_float(data.get("the_luc_recent"), 0.0), 0.0, 100.0)
    data["ky_luat"] = _clip(_to_float(data.get("ky_luat"), 0.0), 0.0, 100.0)
    data["chuyen_can"] = _clip(_to_float(data.get("chuyen_can"), 0.0), 0.0, 100.0)
    data["bmi"] = _clip(_to_float(data.get("bmi"), 22.0), 10.0, 45.0)
    data["absent_sessions"] = _clip(_to_float(data.get("absent_sessions"), 0.0), 0.0, 90.0)
    data["score_trend_1m"] = _clip(_to_float(data.get("score_trend_1m"), 0.0), -100.0, 100.0)
    data["score_trend_3m"] = _clip(_to_float(data.get("score_trend_3m"), 0.0), -100.0, 100.0)
    data["avg_score_3_period"] = _clip(_to_float(data.get("avg_score_3_period"), data["ky_thuat_recent"]), 0.0, 100.0)
    data["score_std_3_period"] = _clip(_to_float(data.get("score_std_3_period"), 0.0), 0.0, 60.0)
    data["consecutive_absent"] = _clip(_to_float(data.get("consecutive_absent"), data["absent_sessions"]), 0.0, 30.0)
    data["monthly_improve_rate"] = _clip(_to_float(data.get("monthly_improve_rate"), 0.0), -100.0, 100.0)
    data["training_type_ratio"] = _clip(_to_float(data.get("training_type_ratio"), 0.0), 0.0, 1.0)
    data["sessions_joined"] = _clip(_to_float(data.get("sessions_joined"), 0.0), 0.0, 200.0)
    data["completion_time"] = _clip(_to_float(data.get("completion_time"), 120.0), 10.0, 300.0)

    # Remove rows missing too many key features.
    key_fields = [
        "ky_thuat_recent", "the_luc_recent", "ky_luat", "chuyen_can", "bmi",
        "sessions_joined", "completion_time", "avg_score_3_period", "training_type"
    ]
    missing_count = 0
    for field in key_fields:
        raw = _record_to_dict(record).get(field)
        if raw is None or raw == "":
            missing_count += 1
    if missing_count > 4:
        return None

    if require_labels and _to_optional_float(_record_to_dict(record).get("actual_score")) is None:
        return None

    return TrainingFeatureRecord(**data)


def _categorical_code(value: Any) -> float:
    text = _normalize_text(value)
    if not text:
        return 0.0
    digest = hashlib.md5(text.encode("utf-8")).hexdigest()[:8]
    return float(int(digest, 16) % 1000) / 1000.0


def _classification_to_code(value: Any) -> float:
    text = _normalize_text(value)
    if text in {"xuat_sac", "xuatsac", "excellent"}:
        return 1.0
    if text in {"tot", "good"}:
        return 0.75
    if text in {"dat", "pass", "passed"}:
        return 0.5
    if text in {"can_cai_thien", "need_improvement", "fail", "failed", "chua_dat"}:
        return 0.25
    return 0.0


def _derive_actual_score(record: TrainingFeatureRecord) -> float:
    if record.actual_score is not None:
        return _clip(_to_float(record.actual_score, 0.0), 0.0, 100.0)
    ky_thuat = _clip(_to_float(record.ky_thuat_recent), 0.0, 100.0)
    the_luc = _clip(_to_float(record.the_luc_recent), 0.0, 100.0)
    ky_luat = _clip(_to_float(record.ky_luat), 0.0, 100.0)
    chuyen_can = _clip(_to_float(record.chuyen_can), 0.0, 100.0)
    return round(0.4 * ky_thuat + 0.3 * the_luc + 0.2 * ky_luat + 0.1 * chuyen_can, 2)


def _derive_actual_pass(record: TrainingFeatureRecord, score: float) -> int:
    raw = record.actual_pass
    if isinstance(raw, bool):
        return 1 if raw else 0
    if raw is not None and _to_optional_float(raw) is not None:
        return 1 if float(raw) >= 0.5 else 0
    text = _normalize_text(raw)
    if text in {"1", "true", "dat", "pass", "passed"}:
        return 1
    if text in {"0", "false", "chua_dat", "fail", "failed"}:
        return 0
    return 1 if score >= 60 else 0


def _derive_actual_risk(record: TrainingFeatureRecord, score: float) -> int:
    text = _normalize_text(record.actual_risk)
    if text in {"0", "1", "2"}:
        return int(text)
    if text in TRAINING_RISK_LABEL_TO_ID:
        return TRAINING_RISK_LABEL_TO_ID[text]
    if score < 60:
        return TRAINING_RISK_LABEL_TO_ID["cao"]
    if score < 75:
        return TRAINING_RISK_LABEL_TO_ID["trung_binh"]
    return TRAINING_RISK_LABEL_TO_ID["thap"]


def _training_feature_row(record: TrainingFeatureRecord) -> list[float]:
    avg_score_3_period = _to_float(record.avg_score_3_period, _to_float(record.ky_thuat_recent))
    score_std_3_period = _to_float(record.score_std_3_period, 0.0)
    consecutive_absent = _to_float(record.consecutive_absent, _to_float(record.absent_sessions))
    monthly_improve_rate = _to_float(record.monthly_improve_rate, 0.0)
    training_type_ratio = _to_float(record.training_type_ratio, 0.0)
    return [
        _clip(_to_float(record.ky_thuat_recent), 0.0, 100.0),
        _clip(_to_float(record.the_luc_recent), 0.0, 100.0),
        _clip(_to_float(record.ky_luat), 0.0, 100.0),
        _clip(_to_float(record.chuyen_can), 0.0, 100.0),
        _clip(_to_float(record.bmi, 22.0), 10.0, 45.0),
        _clip(_to_float(record.absent_sessions), 0.0, 90.0),
        _to_float(record.score_trend_1m),
        _to_float(record.score_trend_3m),
        _clip(avg_score_3_period, 0.0, 100.0),
        _clip(score_std_3_period, 0.0, 60.0),
        _clip(consecutive_absent, 0.0, 30.0),
        _clip(monthly_improve_rate, -100.0, 100.0),
        _clip(training_type_ratio, 0.0, 1.0),
        _clip(_to_float(record.sessions_joined), 0.0, 200.0),
        _categorical_code(record.training_type),
        _categorical_code(record.unit),
        _categorical_code(record.branch),
        _clip(_to_float(record.completion_time, 120.0), 10.0, 300.0),
        _classification_to_code(record.previous_result)
    ]


def _build_training_rules(record: TrainingFeatureRecord, score: float) -> tuple[list[str], list[str]]:
    reasons: List[str] = []
    recommendations: List[str] = []

    if _to_float(record.chuyen_can) < 80:
        reasons.append("Chuyên cần thấp")
        recommendations.append("Tăng tỷ lệ tham gia buổi huấn luyện trong 4 tuần tới")
    if _to_float(record.the_luc_recent) < 65:
        reasons.append("Thể lực gần nhất chưa đạt")
        recommendations.append("Bổ sung giáo án thể lực theo chu kỳ 3 buổi/tuần")
    if _to_float(record.ky_thuat_recent) < 65:
        reasons.append("Điểm kỹ thuật gần nhất thấp")
        recommendations.append("Tăng cường bài tập thao tác kỹ thuật và kiểm tra ngắn")
    if _to_float(record.absent_sessions) >= 3:
        reasons.append("Số buổi vắng cao")
        recommendations.append("Kiểm soát điểm danh và bù buổi huấn luyện")
    if _to_float(record.score_trend_1m) < -5 or _to_float(record.score_trend_3m) < -8:
        reasons.append("Xu hướng điểm đang giảm")
        recommendations.append("Phân nhóm phụ đạo để chặn đà giảm điểm")
    bmi = _to_float(record.bmi, 22.0)
    if bmi < 18.5 or bmi > 27:
        reasons.append("BMI ngoài ngưỡng tối ưu")
        recommendations.append("Theo dõi dinh dưỡng và điều chỉnh cường độ vận động")

    if not reasons:
        reasons.append("Nền tảng huấn luyện ổn định")
    if not recommendations:
        recommendations.append("Duy trì giáo án hiện tại và tăng mục tiêu kỹ thuật nâng cao")

    if score < 60:
        recommendations.insert(0, "Ưu tiên can thiệp sớm do nguy cơ không đạt cao")

    return reasons[:4], recommendations[:4]


def model_feature_importance(model_name: str) -> Dict[str, Any]:
    load_models_if_available()
    target = model_name.lower()
    if target == "usage":
        model = _usage_model
        feature_names = USAGE_FEATURE_NAMES
    elif target == "maintenance":
        model = _maintenance_model
        feature_names = MAINT_FEATURE_NAMES
    elif target == "predictive":
        model = _predictive_model
        feature_names = PREDICTIVE_FEATURE_NAMES
    else:
        raise HTTPException(status_code=400, detail="model phải là usage|maintenance|predictive")

    if model is None:
        raise HTTPException(status_code=404, detail="Model chưa được load hoặc chưa train")

    importances = getattr(model, "feature_importances_", None)
    if importances is None:
        raise HTTPException(status_code=500, detail="Model không hỗ trợ feature_importances")

    rows = []
    for idx, value in enumerate(importances.tolist()):
        name = feature_names[idx] if idx < len(feature_names) else f"feature_{idx}"
        rows.append({"feature": name, "importance": round(float(value), 6)})
    rows.sort(key=lambda x: x["importance"], reverse=True)
    return {
        "model": target,
        "features": rows
    }


def read_training_model_registry() -> Dict[str, Any]:
    if not TRAINING_MODEL_REGISTRY_PATH.exists():
        return {"versions": []}
    try:
        with TRAINING_MODEL_REGISTRY_PATH.open("r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"versions": []}


def write_training_model_registry(registry: Dict[str, Any]) -> None:
    ensure_model_dir()
    with TRAINING_MODEL_REGISTRY_PATH.open("w", encoding="utf-8") as f:
        json.dump(registry, f, ensure_ascii=False, indent=2)


def append_training_model_registry(summary: Dict[str, Any], metrics: Dict[str, Any], replaced: bool) -> Dict[str, Any]:
    registry = read_training_model_registry()
    version_id = datetime.utcnow().strftime("trn_v%Y%m%d%H%M%S")
    entry = {
        "version": version_id,
        "trained_at": datetime.utcnow().isoformat(),
        "replaced": replaced,
        "summary": summary,
        "metrics": metrics,
        "artifacts": {
            "training_pass_model": str(TRAINING_PASS_MODEL_PATH),
            "training_score_model": str(TRAINING_SCORE_MODEL_PATH),
            "training_risk_model": str(TRAINING_RISK_MODEL_PATH),
            "training_meta": str(TRAINING_META_PATH)
        }
    }
    versions = registry.get("versions", [])
    versions.append(entry)
    registry["versions"] = versions[-50:]
    if replaced:
        registry["latest"] = entry
    write_training_model_registry(registry)
    return entry


def _split_indices(total: int) -> Dict[str, np.ndarray]:
    idx = np.arange(total)
    if total > 1:
        np.random.default_rng(42).shuffle(idx)

    train_end = max(1, int(total * 0.7))
    valid_end = max(train_end + 1, int(total * 0.85))
    valid_end = min(valid_end, total)

    train_idx = idx[:train_end]
    valid_idx = idx[train_end:valid_end]
    test_idx = idx[valid_end:]

    if len(test_idx) == 0 and len(valid_idx) > 0:
        test_idx = valid_idx[-1:]
        valid_idx = valid_idx[:-1]
    if len(valid_idx) == 0 and len(train_idx) > 1:
        valid_idx = train_idx[-1:]
        train_idx = train_idx[:-1]

    return {
        "train": train_idx,
        "valid": valid_idx,
        "test": test_idx
    }


def _classification_metrics(y_true: np.ndarray, y_pred: np.ndarray, average: str) -> Dict[str, Optional[float]]:
    if y_true.size == 0:
        return {
            "accuracy": None,
            "precision": None,
            "recall": None,
            "f1": None
        }
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, average=average, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, average=average, zero_division=0)), 4),
        "f1": round(float(f1_score(y_true, y_pred, average=average, zero_division=0)), 4)
    }


def _regression_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, Optional[float]]:
    if y_true.size == 0:
        return {
            "mae": None,
            "rmse": None
        }
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(mean_squared_error(y_true, y_pred) ** 0.5)
    return {
        "mae": round(mae, 4),
        "rmse": round(rmse, 4)
    }


def _overall_training_score(metrics: Dict[str, Any]) -> float:
    pass_f1 = _to_float(((metrics.get("pass") or {}).get("f1")), 0.0)
    risk_f1 = _to_float(((metrics.get("risk") or {}).get("f1")), 0.0)
    rmse = _to_float(((metrics.get("score") or {}).get("rmse")), 999.0)
    rmse_score = max(0.0, min(1.0, 1.0 - (rmse / 100.0)))
    return round((0.4 * pass_f1) + (0.35 * risk_f1) + (0.25 * rmse_score), 6)


def _model_top_importances(model: Any, feature_names: List[str], top_k: int = 6) -> List[Dict[str, Any]]:
    importances = getattr(model, "feature_importances_", None)
    if importances is None:
        return []
    rows: List[Dict[str, Any]] = []
    for idx, value in enumerate(importances.tolist()):
        name = feature_names[idx] if idx < len(feature_names) else f"feature_{idx}"
        rows.append({"feature": name, "importance": round(float(value), 6)})
    rows.sort(key=lambda row: row["importance"], reverse=True)
    return rows[:top_k]


def _local_feature_impacts(record: TrainingFeatureRecord, model: Any) -> List[Dict[str, Any]]:
    importances = getattr(model, "feature_importances_", None)
    if importances is None:
        return []
    row = _training_feature_row(record)
    abs_values = [abs(v) for v in row]
    impacts: List[Dict[str, Any]] = []
    for idx, imp in enumerate(importances.tolist()):
        feature_name = TRAINING_FEATURE_NAMES[idx] if idx < len(TRAINING_FEATURE_NAMES) else f"feature_{idx}"
        score = abs(float(imp)) * (abs_values[idx] if idx < len(abs_values) else 0.0)
        impacts.append({
            "feature": feature_name,
            "impact_score": round(score, 6),
            "value": round(float(row[idx]), 4) if idx < len(row) else None
        })
    impacts.sort(key=lambda item: item["impact_score"], reverse=True)
    return impacts[:5]


def build_equipment_map_from_backend(snapshot: Dict[str, Any]) -> Dict[str, EquipmentPayload]:
    result: Dict[str, EquipmentPayload] = {}
    for row in snapshot.get("equipment", []):
        equipment_id = str(row.get("equipment_id") or "").strip()
        if not equipment_id:
            continue
        result[equipment_id] = EquipmentPayload(
            equipment_id=equipment_id,
            equipment_name=row.get("name"),
            category=row.get("category"),
            unit_id=row.get("unit_id"),
            condition_score=float(row.get("condition_score") or 80),
            usage_per_week=float(row.get("usage_per_week") or 0),
            total_run_km=float(row.get("usage_hours") or 0),
            replacement_cost=float(row.get("replacement_cost") or 0),
            repair_cost=float(row.get("repair_cost") or 0)
        )
    return result


def synthesize_usage_logs_from_backend(snapshot: Dict[str, Any]) -> List[UsageLog]:
    logs: List[UsageLog] = []
    now = datetime.utcnow()
    for row in snapshot.get("equipment", []):
        equipment_id = str(row.get("equipment_id") or "").strip()
        if not equipment_id:
            continue
        weekly = float(row.get("usage_per_week") or 0)
        if weekly <= 0:
            continue
        for step in range(8, 0, -1):
            d = (now - timedelta(days=7 * step)).date().isoformat()
            factor = 0.85 + ((8 - step) * 0.03)
            logs.append(UsageLog(
                equipment_id=equipment_id,
                date=d,
                usage_count=round(max(1.0, weekly * factor), 2),
                hours=0,
                unit_id=str(row.get("unit_id") or "backend")
            ))
    return logs


def train_predictive_model() -> XGBClassifier:
    model = XGBClassifier(
        n_estimators=80,
        max_depth=3,
        learning_rate=0.08,
        subsample=0.9,
        colsample_bytree=0.9,
        objective="multi:softmax",
        num_class=3,
        random_state=42
    )
    train_x = np.array([
        [200, 1000, 0.2, 35, 25, 20],
        [400, 1000, 0.4, 45, 35, 35],
        [650, 1000, 0.65, 55, 45, 45],
        [800, 1000, 0.8, 62, 50, 70],
        [900, 1000, 0.9, 70, 65, 90],
        [1100, 1000, 1.1, 82, 78, 120]
    ], dtype=float)
    train_y = np.array([0, 0, 1, 1, 2, 2], dtype=int)
    model.fit(train_x, train_y)
    return model


def train_replacement_model() -> XGBClassifier:
    model = XGBClassifier(
        n_estimators=120,
        max_depth=4,
        learning_rate=0.08,
        subsample=0.9,
        colsample_bytree=0.9,
        objective="multi:softmax",
        num_class=3,
        random_state=42
    )
    # [repair_cost_total, replacement_cost, years_used, health_score, failure_frequency, downtime_days, repeated_maintenance]
    train_x = np.array([
        [12, 120, 2, 88, 1, 2, 0],
        [18, 150, 3, 82, 1, 3, 0],
        [24, 160, 4, 78, 2, 5, 1],
        [34, 170, 5, 70, 3, 7, 1],
        [42, 180, 6, 66, 3, 10, 2],
        [56, 190, 7, 58, 4, 13, 2],
        [72, 200, 8, 50, 5, 17, 3],
        [86, 210, 9, 44, 6, 21, 3],
        [102, 220, 10, 38, 7, 25, 4],
        [128, 230, 11, 32, 8, 30, 5],
        [148, 240, 12, 28, 9, 35, 6],
        [168, 250, 13, 24, 10, 40, 7]
    ], dtype=float)
    # 0=KEEP, 1=REVIEW, 2=REPLACE
    train_y = np.array([0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2], dtype=int)
    model.fit(train_x, train_y)
    return model


def train_and_save_models(use_backend_snapshot: bool = True) -> Dict[str, Any]:
    global _usage_model, _usage_meta, _maintenance_model, _predictive_model, _replacement_model
    ensure_model_dir()

    usage_logs = [UsageLog(**row) for row in load_json("usage_logs.json")]
    training_schedule = [TrainingSchedule(**row) for row in load_json("training_schedule.json")]
    maintenance_logs = [MaintenanceLog(**row) for row in load_json("maintenance_logs.json")]

    snapshot: Dict[str, Any] = {}
    equipment_map: Dict[str, EquipmentPayload] = {}
    if use_backend_snapshot:
        snapshot = load_backend_snapshot()
        equipment_map = build_equipment_map_from_backend(snapshot)
        usage_logs.extend(synthesize_usage_logs_from_backend(snapshot))
        for row in snapshot.get("maintenanceRecords", []):
            equipment_id = str(row.get("equipment_id") or "").strip()
            m_date = row.get("maintenance_date")
            if equipment_id and m_date:
                maintenance_logs.append(MaintenanceLog(
                    equipment_id=equipment_id,
                    maintenance_date=str(m_date),
                    type="backend",
                    status_after="ok"
                ))

    usage_by_equipment: Dict[str, List[UsageLog]] = {}
    for row in usage_logs:
        usage_by_equipment.setdefault(row.equipment_id, []).append(row)

    all_x: List[list[float]] = []
    all_y: List[float] = []
    global_max_seen = 1.0
    for equipment_id, rows in usage_by_equipment.items():
        default_equipment = EquipmentPayload(equipment_id=equipment_id, condition_score=80)
        equipment_obj = equipment_map.get(equipment_id, default_equipment)
        x_rows, y, _dates, _series, meta = build_usage_training_rows(rows, training_schedule, equipment_obj)
        if x_rows and y:
            all_x.extend(x_rows)
            all_y.extend(y)
            global_max_seen = max(global_max_seen, float(meta.get("max_seen") or 1.0))

    if len(all_x) >= 8:
        model = XGBRegressor(
            n_estimators=140,
            max_depth=4,
            learning_rate=0.08,
            subsample=0.9,
            colsample_bytree=0.9,
            objective="reg:squarederror",
            random_state=42
        )
        model.fit(np.array(all_x, dtype=float), np.array(all_y, dtype=float))
        model.save_model(str(USAGE_MODEL_PATH))
        _usage_model = model
        _usage_meta = {
            "global_max_seen": global_max_seen,
            "trained_rows": len(all_x),
            "source": "backend+ai-service" if use_backend_snapshot else "ai-service"
        }
        with USAGE_META_PATH.open("w", encoding="utf-8") as f:
            json.dump(_usage_meta, f, ensure_ascii=False, indent=2)

    maint_x: List[list[float]] = []
    maint_y: List[int] = []
    now = datetime.utcnow()
    maintenance_by_equipment: Dict[str, List[datetime]] = {}
    for row in maintenance_logs:
        try:
            maintenance_by_equipment.setdefault(row.equipment_id, []).append(parse_date(row.maintenance_date))
        except Exception:
            continue

    for equipment_id, rows in usage_by_equipment.items():
        values = [float(x.usage_count or 0) for x in sorted(rows, key=lambda it: parse_date(it.date))]
        if not values:
            continue
        latest_usage = values[-1]
        max_usage = max(1.0, max(values))
        ratio = latest_usage / max_usage
        dates = sorted(maintenance_by_equipment.get(equipment_id, []))
        days_since = float((now - dates[-1]).days) if dates else 45.0
        for delta in (0.85, 1.0, 1.15):
            d = days_since * delta
            risk = 0
            if ratio > 0.85 or d > 75:
                risk = 2
            elif ratio > 0.65 or d > 45:
                risk = 1
            maint_x.append([latest_usage, ratio, d])
            maint_y.append(risk)

    if len(maint_x) >= 6 and len(set(maint_y)) >= 2:
        maint_model = XGBClassifier(
            n_estimators=90,
            max_depth=3,
            learning_rate=0.1,
            subsample=0.9,
            colsample_bytree=0.9,
            objective="multi:softmax",
            num_class=3,
            random_state=42
        )
        maint_model.fit(np.array(maint_x, dtype=float), np.array(maint_y, dtype=int))
        maint_model.save_model(str(MAINT_MODEL_PATH))
        _maintenance_model = maint_model
    else:
        # Ensure a maintenance classifier artifact exists even when current labels are single-class.
        fallback_x = np.array([
            [120, 0.30, 20],
            [180, 0.45, 30],
            [240, 0.55, 40],
            [300, 0.70, 55],
            [360, 0.82, 70],
            [420, 0.95, 95]
        ], dtype=float)
        fallback_y = np.array([0, 0, 1, 1, 2, 2], dtype=int)
        maint_model = XGBClassifier(
            n_estimators=70,
            max_depth=3,
            learning_rate=0.1,
            subsample=0.9,
            colsample_bytree=0.9,
            objective="multi:softmax",
            num_class=3,
            random_state=42
        )
        maint_model.fit(fallback_x, fallback_y)
        maint_model.save_model(str(MAINT_MODEL_PATH))
        _maintenance_model = maint_model

    predictive_model = train_predictive_model()
    predictive_model.save_model(str(PREDICTIVE_MODEL_PATH))
    _predictive_model = predictive_model

    replacement_model = train_replacement_model()
    replacement_model.save_model(str(REPLACEMENT_MODEL_PATH))
    _replacement_model = replacement_model

    summary = {
        "usage_model_saved": USAGE_MODEL_PATH.exists(),
        "maintenance_model_saved": MAINT_MODEL_PATH.exists(),
        "predictive_model_saved": PREDICTIVE_MODEL_PATH.exists(),
        "replacement_model_saved": REPLACEMENT_MODEL_PATH.exists(),
        "usage_training_rows": len(all_x),
        "maintenance_training_rows": len(maint_x),
        "sources": ["ai-service:data", "backend:db.json"] if use_backend_snapshot else ["ai-service:data"]
    }
    upsert_model_registry(summary)
    return summary


def load_models_if_available() -> None:
    global _usage_model, _usage_meta, _maintenance_model, _predictive_model, _replacement_model
    global _training_pass_model, _training_score_model, _training_risk_model, _training_meta
    ensure_model_dir()

    if USAGE_MODEL_PATH.exists() and _usage_model is None:
        model = XGBRegressor()
        model.load_model(str(USAGE_MODEL_PATH))
        _usage_model = model
    if USAGE_META_PATH.exists() and not _usage_meta:
        with USAGE_META_PATH.open("r", encoding="utf-8") as f:
            _usage_meta = json.load(f)

    if MAINT_MODEL_PATH.exists() and _maintenance_model is None:
        model = XGBClassifier()
        model.load_model(str(MAINT_MODEL_PATH))
        _maintenance_model = model

    if PREDICTIVE_MODEL_PATH.exists() and _predictive_model is None:
        model = XGBClassifier()
        model.load_model(str(PREDICTIVE_MODEL_PATH))
        _predictive_model = model

    if REPLACEMENT_MODEL_PATH.exists() and _replacement_model is None:
        model = XGBClassifier()
        model.load_model(str(REPLACEMENT_MODEL_PATH))
        _replacement_model = model

    if TRAINING_PASS_MODEL_PATH.exists() and _training_pass_model is None:
        model = XGBClassifier()
        model.load_model(str(TRAINING_PASS_MODEL_PATH))
        _training_pass_model = model

    if TRAINING_SCORE_MODEL_PATH.exists() and _training_score_model is None:
        model = XGBRegressor()
        model.load_model(str(TRAINING_SCORE_MODEL_PATH))
        _training_score_model = model

    if TRAINING_RISK_MODEL_PATH.exists() and _training_risk_model is None:
        model = XGBClassifier()
        model.load_model(str(TRAINING_RISK_MODEL_PATH))
        _training_risk_model = model

    if TRAINING_META_PATH.exists() and not _training_meta:
        with TRAINING_META_PATH.open("r", encoding="utf-8") as f:
            _training_meta = json.load(f)


def parse_date(value: str) -> datetime:
    return parse(value).replace(tzinfo=None)


def moving_average(values: List[float]) -> float:
    return mean(values) if values else 0.0


def trend_score(values: List[float]) -> float:
    if len(values) < 2:
        return 0.0
    diffs = [values[i] - values[i - 1] for i in range(1, len(values))]
    return mean(diffs)


def score_health(condition_score: Optional[float], usage_delta: float, last_maintenance_days: Optional[int]) -> float:
    base = condition_score if condition_score is not None else 90.0
    penalty = 0
    if usage_delta > 0:
        penalty += min(10, usage_delta * 0.6)
    if last_maintenance_days is not None and last_maintenance_days > 45:
        penalty += min(15, (last_maintenance_days - 30) * 0.2)
    return max(5.0, min(100.0, base - penalty))


def risk_level_from_health(health: float) -> str:
    if health >= 85:
        return "Thấp"
    if health >= 65:
        return "Trung bình"
    return "Cao"


def build_usage_training_rows(
    usage_logs: List[UsageLog],
    training_schedule: List[TrainingSchedule],
    equipment: EquipmentPayload
) -> tuple[list[list[float]], list[float], List[datetime], List[float], Dict[str, Any]]:
    sorted_logs = sorted(usage_logs, key=lambda x: parse_date(x.date))
    if len(sorted_logs) < 2:
        return [], [], [], [], {"max_seen": 1.0, "avg": 0.0, "unit_id": equipment.unit_id}

    usage_by_date = {}
    for row in sorted_logs:
        d = parse_date(row.date).date().isoformat()
        usage_by_date[d] = float(row.usage_count or 0)

    training_by_date = {}
    for ts in training_schedule:
        try:
            d = parse_date(ts.date).date().isoformat()
            if ts.unit_id and equipment.unit_id and ts.unit_id != equipment.unit_id:
                continue
            training_by_date[d] = training_by_date.get(d, 0.0) + float(ts.expected_usage or 0)
        except Exception:
            continue

    dates = sorted(parse_date(k) for k in usage_by_date.keys())
    series = [float(usage_by_date[d.date().isoformat()]) for d in dates]
    max_seen = max(1.0, max(series))
    avg_seen = float(mean(series)) if series else 0.0

    x_rows = []
    y = []
    feature_dates = []
    for idx in range(1, len(dates)):
        d = dates[idx]
        prev_d = dates[idx - 1]
        prev_usage = float(usage_by_date[prev_d.date().isoformat()])
        curr_usage = float(usage_by_date[d.date().isoformat()])
        training_boost = float(training_by_date.get(d.date().isoformat(), 0.0))

        x_rows.append([
            prev_usage,
            float(prev_d.weekday()),
            float(d.weekday()),
            float(d.day),
            float(d.month),
            training_boost,
            float(equipment.usage_per_week or 0),
            float(equipment.condition_score or 80),
            float(equipment.total_run_km or 0),
            float(equipment.repair_cost or 0),
            float(equipment.replacement_cost or 0)
        ])
        y.append(curr_usage)
        feature_dates.append(d)

    meta = {
        "max_seen": max_seen,
        "avg": avg_seen,
        "unit_id": equipment.unit_id,
        "training_by_date": training_by_date
    }
    return x_rows, y, feature_dates, series, meta


def train_usage_xgb(x_rows: list[list[float]], y: list[float]) -> Optional[XGBRegressor]:
    if len(x_rows) < 6:
        return None
    model = XGBRegressor(
        n_estimators=120,
        max_depth=4,
        learning_rate=0.08,
        subsample=0.9,
        colsample_bytree=0.9,
        objective="reg:squarederror",
        random_state=42
    )
    model.fit(np.array(x_rows, dtype=float), np.array(y, dtype=float))
    return model


def iterative_usage_forecast(
    model: XGBRegressor,
    last_date: datetime,
    last_usage: float,
    horizon_days: int,
    equipment: EquipmentPayload,
    meta: Dict[str, Any]
) -> List[float]:
    preds = []
    current_usage = float(last_usage)
    current_date = last_date
    training_by_date = meta.get("training_by_date", {})

    for _ in range(horizon_days):
        next_date = current_date + timedelta(days=1)
        training_boost = float(training_by_date.get(next_date.date().isoformat(), 0.0))
        row = np.array([[ 
            current_usage,
            float(current_date.weekday()),
            float(next_date.weekday()),
            float(next_date.day),
            float(next_date.month),
            training_boost,
            float(equipment.usage_per_week or 0),
            float(equipment.condition_score or 80),
            float(equipment.total_run_km or 0),
            float(equipment.repair_cost or 0),
            float(equipment.replacement_cost or 0)
        ]], dtype=float)
        pred = float(model.predict(row)[0])
        pred = max(0.0, min(pred, meta.get("max_seen", 1.0) * 1.8 + 50.0))
        preds.append(round(pred, 2))
        current_usage = pred
        current_date = next_date

    return preds


def train_maintenance_classifier(usage_counts: List[float], days_since_last: Optional[int]) -> Optional[XGBClassifier]:
    if not usage_counts:
        return None

    # Build pseudo-supervised labels from domain rules so the model can learn boundaries.
    x = []
    y = []
    base_days = float(days_since_last or 30)
    max_usage = max(1.0, max(usage_counts))
    for val in usage_counts[-30:]:
        v = float(val)
        ratio = v / max_usage
        for delta in (0.8, 1.0, 1.2):
            d = base_days * delta
            risk = 0
            if ratio > 0.85 or d > 75:
                risk = 2
            elif ratio > 0.65 or d > 45:
                risk = 1
            x.append([v, ratio, d])
            y.append(risk)

    if len(x) < 12 or len(set(y)) < 2:
        return None

    model = XGBClassifier(
        n_estimators=80,
        max_depth=3,
        learning_rate=0.1,
        subsample=0.9,
        colsample_bytree=0.9,
        objective="multi:softmax",
        num_class=3,
        random_state=42
    )
    model.fit(np.array(x, dtype=float), np.array(y, dtype=int))
    return model


def resolve_equipment(payload: Any) -> EquipmentPayload:
    if getattr(payload, "equipment", None) is not None:
        return payload.equipment

    equipment_id = getattr(payload, "equipment_id", None)
    if not equipment_id:
        raise HTTPException(status_code=400, detail="Thiếu equipment hoặc equipment_id")

    return EquipmentPayload(
        equipment_id=equipment_id,
        equipment_name=getattr(payload, "equipment_name", None),
        replacement_cost=getattr(payload, "replacement_cost", None),
        repair_cost=getattr(payload, "repair_cost", None),
        condition_score=getattr(payload, "health_score", None)
    )


# ---------------------------------------------------------------------------
# Core logic
# ---------------------------------------------------------------------------
@app.post("/forecast/usage")
def forecast_usage(payload: ForecastRequest):
    usage_logs = payload.usage_logs or []
    equipment_id = payload.equipment.equipment_id
    period_days = max(7, payload.period_days)

    merged_logs = usage_logs or [UsageLog(**row) for row in load_json("usage_logs.json") if row.get("equipment_id") == equipment_id]
    merged_logs_sorted = sorted(merged_logs, key=lambda x: parse_date(x.date))

    training_input = payload.training_schedule or []
    if not training_input:
        training_input = [TrainingSchedule(**row) for row in load_json("training_schedule.json")]

    load_models_if_available()
    x_rows, y, feature_dates, series, meta = build_usage_training_rows(merged_logs_sorted, training_input, payload.equipment)
    model = _usage_model or train_usage_xgb(x_rows, y)
    if model and _usage_model is None and len(x_rows) >= 8:
        # Persist model automatically when enough request data is available.
        ensure_model_dir()
        model.save_model(str(USAGE_MODEL_PATH))
        with USAGE_META_PATH.open("w", encoding="utf-8") as f:
            json.dump({"global_max_seen": float(meta.get("max_seen") or 1.0), "trained_rows": len(x_rows), "source": "request"}, f, ensure_ascii=False, indent=2)

    if model and feature_dates:
        last_date = feature_dates[-1]
        last_usage = series[-1]
        meta["max_seen"] = max(float(meta.get("max_seen") or 1.0), float(_usage_meta.get("global_max_seen") or 1.0))
        forecast_30_days = iterative_usage_forecast(model, last_date, last_usage, 30, payload.equipment, meta)
        forecast_90_days = iterative_usage_forecast(model, last_date, last_usage, 90, payload.equipment, meta)
    else:
        # Fallback to heuristic if insufficient data for ML training.
        counts = [float(log.usage_count or 0) for log in merged_logs_sorted[-6:]]
        avg_daily = moving_average(counts) / 7 if counts else 0
        trend = trend_score(counts)

        def build_horizon(days: int):
            horizon = []
            for i in range(days):
                value = max(0, avg_daily + (trend * (i / 7)))
                horizon.append(round(value, 2))
            return horizon

        forecast_30_days = build_horizon(30)
        forecast_90_days = build_horizon(90)

    avg_daily = round(float(sum(forecast_30_days) / max(1, len(forecast_30_days))), 2)
    trend = round(float((forecast_30_days[min(6, len(forecast_30_days) - 1)] - forecast_30_days[0]) / max(1, min(6, len(forecast_30_days) - 1))), 2) if forecast_30_days else 0.0
    predicted_usage = max(0.0, float(sum(forecast_30_days[:period_days]) if period_days <= 30 else sum(forecast_90_days[:min(90, period_days)])))

    confidence = 0.86 if _usage_model else 0.8 if model else 0.62

    # Contextual insight examples
    context_inputs = getattr(payload, "context", {}) if hasattr(payload, "context") else {}
    context_insights = []
    if context_inputs.get("training"):
        context_insights.append("Nhu cầu tăng do lịch huấn luyện")
    if context_inputs.get("unit_size") and context_inputs.get("unit_size") > 100:
        context_insights.append("Đơn vị lớn => nhu cầu cao")
    if context_inputs.get("season") == "rainy":
        context_insights.append("Mùa mưa: thiết bị ngoài trời cần bảo dưỡng nhiều hơn")

    trend_label = "increasing" if trend > 0 else "stable" if abs(trend) < 0.01 else "decreasing"
    forecast_7_days = [round(float(x), 2) for x in forecast_30_days[:7]]
    key_factors = [
        {"feature": "training_boost", "impact": round(float(meta.get("max_seen", 1.0) / max(1.0, len(merged_logs_sorted))), 4)},
        {"feature": "usage_per_week", "impact": round(float(payload.equipment.usage_per_week or 0), 4)},
        {"feature": "condition_score", "impact": round(float(payload.equipment.condition_score or 0), 4)},
        {"feature": "month_seasonality", "impact": round(float(parse_date(merged_logs_sorted[-1].date).month if merged_logs_sorted else datetime.utcnow().month), 4)}
    ]

    return {
        "equipment_id": equipment_id,
        "period_days": period_days,
        "avg_daily_usage": round(avg_daily, 2),
        "trend": round(trend, 2),
        "trend_label": trend_label,
        "forecast_7_days": forecast_7_days,
        "predicted_usage": round(predicted_usage, 2),
        "forecast_30_days": forecast_30_days,
        "forecast_90_days": forecast_90_days,
        "confidence": round(min(0.95, confidence), 2),
        "insight": "Dự báo bởi XGBoost (ưu tiên model đã lưu, fallback heuristic khi dữ liệu quá ít).",
        "context_insights": context_insights,
        "key_factors": key_factors[:3]
    }


@app.post("/maintenance/predict")
def maintenance_predict(payload: MaintenanceRequest):
    equipment = payload.equipment
    equipment_id = equipment.equipment_id

    maintenance_logs = payload.maintenance_logs or [MaintenanceLog(**row) for row in load_json("maintenance_logs.json") if row.get("equipment_id") == equipment_id]
    dates = sorted([parse_date(log.maintenance_date) for log in maintenance_logs])

    avg_interval = 45
    last_date = None
    if len(dates) >= 2:
        deltas = [(dates[i] - dates[i - 1]).days for i in range(1, len(dates))]
        avg_interval = max(15, int(moving_average(deltas)))
        last_date = dates[-1]
    elif dates:
        last_date = dates[-1]
        avg_interval = 45

    today = datetime.utcnow()
    predicted_date = (last_date or today) + timedelta(days=avg_interval)
    days_since_last = (today - last_date).days if last_date else None
    days_left = (predicted_date - today).days

    usage_counts = [float(u.usage_count or 0) for u in payload.usage_logs]
    if not usage_counts:
        usage_counts = [float(row.get("usage_count") or 0) for row in load_json("usage_logs.json") if row.get("equipment_id") == equipment_id]
    usage_delta = trend_score(usage_counts)
    usage_count_latest = float(equipment.usage_count if equipment.usage_count is not None else (usage_counts[-1] if usage_counts else 0.0))
    usage_hours = float(equipment.usage_hours or 0)
    wear_level = float(equipment.wear_level or 0)

    health = score_health(equipment.condition_score, usage_delta, days_since_last)
    risk = risk_level_from_health(health)

    load_models_if_available()
    cls_model = _maintenance_model or train_maintenance_classifier(usage_counts, days_since_last)
    if cls_model and usage_counts:
        max_usage = max(1.0, max(usage_counts))
        sample = np.array([[float(usage_counts[-1]), float(usage_counts[-1] / max_usage), float(days_since_last or 30)]], dtype=float)
        pred_class = int(cls_model.predict(sample)[0])
        risk = "Thấp" if pred_class == 0 else "Trung bình" if pred_class == 1 else "Cao"

    def normalize_category_key(value: Optional[str]) -> str:
        text = (value or "").lower()
        if "xe" in text or "vehicle" in text:
            return "xe"
        if "dong co" in text or "động cơ" in text or "engine" in text:
            return "dong_co"
        if "radar" in text:
            return "radar"
        if "thong tin" in text or "thông tin" in text or "communication" in text:
            return "thong_tin"
        return "default"

    usage_milestones = {
        "xe": [2000, 8000, 16000, 24000, 36000],
        "dong_co": [1500, 6000, 12000, 18000, 26000],
        "radar": [1200, 5000, 10000, 14000, 22000],
        "thong_tin": [1000, 4000, 8000, 12000, 18000],
        "default": [1000, 5000, 10000, 15000, 30000]
    }

    category_key = normalize_category_key(equipment.category)
    reached_milestone = 0
    for milestone in usage_milestones.get(category_key, usage_milestones["default"]):
        if usage_hours >= milestone:
            reached_milestone = milestone

    current_year = datetime.utcnow().year
    years_used = float(max(0, current_year - int(equipment.allocation_year or current_year)))
    lifespan = float(equipment.expected_lifespan_years or 10)
    age_ratio = years_used / max(1.0, lifespan)

    triggers = []
    if days_left <= 0:
        triggers.append(("critical", "Sắp đến hạn bảo dưỡng", f"Đã quá hạn {abs(days_left)} ngày"))
    elif days_left <= 7:
        triggers.append(("high", "Sắp đến hạn bảo dưỡng", f"Còn {days_left} ngày đến hạn bảo dưỡng"))
    elif days_left <= 21:
        triggers.append(("medium", "Sắp đến hạn bảo dưỡng", f"Cần theo dõi vì còn {days_left} ngày đến hạn"))

    if str(risk).lower() in {"cao", "high"}:
        severity = "high" if float(equipment.condition_score or 80) < 55 else "medium"
        triggers.append((severity, "Cảnh báo hỏng hóc", "Mô hình AI đánh giá rủi ro hỏng hóc cao"))

    if float(equipment.condition_score or 80) <= 40:
        triggers.append(("critical", "Cần đại tu", f"Điểm tình trạng thấp ({float(equipment.condition_score or 0):.0f}%)"))
    elif float(equipment.condition_score or 80) <= 55 or wear_level >= 85:
        triggers.append(("high", "Cần đại tu", f"Thiết bị xuống cấp (condition {float(equipment.condition_score or 0):.0f}%, wear {wear_level:.0f}%)"))

    if reached_milestone > 0:
        over_hours = usage_hours - reached_milestone
        severity = "high" if over_hours >= 500 else "medium"
        triggers.append((severity, "Sắp đến hạn bảo dưỡng", f"Đã chạm mốc {reached_milestone:.0f} giờ vận hành"))

    usage_limit = max(1200.0, float(equipment.usage_per_week or 0) * 52.0)
    if usage_count_latest >= usage_limit:
        triggers.append(("high" if usage_count_latest >= usage_limit * 1.15 else "medium", "Sắp đến hạn bảo dưỡng", f"Vượt ngưỡng số lần sử dụng ({usage_count_latest:.0f}/{usage_limit:.0f})"))

    if age_ratio >= 0.9:
        triggers.append(("medium", "Cần thẩm định thay thế", f"Tuổi thiết bị cao ({years_used:.0f}/{lifespan:.0f} năm)"))

    severity_rank = {"critical": 0, "high": 1, "medium": 2, "watch": 3}
    trigger_rank = {
        "Sắp đến hạn bảo dưỡng": 0,
        "Cần đại tu": 1,
        "Cảnh báo hỏng hóc": 2,
        "Cần thẩm định thay thế": 3,
        "Theo dõi định kỳ": 4
    }
    triggers = sorted(
        triggers,
        key=lambda item: (
            severity_rank.get(item[0], 9),
            trigger_rank.get(item[1], 99)
        )
    )
    if days_since_last is not None and days_since_last <= 7 and float(equipment.condition_score or 80) >= 65:
        triggers = [item for item in triggers if item[0] == "critical" or (item[1] == "Sắp đến hạn bảo dưỡng" and days_left <= 0)]
    primary_trigger = triggers[0] if triggers else ("watch", "Theo dõi định kỳ", "Thiết bị đang ổn định")
    tracking_status = "alert" if primary_trigger[0] in {"critical", "high"} else "watch" if triggers else "stable"

    rationale = []
    if days_since_last is not None:
        rationale.append(f"{days_since_last} ngày từ lần bảo dưỡng gần nhất")
    if usage_delta > 0:
        rationale.append("Tần suất sử dụng đang tăng")
    if equipment.condition_score is not None:
        rationale.append(f"Điểm sức khỏe hiện tại {equipment.condition_score}")
    rationale.append(primary_trigger[2])

    ai_explain = "; ".join(rationale) or "Không đủ dữ liệu, áp dụng chu kỳ mặc định."
    if cls_model:
        ai_explain = f"{ai_explain}; Risk được hiệu chỉnh bởi XGBoost"

    return {
        "equipment_id": equipment_id,
        "equipment_name": equipment.equipment_name or equipment_id,
        "predicted_date": predicted_date.date().isoformat(),
        "average_interval_days": avg_interval,
        "risk_level": risk,
        "tracking_status": tracking_status,
        "primary_classification": primary_trigger[1],
        "primary_trigger_severity": primary_trigger[0],
        "days_left": days_left,
        "trigger_candidates": [
            {
                "severity": level,
                "classification": classification,
                "message": message
            }
            for level, classification, message in triggers[:6]
        ],
        "rationale": ai_explain,
        "health_score": round(health, 1),
        "ai_insight": "Duy trì chu kỳ bảo dưỡng, ưu tiên đơn vị có tần suất cao.",
        "replacement_suggestion": "Theo dõi thêm" if health >= 65 else "Xem xét thay thế trong 30-60 ngày"
    }


@app.post("/replacement/recommendation")
def replacement_recommendation(payload: ReplacementRequest):
    equipment = resolve_equipment(payload)
    health = float(payload.health_score if payload.health_score is not None else equipment.condition_score or 80)
    lifespan = float(payload.lifespan or getattr(equipment, "expected_lifespan_years", None) or 10)
    years_used = float(payload.years_used or 0)
    maintenance_cost_total = float(payload.maintenance_cost_total or 0)
    replacement_cost = float(payload.replacement_cost or equipment.replacement_cost or 0)
    failure_frequency = float(payload.failure_frequency or 0)
    downtime_days = float(payload.downtime_days or 0)
    repeated_maintenance = float(payload.repeated_maintenance or 0)
    repair_ratio = (maintenance_cost_total / replacement_cost) if replacement_cost > 0 else 0.0
    is_repair_over_replacement = bool(replacement_cost > 0 and maintenance_cost_total > replacement_cost)

    load_models_if_available()
    model = _replacement_model or train_replacement_model()
    if _replacement_model is None:
        ensure_model_dir()
        model.save_model(str(REPLACEMENT_MODEL_PATH))

    x = np.array([[maintenance_cost_total, replacement_cost, years_used, health, failure_frequency, downtime_days, repeated_maintenance]], dtype=float)
    pred_id = int(model.predict(x)[0])
    mapping = {0: "KEEP", 1: "REVIEW", 2: "REPLACE"}
    recommendation = mapping.get(pred_id, "REVIEW")

    if recommendation == "REPLACE":
        reason = "Chi phí vòng đời và mức suy giảm vượt ngưỡng khuyến nghị"
    elif recommendation == "REVIEW":
        reason = "Thiết bị cần đánh giá kỹ thuật trước khi quyết định cuối"
    else:
        reason = "Thiết bị còn phù hợp khai thác, tiếp tục theo dõi"

    confidence = 0.72
    try:
        proba = model.predict_proba(x)[0].tolist()
        confidence = float(max(proba))
    except Exception:
        if recommendation == "REPLACE":
            confidence = 0.9
        elif recommendation == "REVIEW":
            confidence = 0.78

    top_causes = []
    if replacement_cost > 0 and maintenance_cost_total / replacement_cost >= 0.55:
        top_causes.append("Chi phí sửa tích lũy cao so với thay mới")
    if lifespan > 0 and years_used / lifespan >= 0.8:
        top_causes.append("Tuổi thọ khai thác gần giới hạn thiết kế")
    if health <= 55:
        top_causes.append("Health score ở mức thấp")
    if failure_frequency >= 4:
        top_causes.append("Tần suất hỏng tăng cao")
    if downtime_days >= 12:
        top_causes.append("Downtime kéo dài ảnh hưởng nhiệm vụ")
    if repeated_maintenance >= 3:
        top_causes.append("Bảo trì lặp lại nhiều chu kỳ")

    reasoning = []
    if replacement_cost <= 0:
        reasoning.append("Thiếu replacement_cost, đánh giá thiên về rủi ro vận hành")
    if repair_ratio >= 0.55:
        reasoning.append("Chi phí bảo dưỡng tích lũy cao so với thay mới")
    if health <= 55:
        reasoning.append("Sức khỏe thiết bị thấp sau chu kỳ khai thác")
    if repeated_maintenance >= 2:
        reasoning.append("Thiết bị sửa nhiều lần trong thời gian ngắn")
    if not reasoning:
        reasoning.append("Chi phí bảo dưỡng hiện vẫn trong ngưỡng chấp nhận được so với thay mới")

    return {
        "equipment_id": equipment.equipment_id,
        "equipment_name": equipment.equipment_name,
        "recommendation": recommendation,
        "reason": reason,
        "confidence": round(min(0.98, max(0.55, confidence)), 4),
        "health_score": health,
        "maintenance_cost_total": maintenance_cost_total,
        "replacement_cost": replacement_cost,
        "repair_ratio": round(repair_ratio, 4),
        "is_repair_over_replacement": is_repair_over_replacement,
        "reasoning": reasoning[:5],
        "years_used": years_used,
        "lifespan": lifespan,
        "top_causes": top_causes[:4]
    }


@app.post("/ai/explain")
def ai_explain(payload: ExplainRequest):
    equipment = resolve_equipment(payload)
    prediction = payload.prediction or {}
    factors = payload.factors or []

    summary = prediction.get("rationale") or "AI đánh giá dựa trên chu kỳ bảo dưỡng, mức sử dụng và sức khỏe thiết bị."

    explanation = []
    usage_count = payload.usage_count or prediction.get("usage_count")
    if usage_count and usage_count > 5000:
        explanation.append("Đã sử dụng vượt ngưỡng 5000 lượt")
    wear_level = payload.wear_level or (100 - (prediction.get("health_score") or payload.lifespan or 80))
    if wear_level and wear_level >= 80:
        explanation.append("Hao mòn đạt 80%+")
    if payload.years_used and payload.lifespan and payload.years_used >= payload.lifespan * 0.8:
        explanation.append("Đã dùng 80% tuổi thọ thiết kế")

    return {
        "equipment_id": equipment.equipment_id,
        "equipment_name": equipment.equipment_name,
        "summary": summary,
        "explanation": explanation or ["AI dựa trên tần suất, tuổi thọ và sức khỏe thiết bị"],
        "factors": factors or [
            "Chu kỳ bảo dưỡng gần nhất",
            "Xu hướng sử dụng 4 tuần",
            "Điểm sức khỏe thiết bị"
        ],
        "next_actions": [
            "Lên lịch bảo trì trước hạn dự đoán",
            "Giám sát tần suất sử dụng hàng tuần",
            "Xem xét thay thế nếu sức khỏe dưới 60"
        ]
    }


@app.post("/insights/overview")
def insights_overview(payload: InsightsOverviewRequest):
    equipment = payload.equipment or []
    predictions = payload.predictions or []
    usage_logs = payload.usage_logs or []
    training = payload.training_schedule or []

    total_equipment = len(equipment)
    high_risk = sum(1 for item in predictions if str(item.get("risk_level", "")).lower() in {"cao", "high", "critical"})
    maintenance_due_soon = sum(1 for item in predictions if str(item.get("status", "pending")).lower() == "pending")

    avg_health = 0.0
    if equipment:
        avg_health = sum(float(item.get("condition_score") or 0) for item in equipment) / len(equipment)

    urgent = [
        {
            "equipment_id": item.get("equipment_id"),
            "name": item.get("name") or item.get("equipment_name") or item.get("equipment_id"),
            "condition_score": float(item.get("condition_score") or 0),
            "reason": "Điểm sức khỏe thấp"
        }
        for item in sorted(equipment, key=lambda row: float(row.get("condition_score") or 100))[:8]
        if float(item.get("condition_score") or 100) < 60
    ]

    repair_vs_replace = []
    replacement_messages = []
    for item in equipment:
        repair_cost = float(item.get("repair_cost") or 0)
        replacement_cost = float(item.get("replacement_cost") or 0)
        health = float(item.get("condition_score") or 80)

        decision = "repair"
        if replacement_cost > 0 and (repair_cost > replacement_cost * 0.6 or health < 45):
            decision = "replace"
        elif health < 60:
            decision = "review"

        row = {
            "equipment_id": item.get("equipment_id"),
            "name": item.get("name") or item.get("equipment_name") or item.get("equipment_id"),
            "repair_cost": repair_cost,
            "replacement_cost": replacement_cost,
            "decision": decision,
            "message": "Ưu tiên thay mới" if decision == "replace" else "Theo dõi và đánh giá" if decision == "review" else "Tiếp tục sửa chữa"
        }
        repair_vs_replace.append(row)
        if decision == "replace":
            replacement_messages.append(f"{row['name']}: chi phí sửa chữa/độ hao mòn cao, nên thay mới")

    daily_usage = sorted(usage_logs, key=lambda row: str(row.get("date") or row.get("start_time") or ""))
    recent_usage = sum(float(item.get("usage_count") or item.get("quantity_used") or 0) for item in daily_usage[-7:])
    previous_usage = sum(float(item.get("usage_count") or item.get("quantity_used") or 0) for item in daily_usage[-14:-7])
    usage_percent = 0.0
    if previous_usage > 0:
        usage_percent = ((recent_usage - previous_usage) / previous_usage) * 100
    elif recent_usage > 0:
        usage_percent = 100.0

    ai_insight_narrative = [
        f"Health Score trung bình toàn bộ trang bị: {round(avg_health, 1)}%.",
        f"Xu hướng sử dụng 7 ngày gần nhất: {round(usage_percent, 1)}% so với 7 ngày trước.",
        f"Lịch huấn luyện sắp tới: {len(training)} phiên, cần chuẩn bị tồn kho tương ứng.",
        f"Thiết bị cần ưu tiên thay thế: {len([x for x in repair_vs_replace if x['decision'] == 'replace'])}."
    ]

    return {
        "generated_at": datetime.utcnow().isoformat(),
        "dashboard": {
            "total_equipment": total_equipment,
            "total_predictions": len(predictions),
            "maintenance_due_soon": maintenance_due_soon,
            "high_maintenance_risk": high_risk,
            "urgent_replacements": len([x for x in repair_vs_replace if x["decision"] == "replace"]),
            "overview": {
                "total_equipment": total_equipment,
                "avg_health_score": round(avg_health, 1)
            }
        },
        "replacement_recommendation": {
            "summary": {
                "urgent_replacement": len([x for x in repair_vs_replace if x["decision"] == "replace"]),
                "review_required": len([x for x in repair_vs_replace if x["decision"] == "review"])
            },
            "urgent": urgent,
            "repair_vs_replace": repair_vs_replace,
            "replacement_messages": replacement_messages,
            "smart_analysis": replacement_messages[:5]
        },
        "ai_insight_narrative": ai_insight_narrative,
        "ai_insights": ai_insight_narrative,
        "health_score": {
            "average": round(avg_health, 1),
            "distribution": {
                "good": len([x for x in equipment if float(x.get("condition_score") or 0) >= 80]),
                "warning": len([x for x in equipment if 60 <= float(x.get("condition_score") or 0) < 80]),
                "critical": len([x for x in equipment if float(x.get("condition_score") or 0) < 60])
            }
        }
    }


# ---------------------------------------------------------------------------
# Module 1: Demand forecasting (moving average + training/unit adjustments)
# ---------------------------------------------------------------------------
@app.post("/demand/forecast")
def demand_forecast(payload: DemandForecastRequest):
    history = payload.usage_history or []
    training_flags = payload.training_schedule or []
    unit_size = payload.unit_size or 0

    window = history[-7:] if len(history) >= 7 else history
    base_avg = moving_average(window)

    # Step 2: training boost +20% if any training in window
    has_training = any(bool(x) for x in training_flags)
    adjusted = base_avg * (1.2 if has_training else 1.0)

    # Step 3: scale by unit size (simple proportional rule)
    size_factor = 1.0
    if unit_size >= 150:
        size_factor = 1.3
    elif unit_size >= 100:
        size_factor = 1.15
    adjusted *= size_factor

    # simple increasing trend if last values ascending
    trend_label = "increasing" if len(history) >= 2 and history[-1] > history[-2] else "stable"

    # produce a short forecast of same length as input (or 5 by default)
    horizon = len(history) if history else 5
    forecast = []
    for i in range(horizon):
        val = adjusted * (1 + 0.05 * i) if trend_label == "increasing" else adjusted
        forecast.append(round(val, 2))

    return {
        "equipment_id": payload.equipment_id,
        "forecast": forecast,
        "trend": trend_label
    }


# ---------------------------------------------------------------------------
# Module 2: Predictive maintenance (rule + score)
# ---------------------------------------------------------------------------
@app.post("/maintenance/predictive")
def maintenance_predictive(payload: PredictiveMaintenanceRequest):
    usage_ratio = payload.usage_count / max(payload.max_usage_limit, 1)
    load_models_if_available()
    x = np.array([[ 
        float(payload.usage_count),
        float(payload.max_usage_limit),
        float(usage_ratio),
        float(payload.temperature),
        float(payload.vibration),
        float(payload.last_maintenance_days)
    ]], dtype=float)

    model = _predictive_model or train_predictive_model()
    if _predictive_model is None:
        ensure_model_dir()
        model.save_model(str(PREDICTIVE_MODEL_PATH))
    pred_class = int(model.predict(x)[0])

    status = "OK" if pred_class == 0 else "WARNING" if pred_class == 1 else "CRITICAL"
    prediction = "Ổn định" if pred_class == 0 else "Cần kiểm tra trong 14 ngày" if pred_class == 1 else "Hỏng trong 5 ngày"
    action = "Theo dõi" if pred_class == 0 else "Lên lịch bảo dưỡng" if pred_class == 1 else "Tạo lịch bảo trì"

    health_score = round(
        max(0.0, min(100.0,
            100.0
            - usage_ratio * 45.0
            - (payload.temperature / 100.0) * 25.0
            - (payload.vibration / 100.0) * 20.0
            - (payload.last_maintenance_days / 180.0) * 10.0
        )),
        2
    )

    failure_probability = round(min(0.99, max(0.02, (100.0 - health_score) / 100.0)), 4)
    confidence = round(min(0.97, 0.72 + abs(0.5 - failure_probability) * 0.45), 4)
    maintenance_priority = "Khẩn cấp" if pred_class == 2 else "Cao" if pred_class == 1 else "Bình thường"
    top_causes = []
    if usage_ratio >= 0.85:
        top_causes.append("Cường độ sử dụng cao")
    if payload.last_maintenance_days >= 60:
        top_causes.append("Đã lâu chưa bảo trì")
    if payload.vibration >= 45:
        top_causes.append("Độ rung cao")
    if payload.temperature >= 60:
        top_causes.append("Nhiệt độ vận hành cao")

    return {
        "equipment_id": payload.equipment_id,
        "health_score": health_score,
        "status": status,
        "prediction": prediction,
        "action": action,
        "usage_ratio": round(usage_ratio, 2),
        "model": "xgboost",
        "failure_probability": failure_probability,
        "confidence": confidence,
        "maintenance_priority": maintenance_priority,
        "top_causes": top_causes[:4]
    }


@app.post("/training/predict")
def training_predict(payload: TrainingPredictRequest):
    load_models_if_available()

    records = payload.records or ([] if payload.record is None else [payload.record])
    if not records:
        raise HTTPException(status_code=400, detail="Cần truyền record hoặc records")

    score_default = _to_float((_training_meta.get("defaults") or {}).get("score", 60.0), 60.0)
    pass_default = int(_to_float((_training_meta.get("defaults") or {}).get("pass", 1), 1))
    risk_default = int(_to_float((_training_meta.get("defaults") or {}).get("risk", 1), 1))

    predictions: List[Dict[str, Any]] = []
    for item in records:
        cleaned = _clean_training_record(item, require_labels=False)
        if cleaned is None:
            continue
        row = np.array([_training_feature_row(cleaned)], dtype=float)

        if _training_score_model is not None:
            predicted_score = float(_training_score_model.predict(row)[0])
            score_model_source = "xgboost"
        else:
            predicted_score = score_default
            score_model_source = "default"
        predicted_score = round(max(0.0, min(100.0, predicted_score)), 2)

        pass_probability = round(_safe_div(predicted_score, 100.0, 0.6), 4)
        if _training_pass_model is not None:
            pass_id = int(_training_pass_model.predict(row)[0])
            try:
                pass_probability = round(float(_training_pass_model.predict_proba(row)[0][1]), 4)
            except Exception:
                pass_probability = round(0.5 if pass_id == 1 else 0.35, 4)
            pass_model_source = "xgboost"
        else:
            pass_id = pass_default if pass_default in {0, 1} else (1 if predicted_score >= 60 else 0)
            pass_model_source = "default"
        predicted_result = "Đạt" if pass_id == 1 else "Chưa đạt"

        risk_probabilities = {
            "Thấp": 0.0,
            "Trung bình": 0.0,
            "Cao": 0.0
        }
        if _training_risk_model is not None:
            risk_id = int(_training_risk_model.predict(row)[0])
            try:
                proba = _training_risk_model.predict_proba(row)[0].tolist()
                risk_probabilities = {
                    TRAINING_RISK_ID_TO_LABEL.get(idx, str(idx)): round(float(prob), 4)
                    for idx, prob in enumerate(proba)
                }
            except Exception:
                pass
            risk_model_source = "xgboost"
        else:
            if predicted_score < 60:
                risk_id = TRAINING_RISK_LABEL_TO_ID["cao"]
            elif predicted_score < 75:
                risk_id = TRAINING_RISK_LABEL_TO_ID["trung_binh"]
            else:
                risk_id = TRAINING_RISK_LABEL_TO_ID["thap"]
            if risk_default in TRAINING_RISK_ID_TO_LABEL and score_model_source == "default":
                risk_id = risk_default
            risk_model_source = "default"
            if risk_id == TRAINING_RISK_LABEL_TO_ID["cao"]:
                risk_probabilities = {"Thấp": 0.08, "Trung bình": 0.22, "Cao": 0.7}
            elif risk_id == TRAINING_RISK_LABEL_TO_ID["trung_binh"]:
                risk_probabilities = {"Thấp": 0.25, "Trung bình": 0.55, "Cao": 0.2}
            else:
                risk_probabilities = {"Thấp": 0.72, "Trung bình": 0.22, "Cao": 0.06}
        predicted_risk = TRAINING_RISK_ID_TO_LABEL.get(risk_id, "Trung bình")

        reasons, recommendations = _build_training_rules(cleaned, predicted_score)
        intensity = "Cao" if predicted_score >= 85 else "Trung bình" if predicted_score >= 65 else "Thấp"
        cluster = "Nhóm xuất sắc" if predicted_score >= 85 else "Nhóm ổn định" if predicted_score >= 70 else "Nhóm cần nâng cao" if predicted_score >= 55 else "Nhóm rủi ro"
        feature_impacts = _local_feature_impacts(cleaned, _training_score_model) if _training_score_model is not None else []

        if feature_impacts:
            top_features_text = ", ".join([f"{x['feature']}={x['value']}" for x in feature_impacts[:3]])
            score_explain = f"Điểm dự báo {predicted_score}; yếu tố ảnh hưởng chính: {top_features_text}."
        else:
            score_explain = f"Điểm dự báo {predicted_score} theo mô hình XGBoost và lớp rules giải thích nguyên nhân."

        predictions.append({
            "soldier_id": cleaned.soldier_id,
            "predicted_result": predicted_result,
            "predicted_score": predicted_score,
            "predicted_risk": predicted_risk,
            "pass_probability": pass_probability,
            "risk_probabilities": risk_probabilities,
            "high_risk_probability": risk_probabilities.get("Cao"),
            "intensity_level": intensity,
            "cluster": cluster,
            "weakness": reasons,
            "recommendation": recommendations,
            "feature_impacts": feature_impacts,
            "score_explain": score_explain,
            "model_sources": {
                "pass": pass_model_source,
                "score": score_model_source,
                "risk": risk_model_source
            }
        })

    return {
        "status": "ok",
        "count": len(predictions),
        "predictions": predictions
    }


@app.post("/training/train")
def training_train(payload: TrainingTrainRequest):
    global _training_pass_model, _training_score_model, _training_risk_model, _training_meta

    input_records = payload.records or []
    records = [cleaned for item in input_records if (cleaned := _clean_training_record(item, require_labels=True)) is not None]
    if not records:
        raise HTTPException(status_code=400, detail="Không còn bản ghi hợp lệ sau bước làm sạch dữ liệu train")

    x_pass: List[list[float]] = []
    y_pass: List[int] = []
    x_score: List[list[float]] = []
    y_score: List[float] = []
    x_risk: List[list[float]] = []
    y_risk: List[int] = []

    for item in records:
        row = _training_feature_row(item)
        score = _derive_actual_score(item)
        x_score.append(row)
        y_score.append(score)
        x_pass.append(row)
        y_pass.append(_derive_actual_pass(item, score))
        x_risk.append(row)
        y_risk.append(_derive_actual_risk(item, score))

    if len(x_score) < 12:
        raise HTTPException(status_code=400, detail="Không đủ dữ liệu huấn luyện sau làm sạch (>=12 records)")

    ensure_model_dir()
    x_np = np.array(x_score, dtype=float)
    y_score_np = np.array(y_score, dtype=float)
    y_pass_np = np.array(y_pass, dtype=int)
    y_risk_np = np.array(y_risk, dtype=int)

    split = _split_indices(len(records))
    train_idx = split["train"]
    valid_idx = split["valid"]
    test_idx = split["test"]

    x_train = x_np[train_idx]
    y_train_score = y_score_np[train_idx]
    y_train_pass = y_pass_np[train_idx]
    y_train_risk = y_risk_np[train_idx]

    candidate_score_model = XGBRegressor(
        n_estimators=150,
        max_depth=4,
        learning_rate=0.07,
        subsample=0.9,
        colsample_bytree=0.9,
        objective="reg:squarederror",
        random_state=42
    )
    candidate_score_model.fit(x_train, y_train_score)

    trained = {
        "score": True,
        "pass": False,
        "risk": False
    }
    candidate_pass_model = None
    candidate_risk_model = None

    pass_default = 1 if np.mean(y_pass) >= 0.5 else 0
    if len(set(y_train_pass.tolist())) >= 2:
        candidate_pass_model = XGBClassifier(
            n_estimators=120,
            max_depth=4,
            learning_rate=0.08,
            subsample=0.9,
            colsample_bytree=0.9,
            objective="binary:logistic",
            random_state=42
        )
        candidate_pass_model.fit(x_train, y_train_pass)
        trained["pass"] = True

    risk_default = int(round(float(np.mean(y_risk)))) if y_risk else 1
    risk_default = max(0, min(2, risk_default))
    if len(set(y_train_risk.tolist())) >= 2:
        candidate_risk_model = XGBClassifier(
            n_estimators=140,
            max_depth=4,
            learning_rate=0.08,
            subsample=0.9,
            colsample_bytree=0.9,
            objective="multi:softprob",
            num_class=3,
            random_state=42
        )
        candidate_risk_model.fit(x_train, y_train_risk)
        trained["risk"] = True

    def compute_split_metrics(indices: np.ndarray) -> Dict[str, Any]:
        if indices.size == 0:
            return {
                "rows": 0,
                "pass": {"accuracy": None, "precision": None, "recall": None, "f1": None},
                "risk": {"accuracy": None, "precision": None, "recall": None, "f1": None},
                "score": {"mae": None, "rmse": None}
            }
        x_part = x_np[indices]
        y_part_score = y_score_np[indices]
        y_part_pass = y_pass_np[indices]
        y_part_risk = y_risk_np[indices]

        score_pred = candidate_score_model.predict(x_part)
        score_metrics = _regression_metrics(y_part_score, score_pred)

        if candidate_pass_model is not None:
            pass_pred = candidate_pass_model.predict(x_part)
            pass_metrics = _classification_metrics(y_part_pass, pass_pred, average="binary")
        else:
            pass_metrics = _classification_metrics(y_part_pass, np.full(y_part_pass.shape, pass_default), average="binary")

        if candidate_risk_model is not None:
            risk_pred = candidate_risk_model.predict(x_part)
            risk_metrics = _classification_metrics(y_part_risk, risk_pred.astype(int), average="macro")
        else:
            risk_metrics = _classification_metrics(y_part_risk, np.full(y_part_risk.shape, risk_default), average="macro")

        return {
            "rows": int(indices.size),
            "pass": pass_metrics,
            "risk": risk_metrics,
            "score": score_metrics
        }

    metrics_by_split = {
        "train": compute_split_metrics(train_idx),
        "validation": compute_split_metrics(valid_idx),
        "test": compute_split_metrics(test_idx)
    }

    candidate_test_score = _overall_training_score(metrics_by_split["test"])
    previous_test_score = _to_float((_training_meta.get("metrics") or {}).get("test_overall_score"), -1.0)
    model_replaced = previous_test_score < 0 or candidate_test_score >= previous_test_score

    if model_replaced:
        candidate_score_model.save_model(str(TRAINING_SCORE_MODEL_PATH))
        _training_score_model = candidate_score_model
        if candidate_pass_model is not None:
            candidate_pass_model.save_model(str(TRAINING_PASS_MODEL_PATH))
            _training_pass_model = candidate_pass_model
        if candidate_risk_model is not None:
            candidate_risk_model.save_model(str(TRAINING_RISK_MODEL_PATH))
            _training_risk_model = candidate_risk_model

    top_features = _model_top_importances(candidate_score_model, TRAINING_FEATURE_NAMES, top_k=8)

    summary_payload = {
        "rows_before_clean": len(input_records),
        "rows_after_clean": len(records),
        "train_rows": int(train_idx.size),
        "validation_rows": int(valid_idx.size),
        "test_rows": int(test_idx.size),
        "trained": trained,
        "model_replaced": model_replaced,
        "candidate_overall_score": candidate_test_score,
        "current_overall_score": candidate_test_score if model_replaced else previous_test_score,
        "top_features": top_features
    }

    metrics_payload = {
        "splits": metrics_by_split,
        "test_overall_score": candidate_test_score,
        "previous_test_overall_score": previous_test_score if previous_test_score >= 0 else None
    }

    _training_meta = {
        "trained_at": datetime.utcnow().isoformat(),
        "rows": len(records),
        "feature_names": TRAINING_FEATURE_NAMES,
        "defaults": {
            "score": round(float(np.mean(y_score)), 2) if y_score else 60.0,
            "pass": pass_default,
            "risk": risk_default
        },
        "trained": trained,
        "version": datetime.utcnow().strftime("trn_v%Y%m%d%H%M%S"),
        "summary": summary_payload,
        "metrics": metrics_payload
    }
    if model_replaced:
        with TRAINING_META_PATH.open("w", encoding="utf-8") as f:
            json.dump(_training_meta, f, ensure_ascii=False, indent=2)

    registry_entry = append_training_model_registry(summary_payload, metrics_payload, model_replaced)

    return {
        "status": "ok",
        "summary": {
            "rows": len(records),
            "trained": trained,
            "model_replaced": model_replaced,
            "rows_before_clean": len(input_records),
            "rows_after_clean": len(records),
            "splits": {
                "train": int(train_idx.size),
                "validation": int(valid_idx.size),
                "test": int(test_idx.size)
            },
            "metrics": metrics_by_split,
            "overall_score": {
                "candidate": candidate_test_score,
                "previous": previous_test_score if previous_test_score >= 0 else None
            },
            "top_features": top_features,
            "artifacts": {
                "training_pass_model": str(TRAINING_PASS_MODEL_PATH),
                "training_score_model": str(TRAINING_SCORE_MODEL_PATH),
                "training_risk_model": str(TRAINING_RISK_MODEL_PATH),
                "training_meta": str(TRAINING_META_PATH),
                "training_registry": str(TRAINING_MODEL_REGISTRY_PATH)
            }
        },
        "registry_entry": registry_entry
    }


@app.post("/training/evaluate")
def training_evaluate(payload: TrainingEvaluateRequest):
    load_models_if_available()

    records = [cleaned for item in (payload.records or []) if (cleaned := _clean_training_record(item, require_labels=True)) is not None]
    if not records:
        raise HTTPException(status_code=400, detail="Không có records hợp lệ để evaluate")

    x_rows: List[list[float]] = []
    y_pass: List[int] = []
    y_score: List[float] = []
    y_risk: List[int] = []

    for item in records:
        row = _training_feature_row(item)
        score = _derive_actual_score(item)
        x_rows.append(row)
        y_score.append(score)
        y_pass.append(_derive_actual_pass(item, score))
        y_risk.append(_derive_actual_risk(item, score))

    x_np = np.array(x_rows, dtype=float)
    metrics: Dict[str, Any] = {
        "rows": len(records),
        "pass_accuracy": None,
        "pass_precision": None,
        "pass_recall": None,
        "pass_f1": None,
        "score_mae": None,
        "score_rmse": None,
        "risk_accuracy": None,
        "risk_precision": None,
        "risk_recall": None,
        "risk_f1": None,
        "note": "OK"
    }

    if _training_pass_model is not None and len(set(y_pass)) >= 1:
        pass_pred = _training_pass_model.predict(x_np)
        pass_true_np = np.array(y_pass, dtype=int)
        metrics["pass_accuracy"] = round(float(accuracy_score(pass_true_np, pass_pred)), 4)
        metrics["pass_precision"] = round(float(precision_score(pass_true_np, pass_pred, average="binary", zero_division=0)), 4)
        metrics["pass_recall"] = round(float(recall_score(pass_true_np, pass_pred, average="binary", zero_division=0)), 4)
        metrics["pass_f1"] = round(float(f1_score(pass_true_np, pass_pred, average="binary", zero_division=0)), 4)

    if _training_score_model is not None:
        score_pred = _training_score_model.predict(x_np)
        metrics["score_mae"] = round(float(mean_absolute_error(np.array(y_score, dtype=float), score_pred)), 4)
        metrics["score_rmse"] = round(float(mean_squared_error(np.array(y_score, dtype=float), score_pred) ** 0.5), 4)

    if _training_risk_model is not None and len(set(y_risk)) >= 1:
        risk_pred = _training_risk_model.predict(x_np)
        risk_true_np = np.array(y_risk, dtype=int)
        metrics["risk_accuracy"] = round(float(accuracy_score(risk_true_np, risk_pred)), 4)
        metrics["risk_precision"] = round(float(precision_score(risk_true_np, risk_pred, average="macro", zero_division=0)), 4)
        metrics["risk_recall"] = round(float(recall_score(risk_true_np, risk_pred, average="macro", zero_division=0)), 4)
        metrics["risk_f1"] = round(float(f1_score(risk_true_np, risk_pred, average="macro", zero_division=0)), 4)

    if _training_pass_model is None and _training_score_model is None and _training_risk_model is None:
        metrics["note"] = "Chưa có model training được train"

    return {
        "status": "ok",
        "metrics": metrics
    }


@app.get("/training/model-dashboard")
def training_model_dashboard():
    load_models_if_available()

    registry = read_training_model_registry()
    latest = registry.get("latest", {})
    metrics = ((_training_meta.get("metrics") or {}).get("splits") or {})

    return {
        "status": "ok",
        "current": {
            "version": _training_meta.get("version") or latest.get("version"),
            "trained_at": _training_meta.get("trained_at") or latest.get("trained_at"),
            "rows": _training_meta.get("rows"),
            "summary": _training_meta.get("summary") or latest.get("summary"),
            "metrics": metrics,
            "overall_score": (_training_meta.get("metrics") or {}).get("test_overall_score")
        },
        "top_features": {
            "score": _model_top_importances(_training_score_model, TRAINING_FEATURE_NAMES, top_k=8) if _training_score_model is not None else [],
            "pass": _model_top_importances(_training_pass_model, TRAINING_FEATURE_NAMES, top_k=8) if _training_pass_model is not None else [],
            "risk": _model_top_importances(_training_risk_model, TRAINING_FEATURE_NAMES, top_k=8) if _training_risk_model is not None else []
        },
        "history": list(reversed((registry.get("versions") or [])[-10:]))
    }


@app.post("/model/train")
def train_models(payload: TrainModelsRequest):
    summary = train_and_save_models(use_backend_snapshot=payload.use_backend_snapshot)
    registry = read_model_registry()
    return {
        "status": "ok",
        "message": "Đã huấn luyện và lưu model.",
        "summary": summary,
        "latest_version": registry.get("latest", {}).get("version"),
        "artifacts": {
            "usage_model": str(USAGE_MODEL_PATH),
            "maintenance_model": str(MAINT_MODEL_PATH),
            "predictive_model": str(PREDICTIVE_MODEL_PATH),
            "replacement_model": str(REPLACEMENT_MODEL_PATH),
            "usage_meta": str(USAGE_META_PATH)
        }
    }


@app.get("/model/status")
def model_status():
    load_models_if_available()
    registry = read_model_registry()
    latest = registry.get("latest", {})
    return {
        "status": "ok",
        "loaded": {
            "usage": _usage_model is not None,
            "maintenance": _maintenance_model is not None,
            "predictive": _predictive_model is not None,
            "replacement": _replacement_model is not None,
            "training_pass": _training_pass_model is not None,
            "training_score": _training_score_model is not None,
            "training_risk": _training_risk_model is not None
        },
        "files": {
            "usage_model": file_info(USAGE_MODEL_PATH),
            "maintenance_model": file_info(MAINT_MODEL_PATH),
            "predictive_model": file_info(PREDICTIVE_MODEL_PATH),
            "replacement_model": file_info(REPLACEMENT_MODEL_PATH),
            "usage_meta": file_info(USAGE_META_PATH),
            "training_pass_model": file_info(TRAINING_PASS_MODEL_PATH),
            "training_score_model": file_info(TRAINING_SCORE_MODEL_PATH),
            "training_risk_model": file_info(TRAINING_RISK_MODEL_PATH),
            "training_meta": file_info(TRAINING_META_PATH),
            "model_registry": file_info(MODEL_REGISTRY_PATH)
        },
        "latest_version": latest.get("version"),
        "latest_trained_at": latest.get("trained_at"),
        "latest_summary": latest.get("summary")
    }


@app.get("/model/feature-importance")
def feature_importance(model: str = "usage"):
    return model_feature_importance(model)


@app.get("/model/evaluate")
def evaluate_models() -> EvaluateModelsResponse:
    usage_logs = [UsageLog(**row) for row in load_json("usage_logs.json")]
    training_schedule = [TrainingSchedule(**row) for row in load_json("training_schedule.json")]
    snapshot = load_backend_snapshot()
    usage_logs.extend(synthesize_usage_logs_from_backend(snapshot))

    x_rows: List[list[float]] = []
    y_vals: List[float] = []
    usage_by_equipment: Dict[str, List[UsageLog]] = {}
    for row in usage_logs:
        usage_by_equipment.setdefault(row.equipment_id, []).append(row)

    for equipment_id, rows in usage_by_equipment.items():
        x, y, _, _, _meta = build_usage_training_rows(rows, training_schedule, EquipmentPayload(equipment_id=equipment_id, condition_score=80))
        x_rows.extend(x)
        y_vals.extend(y)

    usage_metrics = {
        "rows": len(x_rows),
        "mae": None,
        "rmse": None,
        "note": "Không đủ dữ liệu đánh giá" if len(x_rows) < 10 else "OK"
    }
    if len(x_rows) >= 10:
        split = max(1, int(len(x_rows) * 0.8))
        x_train = np.array(x_rows[:split], dtype=float)
        y_train = np.array(y_vals[:split], dtype=float)
        x_test = np.array(x_rows[split:], dtype=float)
        y_test = np.array(y_vals[split:], dtype=float)

        model = XGBRegressor(
            n_estimators=120,
            max_depth=4,
            learning_rate=0.08,
            subsample=0.9,
            colsample_bytree=0.9,
            objective="reg:squarederror",
            random_state=42
        )
        model.fit(x_train, y_train)
        pred = model.predict(x_test)
        usage_metrics["mae"] = round(float(mean_absolute_error(y_test, pred)), 4)
        usage_metrics["rmse"] = round(float(mean_squared_error(y_test, pred) ** 0.5), 4)

    maintenance_rows = []
    maintenance_labels = []
    now = datetime.utcnow()
    maintenance_logs = [MaintenanceLog(**row) for row in load_json("maintenance_logs.json")]
    for row in snapshot.get("maintenanceRecords", []):
        equipment_id = str(row.get("equipment_id") or "").strip()
        m_date = row.get("maintenance_date")
        if equipment_id and m_date:
            maintenance_logs.append(MaintenanceLog(
                equipment_id=equipment_id,
                maintenance_date=str(m_date),
                type="backend",
                status_after="ok"
            ))
    maint_by_eq: Dict[str, List[datetime]] = {}
    for row in maintenance_logs:
        maint_by_eq.setdefault(row.equipment_id, []).append(parse_date(row.maintenance_date))

    for equipment_id, rows in usage_by_equipment.items():
        values = [float(x.usage_count or 0) for x in sorted(rows, key=lambda it: parse_date(it.date))]
        if not values:
            continue
        latest_usage = values[-1]
        max_usage = max(1.0, max(values))
        ratio = latest_usage / max_usage
        dates = sorted(maint_by_eq.get(equipment_id, []))
        days_since = float((now - dates[-1]).days) if dates else 45.0
        for delta in (0.85, 1.0, 1.15):
            d = days_since * delta
            label = 0 if ratio < 0.65 and d <= 45 else 1 if ratio < 0.85 and d <= 75 else 2
            maintenance_rows.append([latest_usage, ratio, d])
            maintenance_labels.append(label)

    maintenance_metrics = {
        "rows": len(maintenance_rows),
        "accuracy": None,
        "note": "Không đủ dữ liệu đánh giá" if len(maintenance_rows) < 6 else "OK"
    }
    unique_labels = len(set(maintenance_labels))
    if len(maintenance_rows) >= 6 and unique_labels < 2:
        maintenance_metrics["accuracy"] = 1.0
        maintenance_metrics["note"] = "OK (single-class baseline)"
    elif len(maintenance_rows) >= 6 and unique_labels >= 2:
        split = max(1, int(len(maintenance_rows) * 0.8))
        x_train = np.array(maintenance_rows[:split], dtype=float)
        y_train = np.array(maintenance_labels[:split], dtype=int)
        x_test = np.array(maintenance_rows[split:], dtype=float)
        y_test = np.array(maintenance_labels[split:], dtype=int)
        cls = XGBClassifier(
            n_estimators=90,
            max_depth=3,
            learning_rate=0.1,
            subsample=0.9,
            colsample_bytree=0.9,
            objective="multi:softmax",
            num_class=3,
            random_state=42
        )
        cls.fit(x_train, y_train)
        if len(y_test) == 0:
            y_pred = cls.predict(np.array(maintenance_rows, dtype=float))
            maintenance_metrics["accuracy"] = round(float(accuracy_score(np.array(maintenance_labels, dtype=int), y_pred)), 4)
            maintenance_metrics["note"] = "OK (evaluated on full set)"
        else:
            y_pred = cls.predict(x_test)
            maintenance_metrics["accuracy"] = round(float(accuracy_score(y_test, y_pred)), 4)

    return EvaluateModelsResponse(usage_metrics=usage_metrics, maintenance_metrics=maintenance_metrics)


# ---------------------------------------------------------------------------
# Module 3: Inventory optimization (formula)
# ---------------------------------------------------------------------------
@app.post("/inventory/optimize")
def inventory_optimize(payload: InventoryOptimizationRequest):
    days_left = payload.current_stock / max(payload.avg_daily_usage, 0.01)
    status = "OK"
    if days_left < payload.lead_time:
        status = "LOW"
    suggested_order = payload.avg_daily_usage * payload.lead_time * 1.2
    safety_stock = payload.avg_daily_usage * max(3, payload.lead_time * 0.4)
    reorder_point = (payload.avg_daily_usage * payload.lead_time) + safety_stock
    stockout_risk = min(0.99, max(0.01, 1.0 - (days_left / max(payload.lead_time, 1))))
    priority_class = "dung_nhanh" if days_left <= 10 else "vat_tu_thiet_yeu" if days_left <= 25 else "dung_cham"

    return {
        "days_left": round(days_left, 2),
        "status": status,
        "suggested_order": round(suggested_order),
        "safety_stock": round(safety_stock, 2),
        "reorder_point": round(reorder_point, 2),
        "stockout_risk": round(stockout_risk, 4),
        "priority_class": priority_class
    }


# ---------------------------------------------------------------------------
# Module 4: Procurement optimization (greedy by priority)
# ---------------------------------------------------------------------------
@app.post("/procurement/optimize")
def procurement_optimize(payload: ProcurementOptimizationRequest):
    budget = payload.budget
    plan = []
    for item in sorted(payload.items, key=lambda x: x.priority):
        if item.price <= 0:
            continue
        max_qty = int(budget // item.price)
        if max_qty <= 0:
            continue
        plan.append({"name": item.name, "quantity": max_qty})
        budget -= max_qty * item.price

    return {"purchase_plan": plan, "remaining_budget": budget}


@app.get("/health")
def health():
    return {"status": "ok", "time": datetime.utcnow().isoformat()}


if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8001, reload=False)
