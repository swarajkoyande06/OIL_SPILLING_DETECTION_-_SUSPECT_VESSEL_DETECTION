package com.sih.oilspill.controller;

import com.sih.oilspill.service.SpillService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = "*")
public class SpillController {

    private final SpillService spillService;

    public SpillController(
            SpillService spillService
    ) {
        this.spillService = spillService;
    }

    @GetMapping("/latest")
    public ResponseEntity<String> latestPrediction() {

        String prediction =
                spillService.getLatest();

        if (prediction == null) {
            return ResponseEntity
                    .ok("{\"message\":\"No prediction available\"}");
        }

        return ResponseEntity.ok(prediction);
    }
}