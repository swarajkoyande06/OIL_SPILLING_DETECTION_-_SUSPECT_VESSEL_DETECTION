import { MapContainer, TileLayer, ImageOverlay } from "react-leaflet";
import "leaflet/dist/leaflet.css";

function OilSpillMap({
  bounds,
  center,
  imageUrl,
}) {
  return (
    <MapContainer
      center={center}
      zoom={7}
      style={{ width: "100%", height: "100%" }}
    >
      {/* Normal geographic map */}
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />

      {/* Original Sentinel-1 image */}
      {imageUrl && bounds && (
        <ImageOverlay
          url={imageUrl}
          bounds={bounds}
          opacity={1}
        />
      )}
    </MapContainer>
  );
}

export default OilSpillMap;