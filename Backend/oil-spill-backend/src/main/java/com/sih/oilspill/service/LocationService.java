package com.sih.oilspill.service;

import org.json.JSONArray;
import org.json.JSONObject;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

@Service
public class LocationService {

    private final RestTemplate restTemplate = new RestTemplate();

    public Map<String, Object> searchLocation(String query) {

        String url =
                "https://nominatim.openstreetmap.org/search?q="
                        + query
                        + "&format=json&limit=1";

        HttpHeaders headers = new HttpHeaders();
        headers.set("User-Agent", "ABYSS-OilSpill-System");

        HttpEntity<String> entity = new HttpEntity<>(headers);

        ResponseEntity<String> response =
                restTemplate.exchange(
                        url,
                        HttpMethod.GET,
                        entity,
                        String.class
                );

        JSONArray arr =
                new JSONArray(response.getBody());

        Map<String, Object> result =
                new HashMap<>();

        if (!arr.isEmpty()) {

            JSONObject obj = arr.getJSONObject(0);

            result.put(
                    "name",
                    obj.getString("display_name")
            );

            result.put(
                    "lat",
                    Double.parseDouble(
                            obj.getString("lat")
                    )
            );

            result.put(
                    "lon",
                    Double.parseDouble(
                            obj.getString("lon")
                    )
            );
        }

        return result;
    }
}