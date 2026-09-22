package com.sih.oilspill.controller;

import com.sih.oilspill.service.LocationService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/location")
@CrossOrigin(origins = "*")
public class LocationController {

    private final LocationService locationService;

    public LocationController(LocationService locationService) {
        this.locationService = locationService;
    }

    @GetMapping("/search")
    public Map<String, Object> search(
            @RequestParam String q
    ) {
        return locationService.searchLocation(q);
    }
}