import os
import json
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import torch
import rasterio

from model import UNet


# ============================================================
# CONFIGURATION
# ============================================================

MODEL_PATH = "weights/best_unet_oil_spill.pth"
PATCH_SIZE = 256
THRESHOLD = 0.5

# Every detection gets its own folder.
OUTPUT_ROOT = Path("api_outputs/detections")


# ============================================================
# LOAD MODEL
# ============================================================

def load_model():

    device = torch.device(
        "cuda" if torch.cuda.is_available() else "cpu"
    )

    model = UNet(
        in_channels=2,
        out_channels=1
    )

    checkpoint = torch.load(
        MODEL_PATH,
        map_location=device
    )

    model.load_state_dict(
        checkpoint["model_state_dict"]
    )

    model.to(device)
    model.eval()

    print("Model loaded successfully")
    print("Device:", device)

    return model, device


# ============================================================
# READ SENTINEL-1 IMAGE
# ============================================================

def read_image(image_path):

    with rasterio.open(image_path) as src:

        image = src.read().astype(np.float32)

        profile = src.profile.copy()
        transform = src.transform
        crs = src.crs

        width = src.width
        height = src.height

        bounds = src.bounds

        # Preserve source metadata for later use.
        tags = src.tags()

    print("Image shape:", image.shape)

    if image.shape[0] != 2:
        raise ValueError(
            f"Expected 2 bands (VV + VH), "
            f"but found {image.shape[0]}"
        )

    return (
        image,
        profile,
        transform,
        crs,
        width,
        height,
        bounds,
        tags
    )


# ============================================================
# NORMALIZE PATCH
# ============================================================

def normalize_patch(patch):

    patch = patch.copy()

    for c in range(patch.shape[0]):

        mean = patch[c].mean()
        std = patch[c].std()

        patch[c] = (
            patch[c] - mean
        ) / (std + 1e-8)

    return patch


# ============================================================
# CREATE PATCHES
# ============================================================

def create_patches(image):

    channels, height, width = image.shape

    patches = []
    positions = []

    for y in range(
        0,
        height - PATCH_SIZE + 1,
        PATCH_SIZE
    ):

        for x in range(
            0,
            width - PATCH_SIZE + 1,
            PATCH_SIZE
        ):

            patch = image[
                :,
                y:y + PATCH_SIZE,
                x:x + PATCH_SIZE
            ]

            patches.append(patch)
            positions.append((y, x))

    print("Total patches:", len(patches))

    return patches, positions


# ============================================================
# RUN U-NET PREDICTION
# ============================================================

def predict_scene(model, device, image):

    channels, height, width = image.shape

    prediction = np.zeros(
        (height, width),
        dtype=np.uint8
    )

    patches, positions = create_patches(image)

    batch_size = 4

    for i in range(
        0,
        len(patches),
        batch_size
    ):

        batch_patches = patches[
            i:i + batch_size
        ]

        normalized = [
            normalize_patch(p)
            for p in batch_patches
        ]

        batch = torch.from_numpy(
            np.stack(normalized)
        ).float().to(device)

        with torch.no_grad():

            output = model(batch)

            probability = torch.sigmoid(
                output
            )

            mask = (
                probability > THRESHOLD
            ).float()

        mask = mask[:, 0].cpu().numpy()

        for j, patch_mask in enumerate(mask):

            y, x = positions[i + j]

            prediction[
                y:y + PATCH_SIZE,
                x:x + PATCH_SIZE
            ] = patch_mask.astype(
                np.uint8
            )

        processed = min(
            i + batch_size,
            len(patches)
        )

        print(
            f"Processed "
            f"{processed}/{len(patches)} patches"
        )

    return prediction


# ============================================================
# CALCULATE OIL STATISTICS
# ============================================================

def calculate_oil_statistics(
    prediction,
    transform
):

    total_pixels = prediction.size

    oil_pixels = int(
        np.sum(prediction == 1)
    )

    oil_percentage = (
        oil_pixels / total_pixels
    ) * 100

    pixel_width = abs(
        transform.a
    )

    pixel_height = abs(
        transform.e
    )

    if pixel_width > 0 and pixel_height > 0:

        oil_area_degrees2 = (
            oil_pixels *
            pixel_width *
            pixel_height
        )

    else:

        oil_area_degrees2 = 0

    return (
        oil_pixels,
        oil_percentage,
        oil_area_degrees2
    )


# ============================================================
# GEOGRAPHIC INFORMATION
# ============================================================

def calculate_geographic_info(
    prediction,
    transform,
    bounds,
    crs
):

    height, width = prediction.shape

    left = bounds.left
    right = bounds.right
    bottom = bounds.bottom
    top = bounds.top

    center_latitude = (
        top + bottom
    ) / 2

    center_longitude = (
        left + right
    ) / 2

    km_per_degree_lat = 111.32

    km_per_degree_lon = (
        111.32 *
        np.cos(
            np.radians(center_latitude)
        )
    )

    width_km = (
        right - left
    ) * km_per_degree_lon

    height_km = (
        top - bottom
    ) * km_per_degree_lat

    scene_area_km2 = (
        width_km *
        height_km
    )

    return {
        "crs": str(crs),
        "left_longitude": left,
        "right_longitude": right,
        "bottom_latitude": bottom,
        "top_latitude": top,
        "center_latitude": center_latitude,
        "center_longitude": center_longitude,
        "width_km": width_km,
        "height_km": height_km,
        "scene_area_km2": scene_area_km2
    }


# ============================================================
# SAVE PREDICTION AS GEOTIFF
# ============================================================

def save_prediction_geotiff(
    prediction,
    reference_profile,
    output_path
):

    profile = reference_profile.copy()

    profile.update(
        dtype=rasterio.uint8,
        count=1,
        compress="lzw",
        nodata=0
    )

    with rasterio.open(
        output_path,
        "w",
        **profile
    ) as dst:

        dst.write(
            prediction.astype(np.uint8),
            1
        )

    print(
        f"Prediction GeoTIFF saved: "
        f"{output_path}"
    )


# ============================================================
# SAVE DETECTION METADATA
# ============================================================

def save_detection_metadata(
    result,
    output_path
):

    with open(
        output_path,
        "w",
        encoding="utf-8"
    ) as f:

        json.dump(
            result,
            f,
            indent=4
        )

    print(
        f"Detection metadata saved: "
        f"{output_path}"
    )


# ============================================================
# MAIN DETECTION FUNCTION
# ============================================================

def detect_oil(image_path):

    if not os.path.exists(image_path):

        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )

    # ========================================================
    # UNIQUE DETECTION ID
    # ========================================================

    detection_id = datetime.now(
        timezone.utc
    ).strftime(
        "%Y%m%d_%H%M%S_%f"
    )

    output_dir = (
        OUTPUT_ROOT / detection_id
    )

    output_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    # ========================================================
    # LOAD MODEL
    # ========================================================

    model, device = load_model()

    # ========================================================
    # READ SENTINEL-1 IMAGE
    # ========================================================

    (
        image,
        profile,
        transform,
        crs,
        width,
        height,
        bounds,
        source_tags
    ) = read_image(
        image_path
    )

    # ========================================================
    # RUN U-NET
    # ========================================================

    prediction = predict_scene(
        model,
        device,
        image
    )

    # ========================================================
    # OIL STATISTICS
    # ========================================================

    (
        oil_pixels,
        oil_percentage,
        oil_area_degrees2
    ) = calculate_oil_statistics(
        prediction,
        transform
    )

    # ========================================================
    # GEOGRAPHIC INFORMATION
    # ========================================================

    geo = calculate_geographic_info(
        prediction,
        transform,
        bounds,
        crs
    )

    # ========================================================
    # ESTIMATE OIL AREA
    # ========================================================

    oil_area_km2 = (
        geo["scene_area_km2"]
        * oil_percentage
        / 100
    )

    oil_detected = (
        oil_pixels > 0
    )

    # ========================================================
    # SAVE PREDICTION MASK
    # ========================================================

    mask_path = (
        output_dir / "prediction.tif"
    )

    save_prediction_geotiff(
        prediction,
        profile,
        str(mask_path)
    )

    # ========================================================
    # PROCESSING TIME
    #
    # This is NOT the satellite acquisition time.
    # ========================================================

    processed_at = (
        datetime.now(
            timezone.utc
        ).isoformat()
    )

    # ========================================================
    # STRUCTURED DETECTION RESULT
    #
    # Used by AIS, forecasting, history and frontend.
    # ========================================================

    result = {

        "detection_id":
            detection_id,

        "oil_detected":
            bool(oil_detected),

        "processed_at":
            processed_at,

        "satellite":
            "Sentinel-1",

        "sensor":
            "SAR",

        "image_width":
            int(width),

        "image_height":
            int(height),

        "oil_percentage":
            float(oil_percentage),

        "oil_pixels":
            int(oil_pixels),

        "scene_area_km2":
            float(
                geo["scene_area_km2"]
            ),

        "oil_area_km2":
            float(
                oil_area_km2
            ),

        "center_latitude":
            float(
                geo["center_latitude"]
            ),

        "center_longitude":
            float(
                geo["center_longitude"]
            ),

        "bounds": {

            "left":
                float(
                    geo["left_longitude"]
                ),

            "right":
                float(
                    geo["right_longitude"]
                ),

            "bottom":
                float(
                    geo["bottom_latitude"]
                ),

            "top":
                float(
                    geo["top_latitude"]
                )
        },

        "crs":
            str(crs),

        "prediction_mask":
            str(mask_path),

        "source_image":
            str(image_path),

        # Keep source TIFF metadata.
        # We can later extract the actual
        # Sentinel-1 acquisition time if available.
        "source_metadata":
            source_tags
    }

    # ========================================================
    # SAVE METADATA JSON
    # ========================================================

    metadata_path = (
        output_dir / "metadata.json"
    )

    save_detection_metadata(
        result,
        metadata_path
    )

    # ========================================================
    # CONSOLE OUTPUT
    # ========================================================

    print()
    print(
        "======================================"
    )
    print(
        "       OIL SPILL DETECTION RESULT"
    )
    print(
        "======================================"
    )

    print(
        "Detection ID:",
        detection_id
    )

    print(
        "Oil detected:",
        oil_detected
    )

    print(
        f"Oil percentage: "
        f"{oil_percentage:.2f}%"
    )

    print(
        "Oil pixels:",
        oil_pixels
    )

    print(
        f"Scene area: "
        f"{geo['scene_area_km2']:.2f} km²"
    )

    print(
        f"Estimated oil area: "
        f"{oil_area_km2:.2f} km²"
    )

    print(
        f"Center: "
        f"{geo['center_latitude']:.6f}, "
        f"{geo['center_longitude']:.6f}"
    )

    print()
    print("Geographic bounds:")

    print(
        f"Left:   "
        f"{geo['left_longitude']:.6f}"
    )

    print(
        f"Right:  "
        f"{geo['right_longitude']:.6f}"
    )

    print(
        f"Bottom: "
        f"{geo['bottom_latitude']:.6f}"
    )

    print(
        f"Top:    "
        f"{geo['top_latitude']:.6f}"
    )

    print()
    print(
        "Prediction mask:",
        mask_path
    )

    print(
        "Metadata:",
        metadata_path
    )

    return result


# ============================================================
# TEST
# ============================================================

if __name__ == "__main__":

    image_path = (
        "oil_dataset/00999.tif"
    )

    result = detect_oil(
        image_path
    )

    print()
    print(
        "Detection completed successfully."
    )
