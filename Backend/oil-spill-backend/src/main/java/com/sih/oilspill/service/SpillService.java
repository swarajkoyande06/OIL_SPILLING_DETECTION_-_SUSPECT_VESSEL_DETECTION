package com.sih.oilspill.service;

import org.springframework.stereotype.Service;

@Service
public class SpillService {

    private String latestPrediction;

    public void saveLatest(
            String prediction
    ) {
        latestPrediction = prediction;
    }

    public String getLatest() {
        return latestPrediction;
    }
}