import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  MapContainer,
  TileLayer,
  ImageOverlay,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./OilSpillDetection.css";

const NAV_ITEMS = [
  { key: "home", label: "Home", icon: "⌂" },
  { key: "detection", label: "Oil Spill Detection", icon: "◉" },
  { key: "ais", label: "AIS Analysis", icon: "▤" },
  { key: "vessel", label: "Suspect Vessel", icon: "◎" },
  { key: "forecast", label: "Forecast", icon: "≈" },
  { key: "dashboard", label: "Dashboard", icon: "▦" },
];

const REGIONS = {
  mumbai: {
    name: "Mumbai Coastal Region",
    lat: 18.95,
    lon: 72.9,
    radius: 50,
  },

  jnpa: {
    name: "JNPA Port",
    lat: 18.946,
    lon: 72.947,
    radius: 20,
  },

  harbour: {
    name: "Mumbai Harbour",
    lat: 18.9,
    lon: 72.85,
    radius: 30,
  },
};

const AI_API = "http://localhost:8080/api/ai/predict";
const IMAGE_API = "http://localhost:8000";

/* =========================================================
   BACKEND BOUNDS → LEAFLET BOUNDS
========================================================= */

const getLeafletBounds = (result) => {
  if (!result) return null;

  const bounds = result.bounds;

  if (!bounds) {
    return null;
  }

  if (
    Array.isArray(bounds) &&
    bounds.length >= 2 &&
    Array.isArray(bounds[0]) &&
    Array.isArray(bounds[1])
  ) {
    const south = Number(bounds[0][0]);
    const west = Number(bounds[0][1]);
    const north = Number(bounds[1][0]);
    const east = Number(bounds[1][1]);

    if (
      Number.isFinite(south) &&
      Number.isFinite(west) &&
      Number.isFinite(north) &&
      Number.isFinite(east)
    ) {
      return [
        [south, west],
        [north, east],
      ];
    }
  }

  const south = Number(
    bounds.south ??
      bounds.min_lat ??
      bounds.minLat ??
      bounds.bottom ??
      bounds.minLatitude
  );

  const north = Number(
    bounds.north ??
      bounds.max_lat ??
      bounds.maxLat ??
      bounds.top ??
      bounds.maxLatitude
  );

  const west = Number(
    bounds.west ??
      bounds.min_lon ??
      bounds.minLon ??
      bounds.left ??
      bounds.minLongitude
  );

  const east = Number(
    bounds.east ??
      bounds.max_lon ??
      bounds.maxLon ??
      bounds.right ??
      bounds.maxLongitude
  );

  if (
    Number.isFinite(south) &&
    Number.isFinite(north) &&
    Number.isFinite(west) &&
    Number.isFinite(east)
  ) {
    return [
      [south, west],
      [north, east],
    ];
  }

  return null;
};

/* =========================================================
   FIT MAP TO BOUNDS
========================================================= */

const FitMapToBounds = ({ bounds }) => {
  const map = useMap();

  useEffect(() => {
    if (!bounds) return;

    const timer = setTimeout(() => {
      map.invalidateSize();

      map.fitBounds(bounds, {
        padding: [25, 25],
        maxZoom: 14,
      });
    }, 100);

    return () => clearTimeout(timer);
  }, [map, bounds]);

  return null;
};

/* =========================================================
   MAP CONTROLS
========================================================= */

const MapControls = ({ center, bounds }) => {
  const map = useMap();

  const zoomIn = (event) => {
    event.stopPropagation();
    map.zoomIn();
  };

  const zoomOut = (event) => {
    event.stopPropagation();
    map.zoomOut();
  };

  const resetLocation = (event) => {
    event.stopPropagation();

    if (bounds) {
      map.fitBounds(bounds, {
        padding: [25, 25],
        maxZoom: 14,
      });
    } else if (center) {
      map.setView(center, 10);
    }
  };

  return (
    <div className="custom-map-controls">
      <button type="button" onClick={zoomIn}>
        +
      </button>

      <button type="button" onClick={zoomOut}>
        −
      </button>

      <button
        type="button"
        className="map-reset-button"
        onClick={resetLocation}
        title="Reset map"
      >
        ◎
      </button>
    </div>
  );
};

/* =========================================================
   GEOGRAPHIC MAP
========================================================= */

const GeoMap = ({
  center,
  bounds,
  imageUrl,
  imageType = "none",
  oilDetected = false,
  label,
}) => {
  if (!center) {
    return (
      <div className="geo-map-empty">
        <div className="geo-map-empty-icon">◎</div>

        <strong>MAP LOCATION UNAVAILABLE</strong>

        <span>Select a region to begin.</span>
      </div>
    );
  }

  return (
    <MapContainer
      center={center}
      zoom={10}
      scrollWheelZoom={true}
      zoomControl={false}
      className="abyss-leaflet-map"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
        maxZoom={19}
      />

      {bounds && <FitMapToBounds bounds={bounds} />}

      {imageType === "sar" && imageUrl && bounds && (
        <ImageOverlay
          url={imageUrl}
          bounds={bounds}
          opacity={1}
          zIndex={10}
        />
      )}

      {imageType === "mask" && imageUrl && bounds && (
        <ImageOverlay
          url={imageUrl}
          bounds={bounds}
          opacity={1}
          zIndex={10}
        />
      )}

      <div className="leaflet-map-label">
        <span className="map-label-dot" />

        {label ||
          (imageType === "sar"
            ? "ORIGINAL SENTINEL-1"
            : imageType === "mask"
            ? oilDetected
              ? "U-NET OIL MASK"
              : "NO OIL DETECTED"
            : "GEOGRAPHIC MAP")}
      </div>

      <div className="leaflet-coordinate-label">
        {Number(center[0]).toFixed(4)}
        ° N&nbsp;&nbsp;
        {Number(center[1]).toFixed(4)}
        ° E
      </div>

      <MapControls center={center} bounds={bounds} />
    </MapContainer>
  );
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

const OilSpillDetection = () => {
  const [dataSource, setDataSource] = useState("copernicus");

  const [uploadedFile, setUploadedFile] = useState(null);

  const [loading, setLoading] = useState(false);

  const [analysisResult, setAnalysisResult] = useState(null);

  const [activeView, setActiveView] = useState("satellite");

  const [activeNav, setActiveNav] = useState("detection");

  const [selectedRegion, setSelectedRegion] = useState("mumbai");

  const [locationSearch, setLocationSearch] = useState("");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [imageVersion, setImageVersion] = useState(Date.now());

  /* =====================================================
     PIPELINE STATE
     
     0 = waiting
     1 = SAR received
     2 = preprocessing
     3 = image tiling
     4 = U-Net inference
     5 = mask reconstruction
     6 = spill analysis
     7 = complete
  ===================================================== */

  const [pipelineStage, setPipelineStage] = useState(0);

  const [analysisSeconds, setAnalysisSeconds] = useState(0);

  const pipelineTimerRef = useRef(null);
  const elapsedTimerRef = useRef(null);

  /* =====================================================
     WORKSPACE SIZE
  ===================================================== */

  const workspaceRef = useRef(null);

  const [workspaceSize, setWorkspaceSize] = useState({
    width: 0,
    height: 0,
  });

  useEffect(() => {
    const element = workspaceRef.current;

    if (!element) return;

    const updateSize = () => {
      const rect = element.getBoundingClientRect();

      setWorkspaceSize({
        width: rect.width,
        height: rect.height,
      });
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);

    observer.observe(element);

    window.addEventListener("resize", updateSize);

    return () => {
      observer.disconnect();

      window.removeEventListener(
        "resize",
        updateSize
      );
    };
  }, [sidebarCollapsed, activeView]);

  /* =====================================================
     CLEANUP PIPELINE TIMERS
  ===================================================== */

  useEffect(() => {
    return () => {
      if (pipelineTimerRef.current) {
        clearTimeout(pipelineTimerRef.current);
      }

      if (elapsedTimerRef.current) {
        clearInterval(elapsedTimerRef.current);
      }
    };
  }, []);

  /* =====================================================
     RESPONSIVE PANE HEIGHT
  ===================================================== */

  const paneHeight = (() => {
    const width = workspaceSize.width || 900;

    const mobile = window.innerWidth <= 700;

    const ratio = mobile ? 0.62 : 0.47;

    const min = mobile ? 240 : 270;

    const max = mobile ? 360 : 560;

    return Math.round(
      Math.max(
        min,
        Math.min(max, width * ratio)
      )
    );
  })();

  const selectedRegionData =
    REGIONS[selectedRegion];

  /* =====================================================
     IMAGE URL
  ===================================================== */

  const imageUrl = (path) => {
    if (!path) return "";

    const base = String(path).startsWith("http")
      ? path
      : `${IMAGE_API}${path}`;

    return `${base}${
      base.includes("?") ? "&" : "?"
    }v=${imageVersion}`;
  };

  /* =====================================================
     START PIPELINE VISUALIZATION
     
     These stages explain the processing flow.
     U-Net remains active until the real backend
     request finishes.
  ===================================================== */

  const startPipeline = () => {
    setPipelineStage(1);
    setAnalysisSeconds(0);

    if (elapsedTimerRef.current) {
      clearInterval(elapsedTimerRef.current);
    }

    elapsedTimerRef.current = setInterval(() => {
      setAnalysisSeconds((seconds) => seconds + 1);
    }, 1000);

    /*
      SAR image received
      ↓
      preprocessing
    */

    pipelineTimerRef.current = setTimeout(() => {
      setPipelineStage(2);

      /*
        preprocessing
        ↓
        image tiling
      */

      pipelineTimerRef.current = setTimeout(() => {
        setPipelineStage(3);

        /*
          image tiling
          ↓
          U-Net inference
        */

        pipelineTimerRef.current = setTimeout(() => {
          setPipelineStage(4);
        }, 1800);
      }, 1800);
    }, 1200);
  };

  /* =====================================================
     COMPLETE PIPELINE
  ===================================================== */

  const completePipeline = () => {
    if (pipelineTimerRef.current) {
      clearTimeout(pipelineTimerRef.current);
    }

    if (elapsedTimerRef.current) {
      clearInterval(elapsedTimerRef.current);
    }

    /*
      Backend has returned the actual prediction.
    */

    setPipelineStage(5);

    setTimeout(() => {
      setPipelineStage(6);

      setTimeout(() => {
        setPipelineStage(7);
      }, 700);
    }, 700);
  };

  /* =====================================================
     FILE UPLOAD
  ===================================================== */

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setUploadedFile(null);
      setAnalysisResult(null);
      setPipelineStage(0);
      return;
    }

    const name = file.name.toLowerCase();

    if (
      !name.endsWith(".tif") &&
      !name.endsWith(".tiff")
    ) {
      alert("Please select a valid TIFF file.");

      event.target.value = "";

      setUploadedFile(null);
      setAnalysisResult(null);
      setPipelineStage(0);

      return;
    }

    if (file.size === 0) {
      alert("The selected TIFF file is empty.");

      event.target.value = "";

      setUploadedFile(null);
      setAnalysisResult(null);
      setPipelineStage(0);

      return;
    }

    setUploadedFile(file);

    setAnalysisResult(null);

    setPipelineStage(0);

    setImageVersion(Date.now());
  };

  /* =====================================================
     AI ANALYSIS
  ===================================================== */

  const handleAnalyze = async () => {
    if (!uploadedFile) {
      alert("Please select a TIFF file first.");
      return;
    }

    try {
      setLoading(true);

      setAnalysisResult(null);

      startPipeline();

      const formData = new FormData();

      formData.append("file", uploadedFile);

      const response = await axios.post(
        AI_API,
        formData,
        {
          headers: {
            "Content-Type":
              "multipart/form-data",
          },
        }
      );

      setImageVersion(Date.now());

      setAnalysisResult(response.data);

      /*
        Backend response means:
        U-Net inference is actually finished.
      */

      completePipeline();

      setActiveView("satellite");
    } catch (error) {
      console.error(
        "Analysis failed:",
        error
      );

      if (pipelineTimerRef.current) {
        clearTimeout(pipelineTimerRef.current);
      }

      if (elapsedTimerRef.current) {
        clearInterval(elapsedTimerRef.current);
      }

      setPipelineStage(0);

      alert("Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  /* =====================================================
     DATA SOURCE CHANGE
  ===================================================== */

  const handleDataSourceChange = (source) => {
    setDataSource(source);

    setAnalysisResult(null);

    setPipelineStage(0);

    if (source === "copernicus") {
      setUploadedFile(null);
    }
  };

  /* =====================================================
     MAP DATA
  ===================================================== */

  const analysisCenter =
    analysisResult &&
    Number.isFinite(
      Number(
        analysisResult.center_latitude
      )
    ) &&
    Number.isFinite(
      Number(
        analysisResult.center_longitude
      )
    )
      ? [
          Number(
            analysisResult.center_latitude
          ),
          Number(
            analysisResult.center_longitude
          ),
        ]
      : null;

  const regionCenter = [
    selectedRegionData.lat,
    selectedRegionData.lon,
  ];

  const mapCenter =
    analysisCenter ||
    regionCenter;

  const mapBounds =
    analysisResult
      ? getLeafletBounds(
          analysisResult
        )
      : null;

  /* =====================================================
     SAR IMAGE
  ===================================================== */

  const sarMapImage =
    analysisResult &&
    analysisResult.sar_image_url
      ? imageUrl(
          analysisResult.sar_image_url
        )
      : "";

  const hasSarImage =
    Boolean(
      sarMapImage &&
      mapBounds
    );

  /* =====================================================
     MASK IMAGE
  ===================================================== */

  const maskMapImage =
    analysisResult &&
    analysisResult.prediction_mask_url
      ? imageUrl(
          analysisResult.prediction_mask_url
        )
      : "";

  const hasMaskImage =
    Boolean(
      maskMapImage &&
      mapBounds
    );

  /* =====================================================
     SATELLITE PANE
  ===================================================== */

  const renderSatellitePane = () => (
    <ImagePane
      className="sar-pane"
      height={paneHeight}
    >
      <div className="geo-map-wrapper">
        <GeoMap
          center={mapCenter}
          bounds={mapBounds}
          imageUrl={
            hasSarImage
              ? sarMapImage
              : ""
          }
          imageType={
            hasSarImage
              ? "sar"
              : "none"
          }
          label={
            hasSarImage
              ? "ORIGINAL SENTINEL-1"
              : "GEOGRAPHIC MAP — AWAITING SAR IMAGE"
          }
        />
      </div>
    </ImagePane>
  );

  /* =====================================================
     AI MASK PANE
  ===================================================== */

  const renderAIPane = () => (
    <ImagePane
      className="map-pane"
      height={paneHeight}
    >
      <div className="geo-map-wrapper">
        <GeoMap
          center={mapCenter}
          bounds={mapBounds}
          imageUrl={
            hasMaskImage
              ? maskMapImage
              : ""
          }
          imageType={
            hasMaskImage
              ? "mask"
              : "none"
          }
          oilDetected={Boolean(
            analysisResult?.oil_detected
          )}
          label={
            hasMaskImage
              ? "U-NET OIL MASK"
              : "GEOGRAPHIC MAP — AWAITING AI ANALYSIS"
          }
        />
      </div>
    </ImagePane>
  );

  /* =====================================================
     OVERLAY MAP
  ===================================================== */

  const renderMapOverlay = () => (
    <ImagePane
      className="overlay-pane"
      height={paneHeight}
    >
      <div className="geo-map-wrapper">
        <GeoMap
          center={mapCenter}
          bounds={null}
          imageUrl=""
          imageType="none"
          oilDetected={Boolean(
            analysisResult?.oil_detected
          )}
          label="GEOGRAPHIC MAP"
        />
      </div>
    </ImagePane>
  );

  /* =====================================================
     JSX
  ===================================================== */

  return (
    <div
      className={`oil-shell ${
        sidebarCollapsed
          ? "sidebar-collapsed"
          : ""
      }`}
    >
      {/* =================================================
          SIDEBAR
      ================================================= */}

      <aside className="oil-sidebar">
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              className={`sidebar-link ${
                activeNav === item.key
                  ? "active"
                  : ""
              }`}
              onClick={() =>
                setActiveNav(item.key)
              }
            >
              <span className="sidebar-icon">
                {item.icon}
              </span>

              <span className="sidebar-label">
                {item.label}
              </span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-footer-icon">
            🌐
          </span>

          <div>
            EARTH OBSERVATION
            <br />
            FOR A CLEANER OCEAN
          </div>
        </div>
      </aside>

      {/* =================================================
          MAIN PAGE
      ================================================= */}

      <div className="oil-page">
        {/* =================================================
            TOPBAR
        ================================================= */}

        <header className="oil-topbar">
          <div className="topbar-left">
            <button
              className="sidebar-toggle"
              type="button"
              onClick={() =>
                setSidebarCollapsed(
                  (value) => !value
                )
              }
              aria-label={
                sidebarCollapsed
                  ? "Expand navigation"
                  : "Collapse navigation"
              }
            >
              <span />
              <span />
              <span />
            </button>

            <div className="brand">
              <div className="brand-symbol">
                ◇
              </div>

              <div>
                <div className="brand-name">
                  ABYSS
                </div>

                <div className="brand-subtitle">
                  OIL SPILL INTELLIGENCE
                </div>
              </div>
            </div>
          </div>

          <div className="system-status">
            <span>
              <i className="status-dot online" />
              AI System Ready
            </span>

            <span>
              <i className="status-dot online" />
              AIS System Ready
            </span>

            <span>
              <i className="status-dot online" />
              Satellite Link Active
            </span>

            <div className="profile-circle">
              ◉
            </div>
          </div>
        </header>

        {/* =================================================
            MAIN CONTENT
        ================================================= */}

        <main className="oil-main">
          {/* PAGE HEADER */}

          <div className="page-header">
            <div>
              <div className="page-title">
                <span className="title-icon">
                  ◎
                </span>

                OIL SPILL DETECTION
              </div>

              <div className="page-description">
                Satellite-based detection
                and characterization
              </div>
            </div>
          </div>

          {/* =================================================
              DATA SOURCE
          ================================================= */}

          <section className="source-panel">
            <div className="source-section">
              <div className="section-label">
                <span className="section-number">
                  1.
                </span>

                SELECT DATA SOURCE
              </div>

              <div className="source-options">
                <button
                  className={`source-card ${
                    dataSource ===
                    "copernicus"
                      ? "selected"
                      : ""
                  }`}
                  onClick={() =>
                    handleDataSourceChange(
                      "copernicus"
                    )
                  }
                >
                  <div className="source-icon">
                    ◆
                  </div>

                  <div>
                    <strong>
                      Copernicus Data
                      Space
                    </strong>

                    <span>
                      (Latest
                      Sentinel-1)
                    </span>
                  </div>
                </button>

                <button
                  className={`source-card ${
                    dataSource ===
                    "upload"
                      ? "selected"
                      : ""
                  }`}
                  onClick={() =>
                    handleDataSourceChange(
                      "upload"
                    )
                  }
                >
                  <div className="source-icon">
                    ↑
                  </div>

                  <div>
                    <strong>
                      Upload Image
                    </strong>

                    <span>
                      (SAR / TIFF /
                      GeoTIFF)
                    </span>
                  </div>
                </button>
              </div>
            </div>

            <div className="input-row">
              {dataSource ===
              "copernicus" ? (
                <>
                  <select
                    className="region-select"
                    value={
                      selectedRegion
                    }
                    onChange={(e) =>
                      setSelectedRegion(
                        e.target.value
                      )
                    }
                  >
                    <option value="mumbai">
                      Mumbai Coastal
                      Region
                    </option>

                    <option value="jnpa">
                      JNPA Port
                    </option>

                    <option value="harbour">
                      Mumbai Harbour
                    </option>
                  </select>

                  <input
                    className="location-search"
                    type="text"
                    placeholder="Search Coastal Location..."
                    value={
                      locationSearch
                    }
                    onChange={(e) =>
                      setLocationSearch(
                        e.target.value
                      )
                    }
                  />

                  <div className="fake-input">
                    <span className="input-icon">
                      📍
                    </span>

                    <span>
                      {
                        selectedRegionData.name
                      }
                    </span>
                  </div>

                  <div className="fake-input">
                    <span className="input-icon">
                      ◎
                    </span>

                    <span>
                      {
                        selectedRegionData.lat
                      }
                      ,{" "}
                      {
                        selectedRegionData.lon
                      }
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="fake-input">
                    <span className="input-icon">
                      📄
                    </span>

                    <span>
                      {uploadedFile?.name ||
                        "No TIFF selected"}
                    </span>
                  </div>

                  <div className="fake-input">
                    <span className="input-icon">
                      ✓
                    </span>

                    <span>
                      {uploadedFile
                        ? "Ready for Analysis"
                        : "Awaiting Upload"}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="action-section">
              {dataSource ===
              "copernicus" ? (
                <>
                  <button className="primary-button">
                    <span>🛰</span>
                    FETCH LATEST SAR SCENE
                  </button>

                  <small>
                    Will fetch latest
                    Sentinel-1 data
                    from Copernicus
                  </small>
                </>
              ) : (
                <>
                  <label className="primary-button upload-button">
                    <span>↑</span>
                    UPLOAD SAR IMAGE

                    <input
                      type="file"
                      accept=".tif,.tiff,image/tiff"
                      onChange={
                        handleFileChange
                      }
                    />
                  </label>

                  <button
                    className="primary-button analyze-button"
                    onClick={
                      handleAnalyze
                    }
                    disabled={
                      !uploadedFile ||
                      loading
                    }
                  >
                    {loading
                      ? "ANALYZING..."
                      : "RUN AI DETECTION"}
                  </button>

                  <small>
                    Supported: TIFF /
                    GeoTIFF
                  </small>
                </>
              )}
            </div>
          </section>

          {/* =================================================
              INFO STRIP
          ================================================= */}

          <section className="info-strip">
            {dataSource ===
            "copernicus" ? (
              <>
                <InfoItem
                  label="AOI / LOCATION"
                  value={
                    selectedRegionData.name
                  }
                />

                <InfoItem
                  label="SATELLITE"
                  value="Sentinel-1 (SAR)"
                />

                <InfoItem
                  label="ACQUISITION DATE"
                  value="20 Sep 2026"
                />
              </>
            ) : (
              <>
                <InfoItem
                  label="FILE NAME"
                  value={
                    uploadedFile?.name ||
                    "No File"
                  }
                />

                <InfoItem
                  label="IMAGE TYPE"
                  value="GeoTIFF SAR"
                />

                <InfoItem
                  label="STATUS"
                  value={
                    uploadedFile
                      ? "READY"
                      : "WAITING"
                  }
                />
              </>
            )}
          </section>

          {/* =================================================
              WORKSPACE
          ================================================= */}

          <section className="workspace">
            <div className="workspace-left">
              <div className="view-tabs">
                {[
                  [
                    "satellite",
                    "SATELLITE IMAGE",
                  ],
                  [
                    "ai",
                    "AI DETECTION",
                  ],
                  [
                    "overlay",
                    "OVERLAY",
                  ],
                  [
                    "comparison",
                    "COMPARISON",
                  ],
                ].map(
                  ([key, label]) => (
                    <button
                      key={key}
                      className={
                        activeView ===
                        key
                          ? "active"
                          : ""
                      }
                      onClick={() =>
                        setActiveView(
                          key
                        )
                      }
                    >
                      {label}
                    </button>
                  )
                )}
              </div>

              <div
                ref={workspaceRef}
                className="image-workspace responsive-image-workspace"
                style={{
                  "--abyss-pane-height": `${paneHeight}px`,
                }}
              >
                {loading && (
                  <div className="analysis-overlay">
                    <div className="loader" />

                    <p>
                      U-Net segmentation
                      in progress...
                    </p>

                  </div>
                )}

                {activeView ===
                  "satellite" && (
                  <div className="single-view">
                    {renderSatellitePane()}
                  </div>
                )}

                {activeView === "ai" && (
                  <div className="single-view">
                    {renderAIPane()}
                  </div>
                )}

                {activeView ===
                  "overlay" && (
                  <div className="single-view">
                    {renderMapOverlay()}
                  </div>
                )}

                {activeView ===
                  "comparison" && (
                  <div className="split-view">
                    {renderSatellitePane()}
                    {renderAIPane()}
                  </div>
                )}
              </div>

              {/* =================================================
                  NEW COMPACT DETECTION PIPELINE
              ================================================= */}

              <DetectionPipeline
                stage={pipelineStage}
                loading={loading}
                elapsed={analysisSeconds}
                analysisResult={
                  analysisResult
                }
              />

              {/* =================================================
                  PREVIOUS OBSERVATION
              ================================================= */}

              {dataSource ===
                "copernicus" && (
                <div className="previous-panel">
                  <div className="panel-title">
                    PREVIOUS OBSERVATION
                  </div>

                  <div className="previous-image">
                    <div className="previous-date">
                      14 Sep 2026
                    </div>

                    <div className="previous-placeholder" />

                    <span className="no-spill">
                      NO SPILL DETECTED
                    </span>

                    <button
                      className="expand-button"
                      aria-label="Expand"
                      type="button"
                    >
                      ⤢
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* =================================================
                RIGHT PANEL
            ================================================= */}

            <aside className="right-panel">
              <div className="data-card">
                <div className="card-title">
                  ◫ DETECTION STATUS
                </div>

                {!analysisResult ? (
                  <div className="waiting-analysis">
                    Waiting for
                    analysis...
                  </div>
                ) : (
                  <>
                    <div
                      className={`detection-result ${
                        analysisResult.oil_detected
                          ? ""
                          : "neutral"
                      }`}
                    >
                      <span className="check-circle">
                        {analysisResult.oil_detected
                          ? "✓"
                          : "○"}
                      </span>

                      <strong>
                        {analysisResult.oil_detected
                          ? "POSSIBLE OIL SPILL DETECTED"
                          : "NO OIL SPILL DETECTED"}
                      </strong>
                    </div>

                    <Metric
                      label="Oil Coverage"
                      value={`${Number(
                        analysisResult.oil_percentage ||
                          0
                      ).toFixed(2)}%`}
                      progress
                    />

                    <Metric
                      label="Affected Area"
                      value={`${Number(
                        analysisResult.oil_area_km2 ||
                          0
                      ).toFixed(2)} km²`}
                    />

                    <Metric
                      label="Scene Area"
                      value={`${Number(
                        analysisResult.scene_area_km2 ||
                          0
                      ).toFixed(2)} km²`}
                    />

                    <Metric
                      label="Center"
                      value={`${Number(
                        analysisResult.center_latitude ||
                          0
                      ).toFixed(4)}, ${Number(
                        analysisResult.center_longitude ||
                          0
                      ).toFixed(4)}`}
                    />
                  </>
                )}
              </div>

              <div className="data-card">
                <div className="card-title">
                  PREDICTION SUMMARY
                </div>

                {!analysisResult ? (
                  <div className="waiting-analysis">
                    Upload a SAR image
                    and run analysis.
                  </div>
                ) : (
                  <>
                    <DataRow
                      label="Center Latitude"
                      value={Number(
                        analysisResult.center_latitude ||
                          0
                      ).toFixed(4)}
                    />

                    <DataRow
                      label="Center Longitude"
                      value={Number(
                        analysisResult.center_longitude ||
                          0
                      ).toFixed(4)}
                    />

                    <DataRow
                      label="Oil Coverage"
                      value={`${Number(
                        analysisResult.oil_percentage ||
                          0
                      ).toFixed(2)} %`}
                    />

                    <DataRow
                      label="Affected Area"
                      value={`${Number(
                        analysisResult.oil_area_km2 ||
                          0
                      ).toFixed(2)} km²`}
                    />

                    <DataRow
                      label="Scene Area"
                      value={`${Number(
                        analysisResult.scene_area_km2 ||
                          0
                      ).toFixed(2)} km²`}
                    />
                  </>
                )}
              </div>

              <div className="data-card">
                <div className="card-title">
                  ◫ ADDITIONAL INFO
                </div>

                <DataRow
                  label="Wind Speed"
                  value="12.4 kn"
                />

                <DataRow
                  label="Wind Direction"
                  value="NE (45°)"
                />

                <DataRow
                  label="Sea Surface Temp."
                  value="28.6 °C"
                />

                <DataRow
                  label="Weather Condition"
                  value="Clear"
                />
              </div>

              <button
                className="ais-button"
                type="button"
              >
                DETECT SUSPECT VESSELS →
                <span>→</span>
              </button>
            </aside>
          </section>
        </main>

        {/* =================================================
            FOOTER
        ================================================= */}

        <footer className="oil-footer">
          <span>SIH 26143</span>

          <span className="footer-divider">
            |
          </span>

          <span>
            LEVERAGING SATELLITE
            IMAGERY + AIS DATA
          </span>

          <div className="footer-status">
            <span>
              <i className="status-dot online" />
              MODEL READY
            </span>

            <span>
              <i className="status-dot online" />
              BACKEND CONNECTED
            </span>

            <span>
              <i className="status-dot online" />
              DATABASE CONNECTED
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};

/* =========================================================
   DETECTION PIPELINE
========================================================= */

const DetectionPipeline = ({
  stage,
  loading,
  elapsed,
  analysisResult,
}) => {
  const steps = [
    {
      number: "1",
      title: "SAR IMAGE",
      subtitle: "Sentinel-1 VV + VH",
      detail: "2048 × 2048",
      icon: "▧",
    },
    {
      number: "2",
      title: "PREPROCESSING",
      subtitle: "Calibration + Normalization",
      detail: "Input preparation",
      icon: "◈",
    },
    {
      number: "3",
      title: "IMAGE TILING",
      subtitle: "Large scene → patches",
      detail: "256 × 256 patches",
      icon: "▦",
    },
    {
      number: "4",
      title: "U-NET INFERENCE",
      subtitle: "Pixel-level segmentation",
      detail: "AI processing",
      icon: "AI",
    },
    {
      number: "5",
      title: "MASK RECONSTRUCTION",
      subtitle: "Patch → Full scene",
      detail: "Prediction assembly",
      icon: "◫",
    },
    {
      number: "6",
      title: "SPILL ANALYSIS",
      subtitle: "Area + Location",
      detail: "Final statistics",
      icon: "⌁",
    },
  ];

  const getStatus = (index) => {
    if (stage === 0) return "waiting";

    if (stage === 7) return "complete";

    if (index < stage) return "complete";

    if (index === stage) return "active";

    return "waiting";
  };

  const statusText = (index) => {
    const status = getStatus(index);

    if (status === "complete")
      return "COMPLETED";

    if (status === "active")
      return index === 3
        ? "PROCESSING"
        : "ACTIVE";

    return "WAITING";
  };

  return (
    <div className="detection-pipeline-panel">
      {/* HEADER */}

      <div className="pipeline-header">
        <div>
          <div className="pipeline-title">
            <span className="pipeline-title-icon">
              ◌
            </span>

            DETECTION PIPELINE
          </div>

          <div className="pipeline-description">
            From Sentinel-1 SAR data to
            pixel-level oil spill analysis
          </div>
        </div>

        <div
          className={`pipeline-live ${
            loading
              ? "processing"
              : stage === 7
              ? "complete"
              : ""
          }`}
        >
          <span />

          {loading
            ? "ANALYSIS IN PROGRESS"
            : stage === 7
            ? "ANALYSIS COMPLETE"
            : "READY"}
        </div>
      </div>

      {/* STEPS */}

      <div className="pipeline-flow">
        {steps.map((step, index) => {
          const status =
            getStatus(index);

          return (
            <React.Fragment
              key={step.number}
            >
              <div
                className={`pipeline-card ${status}`}
              >
                <div className="pipeline-card-top">
                  <span className="pipeline-number">
                    {step.number}
                  </span>

                  <span
                    className={`pipeline-status-dot ${status}`}
                  />
                </div>

                <div
                  className={`pipeline-visual ${status}`}
                >
                  <span>
                    {step.icon}
                  </span>

                  {index === 2 &&
                    status !==
                      "waiting" && (
                      <div className="tile-grid-animation">
                        {Array.from({
                          length: 9,
                        }).map(
                          (_, i) => (
                            <i
                              key={i}
                            />
                          )
                        )}
                      </div>
                    )}
                </div>

                <div className="pipeline-card-title">
                  {step.title}
                </div>

                <div className="pipeline-card-subtitle">
                  {step.subtitle}
                </div>

                <div className="pipeline-card-detail">
                  {index === 3 &&
                  status === "active"
                    ? `${formatTime(
                        elapsed
                      )} elapsed`
                    : step.detail}
                </div>

                {index === 3 &&
                  status === "active" && (
                    <div className="pipeline-progress">
                      <div className="pipeline-progress-track">
                        <div className="pipeline-progress-moving" />
                      </div>

                      <span>
                        U-Net inference running
                      </span>
                    </div>
                  )}

                <div
                  className={`pipeline-status-text ${status}`}
                >
                  {status ===
                  "complete" ? (
                    <>
                      <span>
                        ✓
                      </span>

                      {statusText(
                        index
                      )}
                    </>
                  ) : status ===
                    "active" ? (
                    <>
                      <span className="pulse-ring">
                        ◉
                      </span>

                      {statusText(
                        index
                      )}
                    </>
                  ) : (
                    <>
                      <span>
                        ○
                      </span>

                      {statusText(
                        index
                      )}
                    </>
                  )}
                </div>
              </div>

              {index <
                steps.length -
                  1 && (
                <div
                  className={`pipeline-connector ${
                    index < stage
                      ? "complete"
                      : ""
                  }`}
                >
                  →
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* =================================================
          EXPLANATION STRIP
      ================================================= */}

      <div className="pipeline-explanation">
        <div className="pipeline-explanation-main">
          <span className="explanation-icon">
            ◷
          </span>

          <div>
            <strong>
              WHY DOES PROCESSING TAKE ~2 MINUTES?
            </strong>

            <span>
              Large SAR scenes are processed
              in smaller patches for
              pixel-level segmentation.
            </span>
          </div>
        </div>

        <div className="pipeline-process-chain">
          <span>2048×2048</span>
          <b>→</b>
          <span>256×256</span>
          <b>→</b>
          <span>U-Net</span>
          <b>→</b>
          <span>Mask</span>
          <b>→</b>
          <span>Statistics</span>
        </div>

        {loading && (
          <div className="pipeline-elapsed">
            <span>ELAPSED</span>

            <strong>
              {formatTime(
                elapsed
              )}
            </strong>
          </div>
        )}

        {stage === 7 &&
          analysisResult && (
            <div className="pipeline-result-mini">
              <span>✓</span>

              <strong>
                RESULT GENERATED
              </strong>
            </div>
          )}
      </div>
    </div>
  );
};

/* =========================================================
   TIME FORMATTER
========================================================= */

const formatTime = (seconds) => {
  const mins = Math.floor(
    seconds / 60
  );

  const secs = seconds % 60;

  return `${String(mins).padStart(
    2,
    "0"
  )}:${String(secs).padStart(
    2,
    "0"
  )}`;
};

/* =========================================================
   SMALL UI COMPONENTS
========================================================= */

const InfoItem = ({
  label,
  value,
}) => (
  <div className="info-item">
    <div>
      <label>{label}</label>

      <strong>{value}</strong>
    </div>
  </div>
);

/* =========================================================
   IMAGE PANE
========================================================= */

const ImagePane = ({
  className,
  height,
  children,
}) => (
  <div
    className={`pane responsive-pane ${
      className || ""
    }`}
    style={{
      height: `${height}px`,
    }}
  >
    <div className="real-image-container">
      {children}
    </div>
  </div>
);

/* =========================================================
   PLACEHOLDER
========================================================= */

const Placeholder = ({
  title,
  subtitle,
}) => (
  <div className="image-placeholder">
    <span>{title}</span>

    <small>{subtitle}</small>
  </div>
);

/* =========================================================
   METRIC
========================================================= */

const Metric = ({
  label,
  value,
  progress,
}) => {
  const percent = Math.max(
    0,
    Math.min(
      100,
      parseFloat(value) || 0
    )
  );

  return (
    <div className="metric">
      <div className="metric-label">
        <span>{label}</span>

        <strong>{value}</strong>
      </div>

      {progress && (
        <div className="progress-bar">
          <div
            style={{
              width: `${percent}%`,
            }}
          />
        </div>
      )}
    </div>
  );
};

/* =========================================================
   DATA ROW
========================================================= */

const DataRow = ({
  label,
  value,
}) => (
  <div className="data-row">
    <span>{label}</span>

    <strong>{value}</strong>
  </div>
);

export default OilSpillDetection;