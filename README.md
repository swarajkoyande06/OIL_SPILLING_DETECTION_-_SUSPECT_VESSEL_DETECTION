
# Oil Spill Detection & Suspect Vessel Detection

A web-based project for exploring oil-spill detection from Sentinel-1 SAR imagery, visualizing prediction masks, and supporting vessel/AIS investigation workflows.

The repository contains a React frontend, a Java Spring Boot backend, and a Python-based U-Net inference service. It also includes AIS-related scripts and data folders.

## Project Overview

The application is organized around these components:

- **Oil-spill detection:** accepts a GeoTIFF (`.tif` / `.tiff`) SAR image and sends it through the backend to the AI inference service.
- **AI inference:** uses a U-Net segmentation model configured for two input bands (VV and VH) to generate a binary oil-spill mask.
- **Spill analysis:** analyzes detected mask regions and derives pixel counts, scene coverage, approximate area, geographic center, and bounding boxes.
- **Map visualization:** the frontend uses Leaflet to display geographic imagery and overlays.
- **Copernicus integration:** backend endpoints support searching Sentinel-1 scenes and retrieving product/measurement information through the Copernicus service.
- **AIS and suspect-vessel areas:** the frontend includes navigation/pages for AIS analysis and suspect-vessel investigation. The current AIS and suspect-vessel page components are placeholders, while AIS data scripts are present in `AIS_data/`.

> **Note:** This README describes the code and structure present in this repository. It does not imply that every screen or workflow is fully implemented or production-ready.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite, JavaScript |
| Mapping | Leaflet, React Leaflet, OpenStreetMap tiles |
| Frontend routing / requests | React Router, Axios, Fetch API |
| Backend | Java 21, Spring Boot, Maven |
| AI service | Python, FastAPI, PyTorch, U-Net |
| Geospatial processing | Rasterio, NumPy, Pillow |
| Satellite data | Sentinel-1 SAR / Copernicus service |
| Vessel data | AIS-related scripts and data folders |

## Repository Structure

```text
.
├── AIS_data/
│   ├── raw/                  # Place raw AIS data here
│   ├── processed/            # Place processed AIS data here
│   └── scripts/              # AIS / Global Fishing Watch API scripts
│
├── AI_Model/
│   ├── oil_spilling_detection/
│   │   ├── api.py             # FastAPI inference API
│   │   ├── inference.py       # U-Net inference pipeline
│   │   ├── model.py           # U-Net architecture
│   │   ├── spill_analysis.py  # Connected-region and geospatial analysis
│   │   ├── api_outputs/       # Generated output images and detections
│   │   └── weights/           # Expected model checkpoint location
│   │
│   └── vessel_detection/
│       ├── inference/
│       ├── models/
│       ├── preprocessing/
│       └── vessel_dataset/
│
├── Backend/
│   └── oil-spill-backend/
│       ├── pom.xml
│       └── src/main/java/com/sih/oilspill/
│           ├── controller/
│           ├── model/
│           └── service/
│
├── Frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
│
├── requirements.txt
└── README.md
```

## Prerequisites

Install the following before running the project:

- Node.js and npm
- Java Development Kit (JDK) 21
- Maven (or use the included Maven Wrapper)
- Python 3.10+ recommended
- Git

The AI inference service also requires a compatible PyTorch installation. GPU acceleration is optional; the inference code selects CUDA when available and otherwise uses the CPU.

## Setup and Run

Run each component in a separate terminal.

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd OIL_SPILLING_DETECTION_-_SUSPECT_VESSEL_DETECTION-main
```

Replace `<YOUR_REPOSITORY_URL>` with the actual Git repository URL.

### 2. Start the frontend

```bash
cd Frontend
npm install
npm run dev
```

Vite will print the local development URL in the terminal (typically `http://localhost:5173`).

Other available frontend commands:

```bash
npm run build
npm run lint
npm run preview
```

### 3. Start the Java backend

Open another terminal:

```bash
cd Backend/oil-spill-backend
```

Set the Copernicus credentials as environment variables before starting the application:

**Windows PowerShell**
```powershell
$env:COPERNICUS_CLIENT_ID="your_client_id"
$env:COPERNICUS_CLIENT_SECRET="your_client_secret"
```

**macOS / Linux**
```bash
export COPERNICUS_CLIENT_ID="your_client_id"
export COPERNICUS_CLIENT_SECRET="your_client_secret"
```

Run the backend using the Maven Wrapper:

**Windows**
```powershell
.\mvnw.cmd spring-boot:run
```

**macOS / Linux**
```bash
./mvnw spring-boot:run
```

The backend is configured to run on port `8080` by default.

Health check:

```text
GET http://localhost:8080/api/health
```

### 4. Set up and start the Python AI service

Open another terminal:

```bash
cd AI_Model/oil_spilling_detection
python -m venv .venv
```

Activate the environment:

**Windows PowerShell**
```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux**
```bash
source .venv/bin/activate
```

Install the Python packages required by the AI API and inference pipeline. Install a PyTorch build appropriate for your machine from the official PyTorch installation instructions, then install the remaining packages:

```bash
pip install fastapi uvicorn python-multipart numpy pillow rasterio
```

Start the FastAPI service:

```bash
uvicorn api:app --reload --host 0.0.0.0 --port 8000
```

The AI service root endpoint is:

```text
GET http://localhost:8000/
```

It serves generated files under `/api_outputs/`.

## Model Checkpoint

The inference script expects a trained model checkpoint at:

```text
AI_Model/oil_spilling_detection/weights/best_unet_oil_spill.pth
```

The checkpoint must contain a `model_state_dict` compatible with the U-Net architecture defined in `model.py`.

**The model checkpoint is not included in the repository archive inspected for this README.** Add the trained checkpoint at the expected location before attempting inference. Do not commit large model files or datasets to Git unless the repository's storage policy allows it; consider Git LFS or a documented external download location.

The inference pipeline expects a two-band Sentinel-1 image containing VV and VH bands.

## API Endpoints

The following endpoints are defined in the Spring Boot backend:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Check backend availability |
| `POST` | `/api/ai/predict` | Upload a GeoTIFF for oil-spill prediction |
| `GET` | `/api/ai/latest` | Retrieve the latest stored prediction |
| `GET` | `/api/location/search?q={query}` | Search for a location |
| `GET` | `/api/copernicus/search-scene?lat={lat}&lon={lon}` | Search for a Sentinel-1 scene |
| `GET` | `/api/copernicus/product-nodes?productId={id}` | Retrieve product nodes |
| `GET` | `/api/copernicus/measurement-nodes?productId={id}` | Retrieve measurement nodes |

The Python FastAPI service exposes:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | AI service status |
| `POST` | `/api/ai/predict` | Run oil-spill inference on an uploaded GeoTIFF |
| `GET` | `/api_outputs/...` | Serve generated detection output files |

The Spring Boot service forwards prediction requests to the Python AI service. Keep the service URLs and ports consistent with the frontend and backend configuration.

## Detection Workflow

At a high level, the oil-spill inference pipeline follows these steps:

1. Receive a Sentinel-1 GeoTIFF containing VV and VH bands.
2. Read the raster data and its geospatial metadata.
3. Divide the image into patches of `256 × 256` pixels.
4. Normalize each patch channel.
5. Run the patches through the U-Net model in batches.
6. Apply a probability threshold to produce a binary prediction mask.
7. Reconstruct the scene-level prediction.
8. Save prediction outputs and analyze detected regions.
9. Return results for display by the application.

The spill-analysis module identifies connected regions in the prediction mask and calculates region statistics, including approximate area and geographic bounds.

## Configuration and Important Notes

- The frontend API helper currently uses `http://localhost:8080/api` for the Spring Boot backend.
- The oil-spill detection page also references the Python service at `http://localhost:8000`.
- The backend allows uploaded files up to 500 MB through its multipart configuration.
- Copernicus credentials are read from `COPERNICUS_CLIENT_ID` and `COPERNICUS_CLIENT_SECRET`.
- Do not put API credentials, access tokens, or other secrets directly in source files or commit them to Git.
- OpenStreetMap tiles are used for the map base layer; follow the tile provider's usage policy.
- The AIS raw and processed directories are placeholders in the repository. Add the required datasets and configure any external API credentials separately.
- The vessel-detection directories exist, but a complete vessel-detection model pipeline/checkpoint is not included in the inspected project files.

## Troubleshooting

**AI prediction fails to load the model**
- Confirm that `weights/best_unet_oil_spill.pth` exists in the AI service directory.
- Confirm that the checkpoint contains a compatible `model_state_dict`.
- Check that the installed PyTorch version is compatible with your Python environment.

**The AI service cannot read the uploaded image**
- Confirm that the input is a valid GeoTIFF (`.tif` or `.tiff`).
- Confirm that the raster contains exactly two bands (VV and VH), as required by the inference code.

**The frontend cannot connect to the backend**
- Confirm that Spring Boot is running on port `8080`.
- Check the API base URL in `Frontend/src/services/api.js` and the detection page configuration.

**Copernicus requests fail**
- Confirm that both Copernicus environment variables are set in the same terminal/session used to start Spring Boot.
- Verify that the credentials are valid and that the requested product is accessible.

## Acknowledgements

- Sentinel-1 SAR satellite data
- Copernicus Data Space Ecosystem
- OpenStreetMap contributors
- Open-source libraries and frameworks used in this project
