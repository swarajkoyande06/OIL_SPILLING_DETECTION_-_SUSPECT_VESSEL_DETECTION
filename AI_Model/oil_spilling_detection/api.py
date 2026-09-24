from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.staticfiles import StaticFiles

import os
import shutil
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

from inference import detect_oil


# ============================================================
# FASTAPI
# ============================================================

app = FastAPI(
    title="SIH26143 Oil Spill AI",
    version="1.1"
)


# ============================================================
# DIRECTORIES
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

OUTPUT_DIR = BASE_DIR / "api_outputs"
DETECTIONS_DIR = OUTPUT_DIR / "detections"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
DETECTIONS_DIR.mkdir(parents=True, exist_ok=True)


# ============================================================
# SERVE GENERATED FILES
# ============================================================

app.mount(
    "/api_outputs",
    StaticFiles(directory=str(OUTPUT_DIR)),
    name="api_outputs"
)


# ============================================================
# ROOT
# ============================================================

@app.get("/")
def root():

    return {
        "status": "online",
        "service": "Oil Spill AI",
        "model": "U-Net"
    }


# ============================================================
# NORMALIZE SAR BAND FOR PNG
# ============================================================

def normalize_to_uint8(array):
    """
    Converts a SAR band to an 8-bit image for frontend display.

    Percentile stretching prevents extreme SAR values from
    making the complete image appear almost black.
    """

    array = np.asarray(array, dtype=np.float32)

    valid = array[np.isfinite(array)]

    if valid.size == 0:
        return np.zeros(array.shape, dtype=np.uint8)

    low = np.percentile(valid, 2)
    high = np.percentile(valid, 98)

    if high <= low:
        low = float(valid.min())
        high = float(valid.max())

    if high <= low:
        return np.zeros(array.shape, dtype=np.uint8)

    normalized = (
        (array - low) /
        (high - low)
    )

    normalized = np.clip(
        normalized,
        0,
        1
    )

    return (
        normalized * 255
    ).astype(np.uint8)


# ============================================================
# CREATE FRESH SAR PNG + MASK PNG
# ============================================================

def create_display_images(
    source_tiff,
    prediction_tiff,
    output_dir
):
    """
    Creates fresh PNG files for THIS detection.

    Files:
        sar.png
        mask.png

    They are stored inside the detection's unique folder,
    so old analyses can never be accidentally selected.
    """

    # --------------------------------------------------------
    # Read current SAR image
    # --------------------------------------------------------

    import rasterio

    with rasterio.open(source_tiff) as src:

        sar = src.read()

    if sar.shape[0] < 1:
        raise ValueError(
            "Uploaded TIFF does not contain a readable SAR band."
        )

    # Use VV (band 1) for the frontend display.
    sar_png = normalize_to_uint8(
        sar[0]
    )

    sar_path = output_dir / "sar.png"

    Image.fromarray(
        sar_png,
        mode="L"
    ).save(
        sar_path,
        format="PNG"
    )

    # --------------------------------------------------------
    # Read current AI prediction
    # --------------------------------------------------------

    with rasterio.open(prediction_tiff) as src:

        prediction = src.read(1)

    mask_png = (
        (prediction > 0).astype(np.uint8)
        * 255
    )

    mask_path = output_dir / "mask.png"

    Image.fromarray(
        mask_png,
        mode="L"
    ).save(
        mask_path,
        format="PNG"
    )

    print(
        "Fresh SAR PNG:",
        sar_path
    )

    print(
        "Fresh MASK PNG:",
        mask_path
    )

    return sar_path, mask_path


# ============================================================
# CONVERT PATH TO API URL
# ============================================================

def output_url(path):
    """
    Converts an api_outputs filesystem path into the URL
    served by StaticFiles.
    """

    relative = Path(path).resolve().relative_to(
        OUTPUT_DIR.resolve()
    )

    return (
        "/api_outputs/"
        + relative.as_posix()
    )


# ============================================================
# PREDICTION
# ============================================================

@app.post("/api/ai/predict")
async def predict_oil_spill(
    file: UploadFile = File(...)
):

    # --------------------------------------------------------
    # Check file type
    # --------------------------------------------------------

    if not file.filename.lower().endswith(
        (".tif", ".tiff")
    ):

        raise HTTPException(
            status_code=400,
            detail="Only TIFF files are supported."
        )

    # --------------------------------------------------------
    # Temporary directory
    # --------------------------------------------------------

    temp_dir = Path(
        tempfile.mkdtemp()
    )

    input_path = (
        temp_dir / file.filename
    )

    try:

        # ----------------------------------------------------
        # Save uploaded TIFF
        # ----------------------------------------------------

        with open(
            input_path,
            "wb"
        ) as buffer:

            shutil.copyfileobj(
                file.file,
                buffer
            )

        print()
        print(
            "======================================"
        )
        print(
            "NEW OIL SPILL ANALYSIS"
        )
        print(
            "======================================"
        )

        print(
            "Uploaded file:",
            file.filename
        )

        # ----------------------------------------------------
        # Run U-Net
        #
        # inference.py creates:
        #
        # api_outputs/detections/<ID>/
        #     prediction.tif
        #     metadata.json
        # ----------------------------------------------------

        result = detect_oil(
            str(input_path)
        )

        detection_id = result.get(
            "detection_id"
        )

        prediction_tiff = result.get(
            "prediction_mask"
        )

        if not detection_id:
            raise HTTPException(
                status_code=500,
                detail=(
                    "Inference completed but no "
                    "detection_id was returned."
                )
            )

        if not prediction_tiff:
            raise HTTPException(
                status_code=500,
                detail=(
                    "Inference completed but no "
                    "prediction mask path was returned."
                )
            )

        prediction_tiff = Path(
            prediction_tiff
        ).resolve()

        detection_dir = (
            DETECTIONS_DIR / detection_id
        )

        detection_dir.mkdir(
            parents=True,
            exist_ok=True
        )

        # ----------------------------------------------------
        # IMPORTANT:
        #
        # Generate NEW PNGs from the current uploaded TIFF
        # and CURRENT prediction.
        #
        # No glob().
        # No "latest old PNG".
        # ----------------------------------------------------

        sar_path, mask_path = (
            create_display_images(
                source_tiff=input_path,
                prediction_tiff=prediction_tiff,
                output_dir=detection_dir
            )
        )

        # ----------------------------------------------------
        # Remove NumPy / internal filesystem values from
        # frontend JSON.
        # ----------------------------------------------------

        result.pop(
            "prediction_mask",
            None
        )

        result.pop(
            "source_image",
            None
        )

        # ----------------------------------------------------
        # Add current detection URLs
        # ----------------------------------------------------

        result["sar_image_url"] = output_url(
            sar_path
        )

        result["prediction_mask_url"] = output_url(
            mask_path
        )

        # Useful for AIS / history / debugging.
        result["prediction_tiff_url"] = output_url(
            prediction_tiff
        )

        result["metadata_url"] = (
            f"/api_outputs/detections/"
            f"{detection_id}/metadata.json"
        )

        result["detection_directory"] = (
            f"/api_outputs/detections/"
            f"{detection_id}/"
        )

        # ----------------------------------------------------
        # Debug
        # ----------------------------------------------------

        print()
        print(
            "Detection ID:",
            detection_id
        )

        print(
            "SAR image:",
            result["sar_image_url"]
        )

        print(
            "Prediction mask:",
            result["prediction_mask_url"]
        )

        print(
            "Prediction TIFF:",
            result["prediction_tiff_url"]
        )

        print(
            "Metadata:",
            result["metadata_url"]
        )

        print(
            "======================================"
        )

        return result

    except HTTPException:
        raise

    except Exception as exc:

        print(
            "Prediction API error:",
            repr(exc)
        )

        raise HTTPException(
            status_code=500,
            detail=str(exc)
        )

    finally:

        shutil.rmtree(
            temp_dir,
            ignore_errors=True
        )


# ============================================================
# LATEST DETECTION
# ============================================================

@app.get("/api/spills/latest")
def latest_spill():

    folders = [
        p for p in DETECTIONS_DIR.iterdir()
        if p.is_dir()
    ]

    if not folders:
        return {
            "found": False,
            "message": "No oil spill detections yet."
        }

    latest = max(
        folders,
        key=lambda p: p.stat().st_mtime
    )

    metadata_path = (
        latest / "metadata.json"
    )

    if not metadata_path.exists():
        return {
            "found": False,
            "message": "Latest detection has no metadata."
        }

    import json

    with open(
        metadata_path,
        "r",
        encoding="utf-8"
    ) as f:

        result = json.load(f)

    detection_id = result["detection_id"]

    result["sar_image_url"] = (
        f"/api_outputs/detections/"
        f"{detection_id}/sar.png"
    )

    result["prediction_mask_url"] = (
        f"/api_outputs/detections/"
        f"{detection_id}/mask.png"
    )

    result["prediction_tiff_url"] = (
        f"/api_outputs/detections/"
        f"{detection_id}/prediction.tif"
    )

    result["metadata_url"] = (
        f"/api_outputs/detections/"
        f"{detection_id}/metadata.json"
    )

    return result


# ============================================================
# SPILL HISTORY
# ============================================================

@app.get("/api/spills/history")
def spill_history():

    import json

    detections = []

    folders = [
        p for p in DETECTIONS_DIR.iterdir()
        if p.is_dir()
    ]

    folders.sort(
        key=lambda p: p.stat().st_mtime,
        reverse=True
    )

    for folder in folders:

        metadata_path = (
            folder / "metadata.json"
        )

        if not metadata_path.exists():
            continue

        try:

            with open(
                metadata_path,
                "r",
                encoding="utf-8"
            ) as f:

                item = json.load(f)

            detection_id = item.get(
                "detection_id",
                folder.name
            )

            # Keep history response compact.
            detections.append({
                "detection_id": detection_id,
                "oil_detected": item.get(
                    "oil_detected",
                    False
                ),
                "processed_at": item.get(
                    "processed_at"
                ),
                "satellite": item.get(
                    "satellite"
                ),
                "oil_percentage": item.get(
                    "oil_percentage"
                ),
                "oil_area_km2": item.get(
                    "oil_area_km2"
                ),
                "center_latitude": item.get(
                    "center_latitude"
                ),
                "center_longitude": item.get(
                    "center_longitude"
                ),
                "sar_image_url": (
                    f"/api_outputs/detections/"
                    f"{detection_id}/sar.png"
                ),
                "prediction_mask_url": (
                    f"/api_outputs/detections/"
                    f"{detection_id}/mask.png"
                )
            })

        except Exception as exc:

            print(
                "Could not read metadata:",
                metadata_path,
                repr(exc)
            )

    return {
        "count": len(detections),
        "detections": detections
    }


# ============================================================
# GET ONE DETECTION
# ============================================================

@app.get("/api/spills/{detection_id}")
def get_spill(
    detection_id: str
):

    import json

    detection_dir = (
        DETECTIONS_DIR / detection_id
    )

    metadata_path = (
        detection_dir / "metadata.json"
    )

    if not metadata_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Detection not found."
        )

    with open(
        metadata_path,
        "r",
        encoding="utf-8"
    ) as f:

        result = json.load(f)

    result["sar_image_url"] = (
        f"/api_outputs/detections/"
        f"{detection_id}/sar.png"
    )

    result["prediction_mask_url"] = (
        f"/api_outputs/detections/"
        f"{detection_id}/mask.png"
    )

    result["prediction_tiff_url"] = (
        f"/api_outputs/detections/"
        f"{detection_id}/prediction.tif"
    )

    result["metadata_url"] = (
        f"/api_outputs/detections/"
        f"{detection_id}/metadata.json"
    )

    return result
