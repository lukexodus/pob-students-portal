import React, { createContext, useContext, useState, useEffect } from 'react';
import { isLoggedIn, logout } from '../../services/auth';
import bcrypt from 'bcryptjs';
import axios from 'axios';
import useUpdateEffect from '../hooks/useUpdateEffect';

const MapContext = createContext(null);

export function MapProvider(props) {
  const [map, setMap] = useState(null);

  useEffect(() => {
    const mapObject = localStorage.getItem('map');
    const storedMap = JSON.parse(mapObject);
    const hash = localStorage.getItem('mapHash');

    async function checkMapAndHash() {
      let result;
      try {
          result = await bcrypt.compare(mapObject, hash)
      } catch (err) {
          throw err
      }

      if (result) {
        console.log("Map data is valid.")
        setMap(storedMap);
      } else {
        console.log("Map data has been tampered with. Fetching data...")

        let map = {};
        axios.get('/api/v1/data', {
            params: {dataToFetch: JSON.stringify(['sections', 'subjects'])}
        })
        .then(res => {
            if (res.data.success) {
                map.sections = res.data.sections;
                map.subjects = res.data.subjects;
                setMap(map);
            } else {
                console.log(res.data.msg);
            }
            console.log(res.data);
        })
        .catch(err => {
            console.log(err);
        })
      }
    }

    // Assuming that the maps are only needed for logged in users
    // Change this if necessary
    if (isLoggedIn()) {
        if (storedMap && hash) {
            checkMapAndHash();
        } else {
            console.log("Map data unavailable. Fetching data...")
            let map = {};
            axios.get('/api/v1/data', {
                params: {dataToFetch: JSON.stringify(['sections', 'subjects'])}
            })
            .then(res => {
                if (res.data.success) {
                    map.sections = res.data.sections;
                    map.subjects = res.data.subjects;
                    setMap(map);
                } else {
                    console.log(res.data.msg);
                }
                console.log(res.data);
            })
            .catch(err => {
                console.log(err);
            })
        }
    }
  }, []);

  useUpdateEffect(() => {
    let mapStringified;
    async function storeMapHash() {
        let hash;
        try {
            hash = await bcrypt.hash(mapStringified, 8)
        } catch (err) {
            throw err
        }

        localStorage.setItem('mapHash', hash);
    }

    if (map) {
        mapStringified = JSON.stringify(map);
        localStorage.setItem('map', mapStringified);
        storeMapHash()
    }
  }, [map]);

  return (
    <MapContext.Provider value={{ map, setMap }}>
        {props.children}
    </MapContext.Provider>
  );
}

export function useMap() {
  return useContext(MapContext);
}
