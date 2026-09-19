from fastapi import FastAPI, UploadFile, File
import os
import shutil
import tempfile

from inference import detect_oil


app = FastAPI(
    title="SIH26143 Oil Spill AI",
    version="1.0"
)


@app.get("/")
def root():

    return {
        "status": "online",
        "service": "Oil Spill AI",
        "model": "U-Net"
    }


@app.post("/api/ai/predict")
async def predict_oil_spill(
    file: UploadFile = File(...)
):

    # Check file type
    if not file.filename.lower().endswith(
        (".tif", ".tiff")
    ):
        return {
            "error": "Only TIFF files are supported."
        }

    temp_dir = tempfile.mkdtemp()

    input_path = os.path.join(
        temp_dir,
        file.filename
    )

    try:

        # Save uploaded TIFF
        with open(
            input_path,
            "wb"
        ) as buffer:

            shutil.copyfileobj(
                file.file,
                buffer
            )

        # Run complete U-Net pipeline
        result = detect_oil(
            input_path
        )

        # prediction is a NumPy array and
        # cannot be returned directly as JSON
        result.pop(
            "prediction_mask",
            None
        )

        return result

    finally:

        shutil.rmtree(
            temp_dir,
            ignore_errors=True
        )