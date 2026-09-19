import os
import numpy as np
import torch
import rasterio

from model import UNet


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

MODEL_PATH = "weights/best_unet_oil_spill.pth"

PATCH_SIZE = 256
THRESHOLD = 0.5


# --------------------------------------------------
# LOAD MODEL
# --------------------------------------------------

def load_model():

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

    model = UNet(in_channels=2, out_channels=1)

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


# --------------------------------------------------
# READ SENTINEL-1 IMAGE
# --------------------------------------------------

def read_image(image_path):

    with rasterio.open(image_path) as src:

        image = src.read().astype(np.float32)

        profile = src.profile.copy()
        transform = src.transform
        crs = src.crs

    print("Image shape:", image.shape)

    if image.shape[0] != 2:
        raise ValueError(
            f"Expected 2 bands (VV + VH), got {image.shape[0]}"
        )

    return image, profile, transform, crs


# --------------------------------------------------
# NORMALIZE PATCH
# --------------------------------------------------

def normalize_patch(patch):

    patch = patch.copy()

    for c in range(patch.shape[0]):

        mean = patch[c].mean()
        std = patch[c].std()

        patch[c] = (
            patch[c] - mean
        ) / (std + 1e-8)

    return patch


# --------------------------------------------------
# CREATE PATCHES
# --------------------------------------------------

def create_patches(image):

    channels, height, width = image.shape

    patches = []
    positions = []

    for y in range(0, height - PATCH_SIZE + 1, PATCH_SIZE):

        for x in range(0, width - PATCH_SIZE + 1, PATCH_SIZE):

            patch = image[
                :,
                y:y + PATCH_SIZE,
                x:x + PATCH_SIZE
            ]

            patches.append(patch)
            positions.append((y, x))

    print("Total patches:", len(patches))

    return patches, positions


# --------------------------------------------------
# RUN PREDICTION
# --------------------------------------------------

def predict_scene(model, device, image):

    channels, height, width = image.shape

    prediction = np.zeros(
        (height, width),
        dtype=np.uint8
    )

    patches, positions = create_patches(image)

    for i in range(0, len(patches), 4):

        batch_patches = patches[i:i + 4]

        normalized = [
            normalize_patch(p)
            for p in batch_patches
        ]

        batch = torch.from_numpy(
            np.stack(normalized)
        ).float().to(device)

        with torch.no_grad():

            output = model(batch)

            probability = torch.sigmoid(output)

            mask = (
                probability > THRESHOLD
            ).float()

        mask = mask[:, 0].cpu().numpy()

        for j, patch_mask in enumerate(mask):

            y, x = positions[i + j]

            prediction[
                y:y + PATCH_SIZE,
                x:x + PATCH_SIZE
            ] = patch_mask.astype(np.uint8)

        print(
            f"Processed "
            f"{min(i + 4, len(patches))}/{len(patches)} patches"
        )

    return prediction


# --------------------------------------------------
# CALCULATE OIL PERCENTAGE
# --------------------------------------------------

def calculate_oil_percentage(prediction):

    total_pixels = prediction.size

    oil_pixels = np.sum(prediction == 1)

    percentage = (
        oil_pixels / total_pixels
    ) * 100

    return percentage


# --------------------------------------------------
# MAIN
# --------------------------------------------------

if __name__ == "__main__":

    # CHANGE THIS TO YOUR TEST IMAGE
    image_path = "oil_dataset/00999.tif"

    if not os.path.exists(image_path):

        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )

    model, device = load_model()

    image, profile, transform, crs = read_image(
        image_path
    )

    prediction = predict_scene(
        model,
        device,
        image
    )

    oil_percentage = calculate_oil_percentage(
        prediction
    )

    print()
    print("===== OIL SPILL DETECTION =====")
    print("Image:", image_path)
    print("Image size:", image.shape[1:])
    print("Predicted oil percentage:",
          f"{oil_percentage:.2f}%")

    oil_pixels = np.sum(prediction == 1)

    print("Predicted oil pixels:", oil_pixels)