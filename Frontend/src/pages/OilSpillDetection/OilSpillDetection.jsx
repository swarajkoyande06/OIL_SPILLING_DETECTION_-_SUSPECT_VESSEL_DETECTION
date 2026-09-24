import React, { useEffect, useRef, useState } from "react";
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

const REGIONS = {
  mumbai: { name: "Mumbai Coastal Region", lat: 18.95, lon: 72.9, radius: 50 },
  jnpa: { name: "JNPA Port", lat: 18.946, lon: 72.947, radius: 20 },
  harbour: { name: "Mumbai Harbour", lat: 18.9, lon: 72.85, radius: 30 },
};

const AI_API = "http://localhost:8080/api/ai/predict";
const IMAGE_API = "http://localhost:8000";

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

  // Measures the actual available workspace instead of using a fixed 450px pane.
  const workspaceRef = useRef(null);
  const [workspaceSize, setWorkspaceSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = workspaceRef.current;
    if (!element) return;

    const updateSize = () => {
      const rect = element.getBoundingClientRect();
      setWorkspaceSize({ width: rect.width, height: rect.height });
    };

    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(element);
    window.addEventListener("resize", updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, [sidebarCollapsed]);

  // Keep the image area proportional to the available width.
  // It grows on large monitors and becomes smaller on laptops/tablets.
  const paneHeight = (() => {
    const width = workspaceSize.width || 900;
    const mobile = window.innerWidth <= 700;
    const ratio = mobile ? 0.62 : 0.47;
    const min = mobile ? 240 : 270;
    const max = mobile ? 360 : 560;
    return Math.round(Math.max(min, Math.min(max, width * ratio)));
  })();

  const selectedRegionData = REGIONS[selectedRegion];

  const imageUrl = (path) => {
    if (!path) return "";
    const base = String(path).startsWith("http") ? path : `${IMAGE_API}${path}`;
    return `${base}${base.includes("?") ? "&" : "?"}v=${imageVersion}`;
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setUploadedFile(null);
      setAnalysisResult(null);
      return;
    }

    const name = file.name.toLowerCase();

    if (!name.endsWith(".tif") && !name.endsWith(".tiff")) {
      alert("Please select a valid TIFF file.");
      event.target.value = "";
      setUploadedFile(null);
      setAnalysisResult(null);
      return;
    }

    if (file.size === 0) {
      alert("The selected TIFF file is empty.");
      event.target.value = "";
      setUploadedFile(null);
      setAnalysisResult(null);
      return;
    }

    // Important: remove the old result immediately when a new file is selected.
    setUploadedFile(file);
    setAnalysisResult(null);
    setImageVersion(Date.now());
  };

  const handleAnalyze = async () => {
    if (!uploadedFile) {
      alert("Please select a TIFF file first.");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("file", uploadedFile);

      const response = await axios.post(AI_API, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      // Cache-busting ensures a newly generated SAR/mask is displayed.
      setImageVersion(Date.now());
      setAnalysisResult(response.data);
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("Analysis failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`oil-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <aside className="oil-sidebar">
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              className={`sidebar-link ${activeNav === item.key ? "active" : ""}`}
              onClick={() => setActiveNav(item.key)}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span className="sidebar-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-footer-icon">🌐</span>
          <div>EARTH OBSERVATION<br />FOR A CLEANER OCEAN</div>
        </div>
      </aside>

      <div className="oil-page">
        <header className="oil-topbar">
          <div className="topbar-left">
            <button
              className="sidebar-toggle"
              type="button"
              onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            >
              <span /><span /><span />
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
            <span><i className="status-dot online" />AI ONLINE</span>
            <span><i className="status-dot online" />AIS ONLINE</span>
            <span><i className="status-dot online" />SAT ONLINE</span>
            <div className="profile-circle">◉</div>
          </div>
        </header>

        <main className="oil-main">
          <div className="page-header">
            <div>
              <div className="page-title"><span className="title-icon">◎</span>OIL SPILL DETECTION</div>
              <div className="page-description">Satellite-based detection and characterization</div>
            </div>
          </div>

          <section className="source-panel">
            <div className="source-section">
              <div className="section-label"><span className="section-number">1.</span>SELECT DATA SOURCE</div>
              <div className="source-options">
                <button
                  className={`source-card ${dataSource === "copernicus" ? "selected" : ""}`}
                  onClick={() => { setDataSource("copernicus"); setAnalysisResult(null); }}
                >
                  <div className="source-icon">◆</div>
                  <div><strong>Copernicus Data Space</strong><span>(Latest Sentinel-1)</span></div>
                </button>

                <button
                  className={`source-card ${dataSource === "upload" ? "selected" : ""}`}
                  onClick={() => { setDataSource("upload"); setAnalysisResult(null); }}
                >
                  <div className="source-icon">↑</div>
                  <div><strong>Upload Image</strong><span>(SAR / TIFF / GeoTIFF)</span></div>
                </button>
              </div>
            </div>

            <div className="input-row">
              {dataSource === "copernicus" ? (
                <>
                  <select className="region-select" value={selectedRegion} onChange={(e) => setSelectedRegion(e.target.value)}>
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
                  <div className="fake-input"><span className="input-icon">📍</span><span>{selectedRegionData.name}</span></div>
                  <div className="fake-input"><span className="input-icon">◎</span><span>{selectedRegionData.lat}, {selectedRegionData.lon}</span></div>
                </>
              ) : (
                <>
                  <div className="fake-input"><span className="input-icon">📄</span><span>{uploadedFile?.name || "No TIFF selected"}</span></div>
                  <div className="fake-input"><span className="input-icon">✓</span><span>{uploadedFile ? "Ready for Analysis" : "Awaiting Upload"}</span></div>
                </>
              )}
            </div>

            <div className="action-section">
              {dataSource === "copernicus" ? (
                <>
                  <button className="primary-button"><span>🛰</span>FETCH LATEST SAR SCENE</button>
                  <small>Will fetch latest Sentinel-1 data from Copernicus</small>
                </>
              ) : (
                <>
                  <label className="primary-button upload-button">
                    <span>↑</span>UPLOAD SAR IMAGE
                    <input type="file" accept=".tif,.tiff,image/tiff" onChange={handleFileChange} />
                  </label>
                  <button className="primary-button analyze-button" onClick={handleAnalyze} disabled={!uploadedFile || loading}>
                    {loading ? "ANALYZING..." : "RUN AI DETECTION"}
                  </button>
                  <small>Supported: TIFF / GeoTIFF</small>
                </>
              )}
            </div>
          </section>

          <section className="info-strip">
            {dataSource === "copernicus" ? (
              <>
                <InfoItem label="AOI / LOCATION" value={selectedRegionData.name} />
                <InfoItem label="SATELLITE" value="Sentinel-1 (SAR)" />
                <InfoItem label="ACQUISITION DATE" value="20 Sep 2026" />
              </>
            ) : (
              <>
                <InfoItem label="FILE NAME" value={uploadedFile?.name || "No File"} />
                <InfoItem label="IMAGE TYPE" value="GeoTIFF SAR" />
                <InfoItem label="STATUS" value={uploadedFile ? "READY" : "WAITING"} />
              </>
            )}
          </section>

          <section className="workspace">
            <div className="workspace-left">
              <div className="view-tabs">
                {[
                  ["satellite", "SATELLITE IMAGE"],
                  ["ai", "AI DETECTION"],
                  ["overlay", "OVERLAY"],
                  ["comparison", "COMPARISON"],
                ].map(([key, label]) => (
                  <button key={key} className={activeView === key ? "active" : ""} onClick={() => setActiveView(key)}>
                    {label}
                  </button>
                ))}
              </div>

              <div
                ref={workspaceRef}
                className="image-workspace responsive-image-workspace"
                style={{ "--abyss-pane-height": `${paneHeight}px` }}
              >
                {loading && (
                  <div className="analysis-overlay">
                    <div className="loader" />
                    <p>Running U-Net inference...</p>
                  </div>
                )}

                <div className="split-view">
                  <ImagePane
                    className="sar-pane"
                    height={paneHeight}
                    label={<><span>▱</span> SAR IMAGE (VV)</>}
                  >
                    {!analysisResult ? (
                      <Placeholder title="NO SAR IMAGE" subtitle="Upload a GeoTIFF and run AI detection" />
                    ) : (
                      <img
                        key={`sar-${imageVersion}`}
                        src={imageUrl(analysisResult.sar_image_url)}
                        alt="SAR satellite image"
                        className="real-sar-image"
                      />
                    )}
                    <MapIndicators />
                  </ImagePane>

                  <ImagePane
                    className="map-pane"
                    height={paneHeight}
                    label={<><span>◎</span> AI OIL SPILL DETECTION</>}
                  >
                    {!analysisResult ? (
                      <Placeholder title="WAITING FOR AI ANALYSIS" subtitle="Run U-Net detection first" />
                    ) : (
                      <>
                        <img
                          key={`overlay-sar-${imageVersion}`}
                          src={imageUrl(analysisResult.sar_image_url)}
                          alt="SAR background"
                          className="real-sar-image"
                        />
                        <img
                          key={`mask-${imageVersion}`}
                          src={imageUrl(analysisResult.prediction_mask_url)}
                          alt="U-Net oil spill prediction"
                          className="real-mask-overlay"
                        />
                        <div className="spill-marker">
                          <span className="marker-dot" />
                          {analysisResult.oil_detected ? "DETECTED OIL SPILL" : "NO OIL SPILL"}
                          {analysisResult.oil_detected && (
                            <strong>Area: {Number(analysisResult.oil_area_km2 || 0).toFixed(2)} km²</strong>
                          )}
                        </div>
                      </>
                    )}
                    <div className="map-controls">
                      <button type="button">+</button><button type="button">−</button><button type="button">◎</button>
                    </div>
                    <MapIndicators />
                  </ImagePane>
                </div>
              </div>

              <div className="bottom-grid">
                <div className="pipeline-panel">
                  <div className="panel-title">▣ DETECTION PIPELINE</div>
                  <div className="pipeline">
                    <PipelineStep number="1." title="SAR Image" subtitle="VV + VH" type="sar" />
                    <div className="pipeline-arrow">→</div>
                    <PipelineStep number="2." title="Preprocessing" subtitle="Normalization" type="preprocess" />
                    <div className="pipeline-arrow">→</div>
                    <PipelineStep number="3." title="U-Net Model" subtitle="Segmentation" type="ai" />
                    <div className="pipeline-arrow">→</div>
                    <PipelineStep number="4." title="Oil Spill Mask" subtitle="Prediction" type="mask" />
                    <div className="pipeline-arrow">→</div>
                    <PipelineStep number="5." title="Statistics" subtitle="Area + Location" type="stats" />
                  </div>
                </div>

                {dataSource === "copernicus" && (
                  <div className="previous-panel">
                    <div className="panel-title">PREVIOUS OBSERVATION</div>
                    <div className="previous-image">
                      <div className="previous-date">14 Sep 2026</div>
                      <div className="previous-placeholder" />
                      <span className="no-spill">NO SPILL DETECTED</span>
                      <button className="expand-button" aria-label="Expand" type="button">⤢</button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <aside className="right-panel">
              <div className="data-card">
                <div className="card-title">◫ DETECTION STATUS</div>
                {!analysisResult ? (
                  <div className="waiting-analysis">Waiting for analysis...</div>
                ) : (
                  <>
                    <div className={`detection-result ${analysisResult.oil_detected ? "" : "neutral"}`}>
                      <span className="check-circle">{analysisResult.oil_detected ? "✓" : "○"}</span>
                      <strong>{analysisResult.oil_detected ? "OIL SPILL DETECTED" : "NO OIL SPILL DETECTED"}</strong>
                    </div>
                    <Metric label="Oil Coverage" value={`${Number(analysisResult.oil_percentage || 0).toFixed(2)}%`} progress />
                    <Metric label="Affected Area" value={`${Number(analysisResult.oil_area_km2 || 0).toFixed(2)} km²`} />
                    <Metric label="Scene Area" value={`${Number(analysisResult.scene_area_km2 || 0).toFixed(2)} km²`} />
                    <Metric label="Center" value={`${Number(analysisResult.center_latitude || 0).toFixed(4)}, ${Number(analysisResult.center_longitude || 0).toFixed(4)}`} />
                  </>
                )}
              </div>

              <div className="data-card">
                <div className="card-title">PREDICTION SUMMARY</div>
                {!analysisResult ? (
                  <div className="waiting-analysis">Upload a SAR image and run analysis.</div>
                ) : (
                  <>
                    <DataRow label="Center Latitude" value={Number(analysisResult.center_latitude || 0).toFixed(4)} />
                    <DataRow label="Center Longitude" value={Number(analysisResult.center_longitude || 0).toFixed(4)} />
                    <DataRow label="Oil Coverage" value={`${Number(analysisResult.oil_percentage || 0).toFixed(2)} %`} />
                    <DataRow label="Affected Area" value={`${Number(analysisResult.oil_area_km2 || 0).toFixed(2)} km²`} />
                    <DataRow label="Scene Area" value={`${Number(analysisResult.scene_area_km2 || 0).toFixed(2)} km²`} />
                  </>
                )}
              </div>

              <div className="data-card">
                <div className="card-title">◫ ADDITIONAL INFO</div>
                <DataRow label="Wind Speed" value="12.4 kn" />
                <DataRow label="Wind Direction" value="NE (45°)" />
                <DataRow label="Sea Surface Temp." value="28.6 °C" />
                <DataRow label="Weather Condition" value="Clear" />
              </div>

              <button className="ais-button" type="button">DETECT SUSPECT VESSELS → <span>→</span></button>
            </aside>
          </section>
        </main>

        <footer className="oil-footer">
          <span>SIH 26143</span><span className="footer-divider">|</span><span>LEVERAGING SATELLITE IMAGERY + AIS DATA</span>
          <div className="footer-status">
            <span><i className="status-dot online" />MODEL READY</span>
            <span><i className="status-dot online" />BACKEND CONNECTED</span>
            <span><i className="status-dot online" />DATABASE CONNECTED</span>
          </div>
        </footer>
      </div>
    </div>
  );
};

const InfoItem = ({ label, value }) => (
  <div className="info-item"><div><label>{label}</label><strong>{value}</strong></div></div>
);

const ImagePane = ({ className, height, label, children }) => (
  <div className={`pane responsive-pane ${className || ""}`} style={{ height: `${height}px` }}>
    <div className="image-label">{label}</div>
    <div className="real-image-container">{children}</div>
  </div>
);

const Placeholder = ({ title, subtitle }) => (
  <div className="image-placeholder"><span>{title}</span><small>{subtitle}</small></div>
);

const MapIndicators = () => (
  <>
    <div className="north-indicator"><span>N</span>▲</div>
    <div className="scale-bar"><span /><small>0</small><small>2.5</small><small>5</small><small>10 km</small></div>
  </>
);

const Metric = ({ label, value, progress }) => {
  const percent = Math.max(0, Math.min(100, parseFloat(value) || 0));
  return (
    <div className="metric">
      <div className="metric-label"><span>{label}</span><strong>{value}</strong></div>
      {progress && <div className="progress-bar"><div style={{ width: `${percent}%` }} /></div>}
    </div>
  );
};

const DataRow = ({ label, value }) => (
  <div className="data-row"><span>{label}</span><strong>{value}</strong></div>
);

const PipelineStep = ({ number, title, subtitle, type }) => (
  <div className="pipeline-step">
    <div className={`pipeline-image ${type || ""}`} />
    <div className="step-caption"><span className="step-number">{number}</span><strong>{title}</strong><span>{subtitle}</span></div>
  </div>
);

export default OilSpillDetection;
