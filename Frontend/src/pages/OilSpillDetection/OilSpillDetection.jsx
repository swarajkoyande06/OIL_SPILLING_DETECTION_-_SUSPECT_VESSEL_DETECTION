import React, { useState } from "react";
import axios from "axios";
import "./OilSpillDetection.css";

const NAV_ITEMS = [
  { key: "home", label: "Home", icon: "⌂" },
  { key: "detection", label: "Oil Spill Detection", icon: "◉" },
  { key: "ais", label: "AIS Analysis", icon: "▤" },
  { key: "vessel", label: "Suspect Vessel", icon: "◎" },
  { key: "forecast", label: "Forecast", icon: "≈" },
  { key: "dashboard", label: "Dashboard", icon: "▦" },
];

const OilSpillDetection = () => {
  const [dataSource, setDataSource] = useState("copernicus");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [activeView, setActiveView] = useState("satellite");
  const [activeNav, setActiveNav] = useState("detection");
  const [selectedRegion, setSelectedRegion] = useState("mumbai");
  const REGIONS = {
    mumbai: {
      name: "Mumbai Coastal Region",
      lat: 18.95,
      lon: 72.90,
      radius: 50
    },
    jnpa: {
      name: "JNPA Port",
      lat: 18.946,
      lon: 72.947,
      radius: 20
    },
    harbour: {
      name: "Mumbai Harbour",
      lat: 18.90,
      lon: 72.85,
      radius: 30
    }
  };
  const [locationSearch, setLocationSearch] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const handleAnalyze = async () => {
    if (!uploadedFile) {
      alert("Please select a TIFF file first.");
      return;
    }
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append(
      "file",
      uploadedFile
      );
      const response = await axios.post(
        "http://localhost:8080/api/ai/predict",
        formData,
        {
          headers: {
            "Content-Type":
            "multipart/form-data"
          }
        }
      );

      setAnalysisResult(
        response.data
      );
    } catch (error) {
      console.error(error);
      alert(
        "Analysis failed."
      );
      } finally {
        setLoading(false);
      }
  };

  return (
    <div className={`oil-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      {/* ================= SIDEBAR ================= */}
      <aside className="oil-sidebar">
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              className={`sidebar-link ${
                activeNav === item.key ? "active" : ""
              }`}
              onClick={() => setActiveNav(item.key)}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span className="sidebar-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-footer-icon">🌐</span>
          <div>
            EARTH OBSERVATION
            <br />
            FOR A CLEANER OCEAN
          </div>
        </div>
      </aside>

      <div className="oil-page">
        {/* ================= TOP BAR ================= */}
        <header className="oil-topbar">
          <div className="topbar-left">
            <button
              className="sidebar-toggle"
              type="button"
              onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
              title={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>

            <div className="brand">
            <div className="brand-symbol">◇</div>

              <div>
                <div className="brand-name">ABYSS</div>
                <div className="brand-subtitle">OIL SPILL INTELLIGENCE</div>
              </div>
            </div>
          </div>

          <div className="system-status">
            <span>
              <i className="status-dot online"></i>
              AI ONLINE
            </span>

            <span>
              <i className="status-dot online"></i>
              AIS ONLINE
            </span>

            <span>
              <i className="status-dot online"></i>
              SAT ONLINE
            </span>

            <div className="profile-circle">◉</div>
          </div>
        </header>

        {/* ================= MAIN ================= */}
        <main className="oil-main">
          {/* PAGE HEADER */}
          <div className="page-header">
            <div>
              <div className="page-title">
                <span className="title-icon">◎</span>
                OIL SPILL DETECTION
              </div>

              <div className="page-description">
                Satellite-based detection and characterization
              </div>
            </div>
          </div>

          {/* ================= DATA SOURCE ================= */}
          <section className="source-panel">
            <div className="source-section">
              <div className="section-label">
                <span className="section-number">1.</span>
                SELECT DATA SOURCE
              </div>

              <div className="source-options">
                <button
                  className={`source-card ${
                    dataSource === "copernicus" ? "selected" : ""
                  }`}
                  onClick={() => setDataSource("copernicus")}
                >
                  <div className="source-icon">◆</div>

                  <div>
                    <strong>Copernicus Data Space</strong>
                    <span>(Latest Sentinel-1)</span>
                  </div>
                </button>

                <button
                  className={`source-card ${
                    dataSource === "upload" ? "selected" : ""
                  }`}
                  onClick={() => setDataSource("upload")}
                >
                  <div className="source-icon">↑</div>

                  <div>
                    <strong>Upload Image</strong>
                    <span>(SAR / TIFF / GeoTIFF)</span>
                  </div>
                </button>
              </div>
            </div>

            {/* AOI */}
            <div className="input-row">
              {dataSource === "copernicus" ? (
                <>
                  <select
                  className="region-select"
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  >
                    <option value="mumbai">Mumbai Coastal Region</option>
                    <option value="jnpa">JNPA Port</option>
                    <option value="harbour">Mumbai Harbour</option>
                  </select>
                  <input
                  className="location-search"
                  type="text"
                  placeholder="Search Coastal Location..."
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  />
                  <div className="fake-input">
                    <span className="input-icon">📍</span>
                    <span>{REGIONS[selectedRegion].name}</span>
                  </div>
                  <div className="fake-input">
                    <span className="input-icon">◎</span>
                    <span>
                      {REGIONS[selectedRegion].lat},
                      {" "}
                      {REGIONS[selectedRegion].lon}
                    </span>
                  </div>
                </>
                ) : (
                <>
                  <div className="fake-input">
                    <span className="input-icon">📄</span>
                    <span>
                      {uploadedFile
                      ? uploadedFile.name
                      : "No TIFF selected"}
                      </span>
                  </div>
                  <div className="fake-input">
                    <span className="input-icon">✓</span>
                    <span>
                      {uploadedFile
                      ? "Ready for Analysis"
                      : "Awaiting Upload"}
                    </span>
                  </div>
                </>
              )}
            </div>

          

            {/* FETCH / UPLOAD */}
            <div className="action-section">
              {dataSource === "copernicus" ? (
                <>
                  <button className="primary-button">
                    <span>🛰</span>
                    FETCH LATEST SAR SCENE
                  </button>

                  <small>Will fetch latest Sentinel-1 data from Copernicus</small>
                </>
              ) : (
                <>
                  <label className="primary-button upload-button">
                    <span>↑</span>
                    UPLOAD SAR IMAGE
                    <input
                    type="file"
                    accept=".tif,.tiff"
                    onChange={(e) => {
                      if (e.target.files.length > 0) {
                        setUploadedFile(e.target.files[0]);
                      }
                    }}
                  />
                  </label>

                  <button
                    className="primary-button analyze-button"
                    onClick={handleAnalyze}
                    disabled={!uploadedFile || loading}
                  >
                    {loading
                    ? "ANALYZING..."
                    : "RUN AI DETECTION"}
                  </button>
                  <small>
                    Supported: TIFF / GeoTIFF
                  </small>
                </>
              )}
            </div>
          </section>

          {/* ================= IMAGE INFORMATION ================= */}
          <section className="info-strip">
            {dataSource === "copernicus" ? (
              <>
                <div className="info-item">
                  <div>
                    <label>AOI / LOCATION</label>
                    <strong>{REGIONS[selectedRegion].name}</strong>
                  </div>
                </div>
                <div className="info-item">
                  <div>
                    <label>SATELLITE</label>
                    <strong>Sentinel-1 (SAR)</strong>
                  </div>
                </div>
                <div className="info-item">
                  <div>
                    <label>ACQUISITION DATE</label>
                    <strong>20 Sep 2026</strong>
                  </div>
                </div>
              </>
             ) : (
              <>
              <div className="info-item">
                <div>
                  <label>FILE NAME</label>
                  <strong>
                    {uploadedFile?.name || "No File"}
                    </strong>
                </div>
              </div>
              <div className="info-item">
                <div>
                  <label>IMAGE TYPE</label>
                  <strong>GeoTIFF SAR</strong>
                </div>
              </div>
              <div className="info-item">
                <div>
                  <label>STATUS</label>
                  <strong>
                    {uploadedFile
                    ? "READY"
                    : "WAITING"}
                  </strong>
                </div>
              </div>
            </>
            )}
          </section>

          {/* ================= MAIN WORKSPACE ================= */}
          <section className="workspace">
            {/* LEFT */}
            <div className="workspace-left">
              {/* TABS */}
              <div className="view-tabs">
                <button
                  className={activeView === "satellite" ? "active" : ""}
                  onClick={() => setActiveView("satellite")}
                >
                  SATELLITE IMAGE
                </button>

                <button
                  className={activeView === "ai" ? "active" : ""}
                  onClick={() => setActiveView("ai")}
                >
                  AI DETECTION
                </button>

                <button
                  className={activeView === "overlay" ? "active" : ""}
                  onClick={() => setActiveView("overlay")}
                >
                  OVERLAY
                </button>

                <button
                  className={activeView === "comparison" ? "active" : ""}
                  onClick={() => setActiveView("comparison")}
                >
                  COMPARISON
                </button>
              </div>

              {/* IMAGE / MAP SPLIT VIEW */}
              <div className="image-workspace">
                {loading && (
                  <div className="analysis-overlay">
                    <div className="loader"></div>
                    <p>Running U-Net inference...</p>
                    </div>
                  )}
                <div className="split-view">
                  {/* SAR raw panel */}
                  <div className="pane sar-pane">
                    <div className="image-label">
                      <span>▱</span>
                      SAR IMAGE (VV)
                    </div>

                    <div className="sar-canvas">
                      <div className="satellite-texture"></div>
                      <div className="sar-spill-streak"></div>

                      <div className="north-indicator">
                        <span>N</span>▲
                      </div>

                      <div className="scale-bar">
                        <span></span>
                        <small>0</small>
                        <small>2.5</small>
                        <small>5</small>
                        <small>10 km</small>
                      </div>
                    </div>
                  </div>

                  {/* Map panel */}
                  <div className="pane map-pane">
                    <div className="image-label">
                      <span>◎</span>
                      DETECTED OIL SPILL
                    </div>

                    <div className="map-grid">
                      <div className="coastline"></div>
                      <div className="spill-shape"></div>

                      <span className="coordinate coordinate-1">18.93° N</span>
                      <span className="coordinate coordinate-2">72.88° E</span>

                      <div className="spill-marker">
                        <span className="marker-dot"></span>
                        DETECTED OIL SPILL
                        <strong>Area: 4.82 km²</strong>
                      </div>

                      <div className="map-controls">
                        <button>+</button>
                        <button>−</button>
                        <button>◎</button>
                        <button>▱</button>
                      </div>

                      <div className="north-indicator">
                        <span>N</span>▲
                      </div>

                      <div className="scale-bar">
                        <span></span>
                        <small>0</small>
                        <small>2.5</small>
                        <small>5</small>
                        <small>10 km</small>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* PIPELINE */}
              <div className="bottom-grid">
                <div className="pipeline-panel">
                  <div className="panel-title">▣ DETECTION PIPELINE</div>

                  <div className="pipeline">
                    <PipelineStep
                      number="1."
                      title="SAR Image"
                      subtitle="VV + VH"
                    />

                    <div className="pipeline-arrow">→</div>

                    <PipelineStep
                      number="2."
                      title="Preprocessing"
                      subtitle="Normalization"
                    />

                    <div className="pipeline-arrow">→</div>

                    <PipelineStep
                      number="3."
                      title="U-Net Model"
                      subtitle="Segmentation"
                    />

                    <div className="pipeline-arrow">→</div>

                    <PipelineStep
                      number="4."
                      title="Oil Spill Mask"
                      subtitle="Prediction"
                    />
                    <PipelineStep
                      number="5."
                      title="Statistics"
                      subtitle="Area + Location"
                    />
                  </div>
                </div>

                {/* PREVIOUS */}
                {dataSource === "copernicus" && ( 
                  <div className="previous-panel"> 
                    <div className="panel-title">PREVIOUS OBSERVATION</div>
                    <div className="previous-image">
                      <div className="previous-date">14 Sep 2026</div>
                      <div className="previous-placeholder"></div>
                      <span className="no-spill">NO SPILL DETECTED</span>
                      <button className="expand-button" aria-label="Expand">
                      ⤢
                      </button>
                    </div> 
                  </div>
                )}
              </div>
            </div>

            {/* ================= RIGHT PANEL ================= */}
            <aside className="right-panel">
              {/* DETECTION STATUS */}
              <div className="data-card">
                <div className="card-title">◫ DETECTION STATUS</div>
                {!analysisResult ? (
                  <div className="waiting-analysis">
                    Waiting for analysis...
                  </div>
                  ) : (
                  <>
                    <div className="detection-result">
                      <span className="check-circle">
                        {analysisResult.oil_detected ? "✓" : "○"}
                      </span>
                      <strong>
                        {analysisResult.oil_detected
                        ? "OIL SPILL DETECTED"
                        : "NO OIL SPILL DETECTED"}
                      </strong>
                    </div>
                  <Metric
                    label="Oil Coverage"
                    value={`${analysisResult.oil_percentage.toFixed(2)}%`}
                    progress
                  />
                  <Metric
                    label="Affected Area"
                    value={`${analysisResult.oil_area_km2.toFixed(2)} km²`}
                  
                  />
                  <Metric
                    label="Scene Area"
                    value={`${analysisResult.scene_area_km2.toFixed(2)} km²`}
                  />
                  <Metric
                    label="Center"
                    value={`${analysisResult.center_latitude.toFixed(4)}, ${analysisResult.center_longitude.toFixed(4)}`}
                  />
                </>
                )}
              </div>

              {/* SPILL CHARACTERISTICS */}
              <div className="data-card">
                <div className="card-title">
                  PREDICTION SUMMARY
                </div>
                {!analysisResult ? (
                  <div className="waiting-analysis">
                    Upload a SAR image and run analysis.
                  </div>
                ) : (
                <>
                  <DataRow
                    label="Center Latitude"
                    value={analysisResult.center_latitude.toFixed(4)}
                    />
                  
                  <DataRow
                    label="Center Longitude"
                    value={analysisResult.center_longitude.toFixed(4)}
                  />
                  
                  <DataRow
                    label="Oil Coverage"
                    value={`${analysisResult.oil_percentage.toFixed(2)} %`}
                  />
                  
                  <DataRow
                    label="Affected Area"
                    value={`${analysisResult.oil_area_km2.toFixed(2)} km²`}
                  />
                  
                  <DataRow
                    label="Scene Area"
                    value={`${analysisResult.scene_area_km2.toFixed(2)} km²`}
                  />
                </>
                )}
              </div>

              {/* ADDITIONAL */}
              <div className="data-card">
                <div className="card-title">◫ ADDITIONAL INFO</div>

                <DataRow label="Wind Speed" value="12.4 kn" />
                <DataRow label="Wind Direction" value="NE (45°)" />
                <DataRow label="Sea Surface Temp." value="28.6 °C" />
                <DataRow label="Weather Condition" value="Clear" />
              </div>

              {/* NEXT STEP */}
              <button className="ais-button">
                DETECT SUSPECT VESSELS →
                <span>→</span>
              </button>
            </aside>
          </section>
        </main>

        {/* ================= FOOTER ================= */}
        <footer className="oil-footer">
          <span>SIH 26143</span>
          <span className="footer-divider">|</span>
          <span>LEVERAGING SATELLITE IMAGERY + AIS DATA</span>

          <div className="footer-status">
            <span>
              <i className="status-dot online"></i>
              MODEL READY
            </span>

            <span>
              <i className="status-dot online"></i>
              BACKEND CONNECTED
            </span>

            <span>
              <i className="status-dot online"></i>
              DATABASE CONNECTED
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
};

/* ================= SMALL COMPONENTS ================= */

const Metric = ({ label, value, progress }) => (
  <div className="metric">
    <div className="metric-label">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>

    {progress && (
      <div className="progress-bar">
        <div style={{ width: value }}></div>
      </div>
    )}
  </div>
);

const DataRow = ({ label, value }) => (
  <div className="data-row">
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
);

const PipelineStep = ({ number, title, subtitle, type }) => (
  <div className="pipeline-step">
    <div className={`pipeline-image ${type}`}></div>

    <div className="step-caption">
      <span className="step-number">{number}</span>
      <strong>{title}</strong>
      <span>{subtitle}</span>
    </div>
  </div>
);

export default OilSpillDetection;