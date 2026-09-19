from fastapi import FastAPI
from spill_analysis import analyze_spill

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


@app.get("/api/ai/result")
def get_ai_result():
    return analyze_spill()