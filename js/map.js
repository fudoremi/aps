/* ========================================
   map.js — Leaflet Map Initialization
   ======================================== */

const map = L.map('map', {
  center: [-0.876, 131.256],
  zoom: 12,
  maxZoom: 22,
  zoomControl: false,
  attributionControl: false
});

L.control.zoom({ position: 'bottomright' }).addTo(map);

// ===== BASE LAYERS =====
const cartoDark = L.tileLayer(
  'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 22,
    maxNativeZoom: 19
  }
);

const osmStandard = L.tileLayer(
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 22,
    maxNativeZoom: 19
  }
);

const satellite = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  {
    attribution: '&copy; Esri, Maxar, Earthstar Geographics',
    maxZoom: 22,
    maxNativeZoom: 18
  }
);

// Default: OSM Standard for detailed labels
osmStandard.addTo(map);

const baseMaps = {
  'OpenStreetMap': osmStandard,
  'CartoDB Dark': cartoDark,
  'Satelit (Esri)': satellite
};

window.GIS = { map, baseMaps };
