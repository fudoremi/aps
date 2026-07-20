const fs = require('fs');
const shp = require('shpjs');
const turf = require('@turf/turf');

async function processRivers() {
    try {
        console.log('Loading batas administrasi...');
        const batasRaw = fs.readFileSync('geojson/batas_administrasi.geojson', 'utf8');
        const batasGeo = JSON.parse(batasRaw);
        
        let batasPoly = batasGeo;
        if (batasGeo.type === 'FeatureCollection') {
            batasPoly = batasGeo.features[0].geometry;
        } else if (batasGeo.type === 'Feature') {
            batasPoly = batasGeo.geometry;
        }

        console.log('Loading master shapefile...');
        const buffer = fs.readFileSync('sungai_master.zip');
        const geojson = await shp(buffer);

        console.log(`Master shapefile parsed. Total features: ${geojson.features.length}`);
        console.log('Filtering rivers inside Kota Sorong...');

        const filteredFeatures = [];
        for (let i = 0; i < geojson.features.length; i++) {
            const feat = geojson.features[i];
            if (!feat.geometry) continue;
            
            try {
                if (turf.booleanIntersects(feat, batasPoly)) {
                    // Keep original attributes needed for popup
                    filteredFeatures.push(feat);
                }
            } catch(e) {}
            
            if (i % 5000 === 0) console.log(`Processed ${i} / ${geojson.features.length}...`);
        }

        geojson.features = filteredFeatures;
        console.log(`Successfully clipped to ${filteredFeatures.length} river segments inside Kota Sorong.`);

        fs.writeFileSync('geojson/sungai.geojson', JSON.stringify(geojson));
        console.log('Saved to geojson/sungai.geojson');
    } catch (e) {
        console.error('Error processing shapefile:', e);
    }
}

processRivers();
