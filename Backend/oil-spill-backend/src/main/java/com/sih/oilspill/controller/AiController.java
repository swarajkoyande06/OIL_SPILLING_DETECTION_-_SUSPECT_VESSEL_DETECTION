package com.sih.oilspill.controller;

import com.sih.oilspill.service.AiService;
import com.sih.oilspill.service.SpillService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;

@RestController
@CrossOrigin(origins = "*")
@RequestMapping("/api/ai")
public class AiController {

    private final AiService aiService;
    private final SpillService spillService;

    public AiController(
            AiService aiService,
            SpillService spillService
    ) {
        this.aiService = aiService;
        this.spillService = spillService;
    }

    @PostMapping("/predict")
    public ResponseEntity<String> predict(
            @RequestParam("file") MultipartFile file
    ) {

        try {

            File tempFile =
                    File.createTempFile(
                            "oil-spill-",
                            ".tif"
                    );

            file.transferTo(tempFile);

            String result =
                    aiService.predict(tempFile);

            spillService.saveLatest(result);

            tempFile.delete();

            return ResponseEntity.ok(result);

        } catch (Exception e) {

            return ResponseEntity
                    .internalServerError()
                    .body(
                            "{\"error\":\""
                                    + e.getMessage()
                                    + "\"}"
                    );
        }
    }
}