const API_BASE_URL = "http://localhost:8080/api";

export async function checkBackendHealth() {
  const response = await fetch(`${API_BASE_URL}/health`);

  if (!response.ok) {
    throw new Error("Backend health check failed");
  }

  return response.text();
}

export async function predictOilSpill(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/ai/predict`, {
    method: "POST",
    body: formData,
  });

  const result = await response.text();

  if (!response.ok) {
    throw new Error(result || "Oil spill prediction failed");
  }

  // Your current AiController returns String,
  // so we first try to interpret it as JSON.
  try {
    return JSON.parse(result);
  } catch {
    return result;
  }
}