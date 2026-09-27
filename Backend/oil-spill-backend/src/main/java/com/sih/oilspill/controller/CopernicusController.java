package com.sih.oilspill.controller;

import com.sih.oilspill.service.CopernicusService;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.file.Path;

@RestController
@RequestMapping("/api/copernicus")
public class CopernicusController {

    private final CopernicusService copernicusService;


    // =========================================================
    // CONSTRUCTOR
    // =========================================================

    public CopernicusController(
            CopernicusService copernicusService
    ) {

        this.copernicusService =
                copernicusService;
    }


    // =========================================================
    // SEARCH LATEST SENTINEL-1 IMAGE
    // =========================================================

    @GetMapping("/search-scene")
    public ResponseEntity<String> searchScene(
            @RequestParam double lat,
            @RequestParam double lon
    ) {

        try {

            if (lat < -90 || lat > 90) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "Latitude must be between -90 and 90"
                );
            }

            if (lon < -180 || lon > 180) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "Longitude must be between -180 and 180"
                );
            }


            String result =
                    copernicusService.searchScene(
                            lat,
                            lon
                    );


            return ResponseEntity.ok(result);


        } catch (Exception e) {

            e.printStackTrace();

            return errorResponse(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // GET PRODUCT ROOT NODES
    // =========================================================

    @GetMapping("/product-nodes")
    public ResponseEntity<String> listProductNodes(
            @RequestParam String productId
    ) {

        try {

            if (productId == null ||
                    productId.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "productId is required"
                );
            }


            String result =
                    copernicusService.listProductNodes(
                            productId.trim()
                    );


            return ResponseEntity.ok(result);


        } catch (Exception e) {

            e.printStackTrace();

            return errorResponse(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // GET MEASUREMENT NODES
    // =========================================================

    @GetMapping("/measurement-nodes")
    public ResponseEntity<String> listMeasurementNodes(
            @RequestParam String productId
    ) {

        try {

            if (productId == null ||
                    productId.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "productId is required"
                );
            }


            String result =
                    copernicusService.listMeasurementNodes(
                            productId.trim()
                    );


            return ResponseEntity.ok(result);


        } catch (Exception e) {

            e.printStackTrace();

            return errorResponse(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // DOWNLOAD MEASUREMENT TIFF
    //
    // Example:
    //
    // /api/copernicus/download-measurement
    // ?productId=005ba8e1-...
    // &polarization=VV
    //
    // =========================================================

    @GetMapping("/download-measurement")
    public ResponseEntity<?> downloadMeasurement(
            @RequestParam String productId,
            @RequestParam String polarization
    ) {

        try {

            if (productId == null ||
                    productId.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "productId is required"
                );
            }


            if (polarization == null ||
                    polarization.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "polarization is required. Use VV or VH."
                );
            }


            String pol =
                    polarization
                            .trim()
                            .toUpperCase();


            if (!pol.equals("VV") &&
                    !pol.equals("VH")) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "polarization must be VV or VH"
                );
            }


            Path downloadedFile =
                    copernicusService.downloadMeasurement(
                            productId.trim(),
                            pol
                    );


            Resource resource =
                    new FileSystemResource(
                            downloadedFile
                    );


            String fileName =
                    downloadedFile
                            .getFileName()
                            .toString();


            return ResponseEntity.ok()
                    .contentType(
                            MediaType.APPLICATION_OCTET_STREAM
                    )
                    .contentLength(
                            downloadedFile.toFile().length()
                    )
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\""
                                    + fileName
                                    + "\""
                    )
                    .body(resource);


        } catch (IllegalArgumentException e) {

            return errorResponse(
                    HttpStatus.BAD_REQUEST,
                    e.getMessage()
            );


        } catch (Exception e) {

            e.printStackTrace();

            return errorResponse(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // PREVIEW NODES
    // =========================================================

    @GetMapping("/preview-nodes")
    public ResponseEntity<String> listPreviewNodes(
            @RequestParam String productId
    ) {

        try {

            if (productId == null ||
                    productId.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "productId is required"
                );
            }


            String result =
                    copernicusService.listPreviewNodes(
                            productId.trim()
                    );


            return ResponseEntity.ok(result);


        } catch (Exception e) {

            e.printStackTrace();

            return errorResponse(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // ANNOTATION NODES
    // =========================================================

    @GetMapping("/annotation-nodes")
    public ResponseEntity<String> listAnnotationNodes(
            @RequestParam String productId
    ) {

        try {

            if (productId == null ||
                    productId.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "productId is required"
                );
            }


            String result =
                    copernicusService.listAnnotationNodes(
                            productId.trim()
                    );


            return ResponseEntity.ok(result);


        } catch (Exception e) {

            e.printStackTrace();

            return errorResponse(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // SUPPORT NODES
    // =========================================================

    @GetMapping("/support-nodes")
    public ResponseEntity<String> listSupportNodes(
            @RequestParam String productId
    ) {

        try {

            if (productId == null ||
                    productId.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "productId is required"
                );
            }


            String result =
                    copernicusService.listSupportNodes(
                            productId.trim()
                    );


            return ResponseEntity.ok(result);


        } catch (Exception e) {

            e.printStackTrace();

            return errorResponse(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // GENERIC CHILD NODES
    // =========================================================

    @GetMapping("/child-nodes")
    public ResponseEntity<String> listChildNodes(
            @RequestParam String productId,
            @RequestParam String nodeName
    ) {

        try {

            if (productId == null ||
                    productId.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "productId is required"
                );
            }


            if (nodeName == null ||
                    nodeName.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "nodeName is required"
                );
            }


            String result =
                    copernicusService.listChildNodes(
                            productId.trim(),
                            nodeName.trim()
                    );


            return ResponseEntity.ok(result);


        } catch (Exception e) {

            e.printStackTrace();

            return errorResponse(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // NODES FROM COPERNICUS URI
    // =========================================================

    @GetMapping("/nodes-from-uri")
    public ResponseEntity<String> getNodesFromUri(
            @RequestParam String nodeUri
    ) {

        try {

            if (nodeUri == null ||
                    nodeUri.isBlank()) {

                return errorResponse(
                        HttpStatus.BAD_REQUEST,
                        "nodeUri is required"
                );
            }


            String result =
                    copernicusService.getNodesFromUri(
                            nodeUri.trim()
                    );


            return ResponseEntity.ok(result);


        } catch (Exception e) {

            e.printStackTrace();

            return errorResponse(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    e.getMessage()
            );
        }
    }


    // =========================================================
    // HEALTH CHECK
    // =========================================================

    @GetMapping("/health")
    public ResponseEntity<String> health() {

        return ResponseEntity.ok(
                "{"
                        + "\"status\":\"UP\","
                        + "\"service\":\"Copernicus Sentinel-1 Service\""
                        + "}"
        );
    }


    // =========================================================
    // ERROR RESPONSE
    // =========================================================

    private ResponseEntity<String> errorResponse(
            HttpStatus status,
            String message
    ) {

        return ResponseEntity
                .status(status)
                .contentType(
                        MediaType.APPLICATION_JSON
                )
                .body(
                        "{"
                                + "\"error\":\""
                                + escapeJson(message)
                                + "\""
                                + "}"
                );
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
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }
}