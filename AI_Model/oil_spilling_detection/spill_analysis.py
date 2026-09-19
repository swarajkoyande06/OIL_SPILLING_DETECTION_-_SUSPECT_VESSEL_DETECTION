import numpy as np
import rasterio

from scipy import ndimage


# ============================================================
# CONFIGURATION
# ============================================================

PREDICTION_PATH = "oil_spill_prediction.tif"

# Ignore very small isolated detections.
# We will adjust this later after seeing real results.
MIN_REGION_PIXELS = 100


# ============================================================
# LOAD PREDICTION MASK
# ============================================================

def load_prediction(path):

    with rasterio.open(path) as src:

        mask = src.read(1)

        transform = src.transform
        crs = src.crs
        bounds = src.bounds

        width = src.width
        height = src.height

    return (
        mask,
        transform,
        crs,
        bounds,
        width,
        height
    )


# ============================================================
# CONNECTED COMPONENT ANALYSIS
# ============================================================

def find_regions(mask):

    # Make sure the mask is binary
    binary_mask = mask > 0

    # 8-connected neighbourhood
    structure = np.ones(
        (3, 3),
        dtype=np.uint8
    )

    labeled_mask, number_of_regions = (
        ndimage.label(
            binary_mask,
            structure=structure
        )
    )

    print(
        "Initial connected regions:",
        number_of_regions
    )

    regions = []

    for region_id in range(
        1,
        number_of_regions + 1
    ):

        pixels = np.sum(
            labeled_mask == region_id
        )

        if pixels < MIN_REGION_PIXELS:
            continue

        y_indices, x_indices = np.where(
            labeled_mask == region_id
        )

        regions.append({

            "region_id":
                region_id,

            "pixels":
                int(pixels),

            "min_x":
                int(x_indices.min()),

            "max_x":
                int(x_indices.max()),

            "min_y":
                int(y_indices.min()),

            "max_y":
                int(y_indices.max())
        })

    # Largest regions first
    regions.sort(
        key=lambda r: r["pixels"],
        reverse=True
    )

    return (
        labeled_mask,
        regions
    )


# ============================================================
# PIXEL → GEOGRAPHIC COORDINATES
# ============================================================

def pixel_to_geo(
    x,
    y,
    transform
):

    longitude, latitude = (
        transform * (x, y)
    )

    return (
        longitude,
        latitude
    )


# ============================================================
# ANALYZE REGION
# ============================================================

def analyze_region(
    region,
    transform,
    total_pixels
):

    min_x = region["min_x"]
    max_x = region["max_x"]

    min_y = region["min_y"]
    max_y = region["max_y"]

    # --------------------------------------------------------
    # REGION CENTER
    # --------------------------------------------------------

    center_x = (
        min_x + max_x
    ) / 2

    center_y = (
        min_y + max_y
    ) / 2

    center_lon, center_lat = (
        pixel_to_geo(
            center_x,
            center_y,
            transform
        )
    )

    # --------------------------------------------------------
    # BOUNDING BOX
    # --------------------------------------------------------

    top_left_lon, top_left_lat = (
        pixel_to_geo(
            min_x,
            min_y,
            transform
        )
    )

    bottom_right_lon, bottom_right_lat = (
        pixel_to_geo(
            max_x + 1,
            max_y + 1,
            transform
        )
    )

    # --------------------------------------------------------
    # PIXEL AREA
    # --------------------------------------------------------

    # Approximate conversion:
    #
    # 1 degree latitude ≈ 111.32 km
    #
    # Longitude distance depends on latitude:
    #
    # 1 degree longitude ≈
    # 111.32 × cos(latitude) km

    lat_km_per_degree = 111.32

    lon_km_per_degree = (
        111.32 *
        np.cos(
            np.radians(center_lat)
        )
    )

    pixel_width_km = (
        abs(transform.a) *
        lon_km_per_degree
    )

    pixel_height_km = (
        abs(transform.e) *
        lat_km_per_degree
    )

    pixel_area_km2 = (
        pixel_width_km *
        pixel_height_km
    )

    region_area_km2 = (
        region["pixels"] *
        pixel_area_km2
    )

    # --------------------------------------------------------
    # SCENE PERCENTAGE
    # --------------------------------------------------------

    percentage = (
        region["pixels"] /
        total_pixels
    ) * 100

    # --------------------------------------------------------
    # RESULT
    # --------------------------------------------------------

    return {

        "region_id":
            region["region_id"],

        "pixels":
            region["pixels"],

        "area_km2":
            region_area_km2,

        "percentage_of_scene":
            percentage,

        "center": {

            "latitude":
                center_lat,

            "longitude":
                center_lon
        },

        "bounding_box": {

            "left":
                top_left_lon,

            "right":
                bottom_right_lon,

            "top":
                top_left_lat,

            "bottom":
                bottom_right_lat
        }
    }


# ============================================================
# MAIN ANALYSIS
# ============================================================

def analyze_spill(
    prediction_path=PREDICTION_PATH
):

    (
        mask,
        transform,
        crs,
        bounds,
        width,
        height
    ) = load_prediction(
        prediction_path
    )

    print(
        "Prediction shape:",
        mask.shape
    )

    print(
        "CRS:",
        crs
    )

    print(
        "Prediction values:",
        np.unique(mask)
    )

    total_pixels = mask.size

    oil_pixels = int(
        np.sum(mask > 0)
    )

    oil_percentage = (
        oil_pixels /
        total_pixels
    ) * 100

    print()
    print(
        "Total pixels:",
        total_pixels
    )

    print(
        "Oil pixels:",
        oil_pixels
    )

    print(
        f"Oil percentage: "
        f"{oil_percentage:.2f}%"
    )

    # Find connected regions
    (
        labeled_mask,
        regions
    ) = find_regions(mask)

    print()
    print(
        "Regions after filtering:",
        len(regions)
    )

    # Analyze regions
    analyzed_regions = []

    for index, region in enumerate(regions, start=1):
        result = analyze_region(
            region,
            transform,
            total_pixels
        )
        result["region_id"] = index
        analyzed_regions.append(
            result
        )

    return {

        "oil_pixels":
            oil_pixels,

        "oil_percentage":
            oil_percentage,

        "total_pixels":
            total_pixels,

        "scene_width":
            width,

        "scene_height":
            height,

        "crs":
            str(crs),

        "regions":
            analyzed_regions
    }


# ============================================================
# TEST
# ============================================================

if __name__ == "__main__":

    result = analyze_spill()

    print()
    print(
        "======================================"
    )

    print(
        "       SPILL REGION ANALYSIS"
    )

    print(
        "======================================"
    )

    print(
        f"Total oil: "
        f"{result['oil_percentage']:.2f}%"
    )

    print(
        f"Detected regions: "
        f"{len(result['regions'])}"
    )

    print()

    for i, region in enumerate(
        result["regions"],
        start=1
    ):

        print(
            f"----- REGION {i} -----"
        )

        print(
            "Pixels:",
            region["pixels"]
        )

        print(
            f"Area: "
            f"{region['area_km2']:.4f} km²"
        )

        print(
            f"Scene percentage: "
            f"{region['percentage_of_scene']:.4f}%"
        )

        print(
            "Center:",
            f"{region['center']['latitude']:.6f}, "
            f"{region['center']['longitude']:.6f}"
        )

        bbox = region[
            "bounding_box"
        ]

        print(
            "Bounding box:"
        )

        print(
            f"  Left:   {bbox['left']:.6f}"
        )

        print(
            f"  Right:  {bbox['right']:.6f}"
        )

        print(
            f"  Bottom: {bbox['bottom']:.6f}"
        )

        print(
            f"  Top:    {bbox['top']:.6f}"
        )

        print()