package com.sih.oilspill.controller;

import com.sih.oilspill.service.CopernicusService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/copernicus")
public class CopernicusController {

    private final CopernicusService copernicusService;

    public CopernicusController(CopernicusService copernicusService) {
        this.copernicusService = copernicusService;
    }

    
    @GetMapping("/search-scene")
    public ResponseEntity<String> searchScene(
        @RequestParam double lat,
        @RequestParam double lon
    ) {
        return ResponseEntity.ok(
            copernicusService.searchScene(
                    lat,
                    lon
            )
        );
    }
}