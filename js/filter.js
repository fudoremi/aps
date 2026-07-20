/* ========================================
   filter.js — Wilayah (Distrik) & Potensi Filter
   ======================================== */

(function () {
  const { map } = window.GIS;

  let distrikFeatures = [];        // All Distrik boundary features
  let allBanjirFeatures = [];      // All original flood features
  let allSungaiFeatures = [];      // All original river features

  let filteredBanjirLayer = null;  // Currently rendered filtered layer
  let filteredSungaiLayer = null;  
  
  let distrikBoundaryHighlight = null; // Red dashed outline of selected Distrik

  // Wait for layers to be fully loaded
  window.addEventListener('layersLoaded', async function (e) {
    const loaded = e.detail;
    if (!loaded || loaded.length === 0) return;

    // Fetch Distrik data manually for the dropdown (hidden from layers list)
    try {
        const res = await fetch('geojson/distrik_sorong.geojson');
        const data = await res.json();
        distrikFeatures = (data.features || []).sort((a, b) => {
            const nameA = a.properties.KECAMATAN || '';
            const nameB = b.properties.KECAMATAN || '';
            return nameA.localeCompare(nameB);
        });
        populateWilayahDropdown();
    } catch(err) {
        console.error("Failed to load distrik data for filter:", err);
    }

    // Get flood data
    const banjirEntry = loaded.find(r => r.name.includes('Potensi Banjir'));
    if (banjirEntry && banjirEntry.data) {
      allBanjirFeatures = banjirEntry.data.features || [];
    }

    // Get river data
    const sungaiEntry = loaded.find(r => r.name.includes('Jaringan Sungai'));
    if (sungaiEntry && sungaiEntry.data) allSungaiFeatures = sungaiEntry.data.features || [];

    // Activate event listeners
    const filterWilayah = document.getElementById('filterWilayah');
    const filterPotensi = document.getElementById('filterPotensi');

    if (filterWilayah) filterWilayah.addEventListener('change', applyFilters);
    if (filterPotensi) filterPotensi.addEventListener('change', applyFilters);
  });

  // Populate the Wilayah (Distrik) dropdown from distrik geojson
  function populateWilayahDropdown() {
    const select = document.getElementById('filterWilayah');
    if (!select) return;

    distrikFeatures.forEach(function (feature, index) {
      const option = document.createElement('option');
      option.value = index;
      option.textContent = feature.properties.KECAMATAN || ('Kecamatan ' + (index + 1));
      select.appendChild(option);
    });
  }

  // Core filter logic
  function applyFilters() {
    const selectedDistrikIndex = document.getElementById('filterWilayah').value;
    const selectedPotensi = document.getElementById('filterPotensi').value;

    let selectedDistrikName = null;
    let selectedDistrikPolygon = null;

    if (selectedDistrikIndex !== '') {
        selectedDistrikPolygon = distrikFeatures[parseInt(selectedDistrikIndex)];
        if (selectedDistrikPolygon) {
            selectedDistrikName = selectedDistrikPolygon.properties.KECAMATAN;
        }
    }

    // --- 1. Clean up previous highlight ---
    if (distrikBoundaryHighlight) {
      map.removeLayer(distrikBoundaryHighlight);
      distrikBoundaryHighlight = null;
    }

    // --- 2. Filter data ---
    let filteredBanjir = allBanjirFeatures.filter(function (f) {
      // Potensi filter (if selected, must match)
      // Note: myweb data uses Tingkat_Kerawanan or 'Tingkat Ke'. Our logic might need both.
      let potensi = f.properties.potensi || f.properties.Tingkat_Kerawanan || f.properties['Tingkat Ke'] || 'Rendah';
      if (selectedPotensi !== '' && potensi !== selectedPotensi) {
        return false;
      }
      
      // Distrik filter
      if (selectedDistrikName && f.properties.KECAMATAN !== selectedDistrikName) {
        return false;
      }
      return true;
    });

    let filteredSungai = allSungaiFeatures.filter(function (f) { 
      if (!selectedDistrikName) return true;
      if (f.properties && f.properties.distrik_list) {
          return f.properties.distrik_list.includes(selectedDistrikName);
      }
      return true; // fallback if no tag
    });

    // --- 3. Re-render filtered flood layer ---
    const banjirEntry = window.GIS.loadedLayers['Potensi Banjir'];
    if (banjirEntry) {
      if (map.hasLayer(banjirEntry.layer)) map.removeLayer(banjirEntry.layer);
      if (filteredBanjirLayer) map.removeLayer(filteredBanjirLayer);

      filteredBanjirLayer = L.geoJSON(
        { type: 'FeatureCollection', features: filteredBanjir },
        {
          style: window.GIS.styleBanjir,
          onEachFeature: window.GIS.onEachBanjirFeature,
          pointToLayer: function (feature, latlng) {
            return L.circleMarker(latlng, { radius: 0, opacity: 0, fillOpacity: 0 });
          }
        }
      ).addTo(map);
      filteredBanjirLayer.bringToBack();

      banjirEntry.layer = filteredBanjirLayer;

      var layerRow = document.querySelector('[data-layer="Potensi Banjir"]');
      if (layerRow && !layerRow.classList.contains('active')) {
        layerRow.classList.add('active');
      }
    }

    // --- 4. Re-render filtered river layer ---
    const sungaiEntry = window.GIS.loadedLayers['Jaringan Sungai'];
    if (sungaiEntry) {
        if (map.hasLayer(sungaiEntry.layer)) map.removeLayer(sungaiEntry.layer);
        if (filteredSungaiLayer) map.removeLayer(filteredSungaiLayer);

        filteredSungaiLayer = L.geoJSON(
            { type: 'FeatureCollection', features: filteredSungai },
            {
                style: window.GIS.styleSungai,
                onEachFeature: window.GIS.onEachSungaiFeature,
                pointToLayer: function(feature, latlng) {
                    return L.circleMarker(latlng, { radius: 0, opacity: 0, fillOpacity: 0 });
                }
            }
        ).addTo(map);

        sungaiEntry.layer = filteredSungaiLayer;

        var sungaiRow = document.querySelector('[data-layer="Jaringan Sungai"]');
        if (sungaiRow && !sungaiRow.classList.contains('active')) {
            sungaiRow.classList.add('active');
        }
    }

    // --- 5. Handle Wilayah (Distrik) selection outline & zoom ---
    if (selectedDistrikPolygon) {
      // Draw red dashed boundary around selected Distrik
      distrikBoundaryHighlight = L.geoJSON(selectedDistrikPolygon, {
        style: {
          color: '#ef4444',
          weight: 3,
          fillOpacity: 0,
          dashArray: '6, 6',
          opacity: 0.9
        },
        interactive: false
      }).addTo(map);

      // Auto-zoom to selected Distrik bounds
      map.fitBounds(distrikBoundaryHighlight.getBounds(), { padding: [30, 30] });
    } else {
      // No wilayah selected: zoom out to show all flood data
      if (filteredBanjirLayer && filteredBanjir.length > 0) {
        map.fitBounds(filteredBanjirLayer.getBounds(), { padding: [40, 40] });
      }
    }

    // --- 6. Update stats card with filtered data ---
    if (window.GIS.renderStats) {
      window.GIS.renderStats({ features: filteredBanjir });
    }
  }
})();
