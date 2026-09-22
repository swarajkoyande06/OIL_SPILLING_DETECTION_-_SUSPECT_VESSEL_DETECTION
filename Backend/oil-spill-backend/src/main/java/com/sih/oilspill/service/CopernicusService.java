package com.sih.oilspill.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.Collections;

@Service
public class CopernicusService {

    @Value("${copernicus.client-id}")
    private String clientId;

    @Value("${copernicus.client-secret}")
    private String clientSecret;

    private final RestTemplate restTemplate = new RestTemplate();

    private static final String TOKEN_URL =
            "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";

    private static final String CATALOGUE_URL =
            "https://catalogue.dataspace.copernicus.eu/odata/v1/Products";


    // =========================================================
    // GET COPERNICUS ACCESS TOKEN
    // =========================================================

    public String getToken() {

        try {

            HttpHeaders headers = new HttpHeaders();

            headers.setContentType(
                    MediaType.APPLICATION_FORM_URLENCODED
            );

            MultiValueMap<String, String> body =
                    new LinkedMultiValueMap<>();

            body.add("grant_type", "client_credentials");
            body.add("client_id", clientId.trim());
            body.add("client_secret", clientSecret.trim());

            HttpEntity<MultiValueMap<String, String>> request =
                    new HttpEntity<>(body, headers);

            ResponseEntity<String> response =
                    restTemplate.exchange(
                            TOKEN_URL,
                            HttpMethod.POST,
                            request,
                            String.class
                    );

            String responseBody = response.getBody();

            if (responseBody == null || responseBody.isBlank()) {
                throw new RuntimeException(
                        "Copernicus returned an empty token response"
                );
            }

            int start =
                    responseBody.indexOf("\"access_token\":\"");

            if (start == -1) {
                throw new RuntimeException(
                        "access_token not found in Copernicus response"
                );
            }

            start += "\"access_token\":\"".length();

            int end =
                    responseBody.indexOf("\"", start);

            if (end == -1) {
                throw new RuntimeException(
                        "Invalid Copernicus token response"
                );
            }

            String token =
                    responseBody.substring(start, end);

            System.out.println(
                    "Copernicus token obtained successfully."
            );

            return token;

        } catch (HttpClientErrorException e) {

            throw new RuntimeException(
                    "Copernicus authentication failed. HTTP "
                            + e.getStatusCode()
                            + ": "
                            + e.getResponseBodyAsString(),
                    e
            );

        } catch (Exception e) {

            throw new RuntimeException(
                    "Failed to get Copernicus token: "
                            + e.getMessage(),
                    e
            );
        }
    }


    // =========================================================
    // SEARCH SENTINEL-1 SCENES
    // =========================================================

    public String searchScene(double lat, double lon) {

        String token = getToken();

        // -----------------------------------------------------
        // Create bounding box around requested coordinates
        // -----------------------------------------------------

        double minLon = lon - 0.3;
        double minLat = lat - 0.3;

        double maxLon = lon + 0.3;
        double maxLat = lat + 0.3;


        // -----------------------------------------------------
        // Create WKT polygon
        // -----------------------------------------------------

        String wkt =
                "POLYGON(("
                        + minLon + " " + minLat + ","
                        + maxLon + " " + minLat + ","
                        + maxLon + " " + maxLat + ","
                        + minLon + " " + maxLat + ","
                        + minLon + " " + minLat
                        + "))";


        // -----------------------------------------------------
        // Copernicus OData filter
        // -----------------------------------------------------

        String filter =
                "Collection/Name eq 'SENTINEL-1'"
                        + " and "
                        + "OData.CSC.Intersects("
                        + "Footprint,"
                        + "geography'SRID=4326;"
                        + wkt
                        + "')";


        // -----------------------------------------------------
        // IMPORTANT:
        //
        // Keep URI as java.net.URI.
        // Do NOT call toUriString().
        // -----------------------------------------------------

        URI uri =
                UriComponentsBuilder
                        .fromUriString(CATALOGUE_URL)
                        .queryParam("$filter", filter)
                        .queryParam("$top", 20)
                        .queryParam(
                                "$orderby",
                                "ContentDate/Start desc"
                        )
                        .build()
                        .encode()
                        .toUri();


        // -----------------------------------------------------
        // Debug information
        // -----------------------------------------------------

        System.out.println();
        System.out.println("========================================");
        System.out.println("COPERNICUS SENTINEL-1 SEARCH");
        System.out.println("========================================");

        System.out.println("Latitude  : " + lat);
        System.out.println("Longitude : " + lon);

        System.out.println("Min Lon   : " + minLon);
        System.out.println("Min Lat   : " + minLat);

        System.out.println("Max Lon   : " + maxLon);
        System.out.println("Max Lat   : " + maxLat);

        System.out.println("WKT       : " + wkt);

        System.out.println("Filter    : " + filter);

        System.out.println("URI       : " + uri);

        System.out.println("========================================");


        // -----------------------------------------------------
        // HTTP headers
        // -----------------------------------------------------

        HttpHeaders headers = new HttpHeaders();

        headers.setBearerAuth(token);

        headers.setAccept(
                Collections.singletonList(
                        MediaType.APPLICATION_JSON
                )
        );


        HttpEntity<Void> request =
                new HttpEntity<>(headers);


        // -----------------------------------------------------
        // Request Copernicus catalogue
        // -----------------------------------------------------

        try {

            ResponseEntity<String> response =
                    restTemplate.exchange(
                            uri,
                            HttpMethod.GET,
                            request,
                            String.class
                    );


            System.out.println(
                    "Copernicus HTTP STATUS: "
                            + response.getStatusCode()
            );


            String responseBody =
                    response.getBody();


            if (responseBody == null ||
                    responseBody.isBlank()) {

                System.out.println(
                        "Copernicus returned an empty response."
                );

                return "{\"value\":[]}";
            }


            System.out.println(
                    "Copernicus response received successfully."
            );


            return responseBody;


        } catch (HttpClientErrorException e) {

            System.out.println();
            System.out.println("========================================");
            System.out.println("COPERNICUS ERROR");
            System.out.println("========================================");

            System.out.println(
                    "HTTP STATUS: "
                            + e.getStatusCode()
            );

            System.out.println(
                    "ERROR BODY: "
                            + e.getResponseBodyAsString()
            );


            return "{\"error\":\""
                    + escapeJson(
                            e.getResponseBodyAsString()
                    )
                    + "\"}";


        } catch (Exception e) {

            e.printStackTrace();

            return "{\"error\":\""
                    + escapeJson(
                            e.getMessage()
                    )
                    + "\"}";
        }
    }


    // =========================================================
    // ESCAPE JSON
    // =========================================================

    private String escapeJson(String value) {

        if (value == null) {
            return "";
        }

        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"");
    }
}