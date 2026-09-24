package com.sih.oilspill.model;

public class SpillRecord {

    private String spillId;
    private String predictionJson;

    public SpillRecord(String spillId, String predictionJson) {
        this.spillId = spillId;
        this.predictionJson = predictionJson;
    }

    public String getSpillId() {
        return spillId;
    }

    public String getPredictionJson() {
        return predictionJson;
    }
}