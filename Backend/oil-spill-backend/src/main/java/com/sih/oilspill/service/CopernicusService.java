
package com.sih.oilspill.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.nio.file.Path;
import java.util.Collections;

@Service
public class CopernicusService {

    @Value("${copernicus.client-id}")
    private String clientId;

    @Value("${copernicus.client-secret}")
    private String clientSecret;

    private final RestTemplate restTemplate = new RestTemplate();

    private final ObjectMapper objectMapper =
            new ObjectMapper();


    // =========================================================
    // COPERNICUS URLs
    // =========================================================

    private static final String TOKEN_URL =
            "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";

    private static final String CATALOGUE_URL =
            "https://catalogue.dataspace.copernicus.eu/odata/v1/Products";

    private static final String DOWNLOAD_URL =
            "https://download.dataspace.copernicus.eu/odata/v1/Products";


    // =========================================================
    // GET ACCESS TOKEN
    // =========================================================

    public String getToken() {

        try {

            HttpHeaders headers = new HttpHeaders();

            headers.setContentType(
                    MediaType.APPLICATION_FORM_URLENCODED
            );

            MultiValueMap<String, String> body =
                    new LinkedMultiValueMap<>();

            body.add(
                    "grant_type",
                    "client_credentials"
            );

            body.add(
                    "client_id",
                    clientId.trim()
            );

            body.add(
                    "client_secret",
                    clientSecret.trim()
            );

            HttpEntity<MultiValueMap<String, String>> request =
                    new HttpEntity<>(
                            body,
                            headers
                    );

            ResponseEntity<String> response =
                    restTemplate.exchange(
                            TOKEN_URL,
                            HttpMethod.POST,
                            request,
                            String.class
                    );

            String responseBody =
                    response.getBody();

            if (responseBody == null ||
                    responseBody.isBlank()) {

                throw new RuntimeException(
                        "Copernicus returned an empty token response"
                );
            }

            JsonNode json =
                    objectMapper.readTree(responseBody);

            String token =
                    json.path("access_token").asText("");

            if (token.isBlank()) {

                throw new RuntimeException(
                        "access_token not found in Copernicus response"
                );
            }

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

    public String searchScene(
            double lat,
            double lon
    ) {

        String token =
                getToken();


        // -----------------------------------------------------
        // BOUNDING BOX
        // -----------------------------------------------------

        double minLon = lon - 0.3;
        double minLat = lat - 0.3;

        double maxLon = lon + 0.3;
        double maxLat = lat + 0.3;


        // -----------------------------------------------------
        // WKT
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
        // FILTER
        // -----------------------------------------------------

        String filter =
                "Collection/Name eq 'SENTINEL-1'"
                        + " and "
                        + "Attributes/OData.CSC.StringAttribute/any("
                        + "att:att/Name eq 'productType' "
                        + "and "
                        + "att/OData.CSC.StringAttribute/Value eq 'IW_GRDH_1S-COG'"
                        + ")"
                        + " and "
                        + "OData.CSC.Intersects("
                        + "Footprint,"
                        + "geography'SRID=4326;"
                        + wkt
                        + "')";


        URI uri =
                UriComponentsBuilder
                        .fromUriString(CATALOGUE_URL)
                        .queryParam(
                                "$filter",
                                filter
                        )
                        .queryParam(
                                "$top",
                                5
                        )
                        .queryParam(
                                "$orderby",
                                "ContentDate/Start desc"
                        )
                        .build()
                        .encode()
                        .toUri();


        System.out.println();
        System.out.println(
                "========================================"
        );

        System.out.println(
                "COPERNICUS SENTINEL-1 SEARCH"
        );

        System.out.println(
                "========================================"
        );

        System.out.println(
                "Latitude  : " + lat
        );

        System.out.println(
                "Longitude : " + lon
        );

        System.out.println(
                "URI       : " + uri
        );

        System.out.println(
                "========================================"
        );


        HttpHeaders headers =
                new HttpHeaders();

        headers.setBearerAuth(token);

        headers.setAccept(
                Collections.singletonList(
                        MediaType.APPLICATION_JSON
                )
        );

        HttpEntity<Void> request =
                new HttpEntity<>(headers);


        try {

            ResponseEntity<String> response =
                    restTemplate.exchange(
                            uri,
                            HttpMethod.GET,
                            request,
                            String.class
                    );

            String responseBody =
                    response.getBody();

            if (responseBody == null ||
                    responseBody.isBlank()) {

                return "{\"value\":[]}";
            }

            return responseBody;

        } catch (HttpClientErrorException e) {

            return createErrorJson(
                    e.getResponseBodyAsString()
            );

        } catch (Exception e) {

            return createErrorJson(
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // GET PRODUCT ROOT NODES
    // =========================================================

    public String listProductNodes(
            String productId
    ) {

        if (productId == null ||
                productId.isBlank()) {

            return createErrorJson(
                    "Product ID is empty"
            );
        }

        String token =
                getToken();

        String url =
                DOWNLOAD_URL
                        + "("
                        + productId.trim()
                        + ")/Nodes";


        System.out.println();
        System.out.println(
                "========================================"
        );

        System.out.println(
                "COPERNICUS PRODUCT ROOT NODES"
        );

        System.out.println(
                "========================================"
        );

        System.out.println(
                "URL: " + url
        );


        return executeNodeRequest(
                url,
                token
        );
    }


    // =========================================================
    // GET NODES FROM COPERNICUS URI
    // =========================================================

    public String getNodesFromUri(
            String nodeUri
    ) {

        if (nodeUri == null ||
                nodeUri.isBlank()) {

            return createErrorJson(
                    "Node URI is empty"
            );
        }

        String token =
                getToken();

        System.out.println();
        System.out.println(
                "========================================"
        );

        System.out.println(
                "COPERNICUS NODE URI REQUEST"
        );

        System.out.println(
                "========================================"
        );

        System.out.println(
                "URI: " + nodeUri
        );


        return executeNodeRequest(
                nodeUri.trim(),
                token
        );
    }


    // =========================================================
    // GET CHILD NODES
    //
    // Product
    //    ↓
    // SAFE
    //    ↓
    // measurement / annotation / preview / support
    // =========================================================

    public String listChildNodes(
            String productId,
            String nodeName
    ) {

        if (productId == null ||
                productId.isBlank()) {

            return createErrorJson(
                    "Product ID is empty"
            );
        }

        if (nodeName == null ||
                nodeName.isBlank()) {

            return createErrorJson(
                    "Node name is empty"
            );
        }

        try {

            String rootResponse =
                    listProductNodes(
                            productId.trim()
                    );


            String safeUri =
                    extractFirstNodeUri(
                            rootResponse
                    );


            if (safeUri.isBlank()) {

                return createErrorJson(
                        "Could not find SAFE product node URI"
                );
            }


            // -------------------------------------------------
            // SAFE ROOT
            // -------------------------------------------------

            String safeChildren =
                    getNodesFromUri(
                            safeUri
                    );


            String requestedUri =
                    extractNodeUri(
                            safeChildren,
                            nodeName.trim()
                    );


            if (requestedUri.isBlank()) {

                return createErrorJson(
                        "Could not find node: "
                                + nodeName
                );
            }


            // -------------------------------------------------
            // REQUEST ACTUAL NODE CONTENT
            // -------------------------------------------------

            return getNodesFromUri(
                    requestedUri
            );


        } catch (Exception e) {

            return createErrorJson(
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // GET MEASUREMENT NODES
    // =========================================================

    public String listMeasurementNodes(
            String productId
    ) {

        return listChildNodes(
                productId,
                "measurement"
        );
    }


    // =========================================================
    // GET ANNOTATION NODES
    // =========================================================

    public String listAnnotationNodes(
            String productId
    ) {

        return listChildNodes(
                productId,
                "annotation"
        );
    }


    // =========================================================
    // GET PREVIEW NODES
    // =========================================================

    public String listPreviewNodes(
            String productId
    ) {

        return listChildNodes(
                productId,
                "preview"
        );
    }


    // =========================================================
    // GET SUPPORT NODES
    // =========================================================

    public String listSupportNodes(
            String productId
    ) {

        return listChildNodes(
                productId,
                "support"
        );
    }


    // =========================================================
    // DOWNLOAD MEASUREMENT
    //
    // TEMPORARILY DISABLED
    //
    // This method exists only so the controller compiles.
    // It does NOT download anything from Copernicus.
    //
    // Existing Copernicus search and node APIs are untouched.
    // =========================================================

    public Path downloadMeasurement(
            String productId,
            String polarization
    ) {

        throw new UnsupportedOperationException(
                "Copernicus measurement download is temporarily disabled. "
                        + "Use the Copernicus search and node pipeline."
        );
    }


    // =========================================================
    // GET FIRST NODE URI
    // =========================================================

    public String extractFirstNodeUri(
            String json
    ) {

        try {

            JsonNode root =
                    objectMapper.readTree(json);

            JsonNode result =
                    root.path("result");

            if (!result.isArray() ||
                    result.isEmpty()) {

                return "";
            }

            return result
                    .get(0)
                    .path("Nodes")
                    .path("uri")
                    .asText("");

        } catch (Exception e) {

            return "";
        }
    }


    // =========================================================
    // FIND NODE URI BY NAME
    // =========================================================

    public String extractNodeUri(
            String json,
            String nodeName
    ) {

        try {

            JsonNode root =
                    objectMapper.readTree(json);

            JsonNode result =
                    root.path("result");

            if (!result.isArray()) {

                return "";
            }


            for (JsonNode node : result) {

                String name =
                        node.path("Name")
                                .asText("");

                if (name.equalsIgnoreCase(
                        nodeName
                )) {

                    return node
                            .path("Nodes")
                            .path("uri")
                            .asText("");
                }
            }

            return "";

        } catch (Exception e) {

            return "";
        }
    }


    // =========================================================
    // EXTRACT FIRST PRODUCT ID
    // =========================================================

    public String extractFirstProductId(
            String json
    ) {

        try {

            JsonNode root =
                    objectMapper.readTree(json);

            JsonNode value =
                    root.path("value");

            if (!value.isArray() ||
                    value.isEmpty()) {

                return "";
            }

            return value
                    .get(0)
                    .path("Id")
                    .asText("");

        } catch (Exception e) {

            return "";
        }
    }


    // =========================================================
    // EXTRACT FIRST PRODUCT NAME
    // =========================================================

    public String extractFirstProductName(
            String json
    ) {

        try {

            JsonNode root =
                    objectMapper.readTree(json);

            JsonNode value =
                    root.path("value");

            if (!value.isArray() ||
                    value.isEmpty()) {

                return "";
            }

            return value
                    .get(0)
                    .path("Name")
                    .asText("");

        } catch (Exception e) {

            return "";
        }
    }


    // =========================================================
    // EXECUTE NODE REQUEST
    // =========================================================

    private String executeNodeRequest(
            String url,
            String token
    ) {

        HttpHeaders headers =
                new HttpHeaders();

        headers.setBearerAuth(token);

        headers.setAccept(
                Collections.singletonList(
                        MediaType.APPLICATION_JSON
                )
        );

        HttpEntity<Void> request =
                new HttpEntity<>(headers);


        try {

            ResponseEntity<String> response =
                    restTemplate.exchange(
                            url,
                            HttpMethod.GET,
                            request,
                            String.class
                    );


            System.out.println(
                    "Copernicus Nodes HTTP STATUS: "
                            + response.getStatusCode()
            );


            String responseBody =
                    response.getBody();


            if (responseBody == null ||
                    responseBody.isBlank()) {

                return "{\"result\":[]}";
            }


            return responseBody;


        } catch (HttpClientErrorException e) {

            System.out.println(
                    "Copernicus Nodes HTTP ERROR: "
                            + e.getStatusCode()
            );

            System.out.println(
                    e.getResponseBodyAsString()
            );


            return createErrorJson(
                    e.getResponseBodyAsString()
            );


        } catch (Exception e) {

            e.printStackTrace();

            return createErrorJson(
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // ERROR JSON
    // =========================================================

    private String createErrorJson(
            String message
    ) {

        return "{\"error\":\""
                + escapeJson(message)
                + "\"}";
    }


    // =========================================================
    // ESCAPE JSON
    // =========================================================

    private String escapeJson(
            String value
    ) {

        if (value == null) {

            return "Unknown error";
        }

        return value
                .replace(
                        "\\",
                        "\\\\"
                )
                .replace(
                        "\"",
                        "\\\""
                )
                .replace(
                        "\n",
                        "\\n"
                )
                .replace(
                        "\r",
                        "\\r"
                )
                .replace(
                        "\t",
                        "\\t"
                );
    }
}
