import React, { useState } from "react";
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
  const [activeView, setActiveView] = useState("satellite");
  const [activeNav, setActiveNav] = useState("detection");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
            <div className="aoi-section">
              <div className="section-label">
                <span className="section-number">2.</span>
                AOI &amp; TIME
              </div>

              <div className="input-row">
                <div className="fake-input">
                  <span className="input-icon">●</span>
                  <span>Mumbai Coast, India</span>
                  <span className="input-close">×</span>
                </div>

                <div className="fake-input">
                  <span className="input-icon">▤</span>
                  <span>Latest Available</span>
                  <span className="input-arrow">⌄</span>
                </div>
              </div>
            </div>

            {/* FETCH / UPLOAD */}
            <div className="action-section">
              {dataSource === "copernicus" ? (
                <>
                  <button className="primary-button">
                    <span>⚒</span>
                    FETCH LATEST IMAGE
                  </button>

                  <small>Will fetch latest Sentinel-1 data from Copernicus</small>
                </>
              ) : (
                <>
                  <label className="primary-button upload-button">
                    <span>↑</span>
                    UPLOAD SAR IMAGE
                    <input type="file" accept=".tif,.tiff,.png,.jpg,.jpeg" />
                  </label>

                  <small>Supported: TIFF, GeoTIFF, PNG, JPG</small>
                </>
              )}
            </div>
          </section>

          {/* ================= IMAGE INFORMATION ================= */}
          <section className="info-strip">
            <div className="info-item">
              <span className="info-icon">●</span>

              <div>
                <label>AOI / LOCATION</label>
                <strong>Mumbai Coast, India</strong>
                <small>18.93° N &nbsp; 72.88° E</small>
              </div>
            </div>

            <div className="info-item">
              <span className="info-icon">◆</span>

              <div>
                <label>SATELLITE</label>
                <strong>Sentinel-1 (SAR)</strong>
                <small>VV Polarization</small>
              </div>
            </div>

            <div className="info-item">
              <span className="info-icon">▤</span>

              <div>
                <label>ACQUISITION DATE</label>
                <strong>20 Sep 2026 &nbsp; 10:24 UTC</strong>
                <small>6 days since previous observation</small>
              </div>
            </div>

            <div className="ready-badge">
              <span className="status-dot online"></span>
              DATA READY
            </div>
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
                      title="Input Image"
                      subtitle="(SAR - 2 Channels)"
                      type="sar"
                    />

                    <div className="pipeline-arrow">→</div>

                    <PipelineStep
                      number="2."
                      title="Preprocessing"
                      subtitle="(Noise Reduction)"
                      type="preprocess"
                    />

                    <div className="pipeline-arrow">→</div>

                    <PipelineStep
                      number="3."
                      title="AI Model"
                      subtitle="(Segmentation)"
                      type="ai"
                    />

                    <div className="pipeline-arrow">→</div>

                    <PipelineStep
                      number="4."
                      title="Oil Spill Mask"
                      subtitle="(Binary Output)"
                      type="mask"
                    />
                  </div>
                </div>

                {/* PREVIOUS */}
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
              </div>
            </div>

            {/* ================= RIGHT PANEL ================= */}
            <aside className="right-panel">
              {/* DETECTION STATUS */}
              <div className="data-card">
                <div className="card-title">◫ DETECTION STATUS</div>

                <div className="detection-result">
                  <span className="check-circle">✓</span>
                  <strong>OIL SPILL DETECTED</strong>
                </div>

                <Metric label="Confidence" value="94.2%" progress />
                <Metric label="Spill Area" value="4.82 km²" />
                <Metric label="Perimeter" value="18.4 km" />
                <Metric label="Length (Max)" value="8.7 km" />
                <Metric label="Width (Max)" value="2.1 km" />
                <Metric label="Centroid" value="18.9312° N, 72.8841° E" />
              </div>

              {/* SPILL CHARACTERISTICS */}
              <div className="data-card">
                <div className="card-title">◇ SPILL CHARACTERISTICS</div>

                <DataRow label="Shape" value="Elongated" />
                <DataRow label="Estimated Volume" value="~48,200 m³ (approx.)" />
                <DataRow label="Age (Estimated)" value="1–3 days" />
                <DataRow label="Type" value="Probable Crude Oil" />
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
                PROCEED TO AIS ANALYSIS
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