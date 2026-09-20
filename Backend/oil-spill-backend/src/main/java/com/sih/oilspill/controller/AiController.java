package com.sih.oilspill.controller;

import com.sih.oilspill.service.AiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/predict")
    public ResponseEntity<String> predict(
            @RequestParam("file") MultipartFile file) {

        try {
            File tempFile = File.createTempFile(
                    "oil-spill-",
                    ".tif"
            );

            file.transferTo(tempFile);

            String result = aiService.predict(tempFile);

            tempFile.delete();

            return ResponseEntity.ok(result);

        } catch (Exception e) {
            return ResponseEntity
                    .internalServerError()
                    .body("{\"error\":\"" + e.getMessage() + "\"}");
        }
    }
}