export const getApiUrl = (endpoint: string = "") => {
  let baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";
  // Remove trailing slash if any
  baseUrl = baseUrl.replace(/\/+$/, "");
  // Ensure endpoint starts with slash if not empty
  const path = endpoint ? (endpoint.startsWith("/") ? endpoint : `/${endpoint}`) : "";
  return `${baseUrl}${path}`;
};

export const getWsUrl = () => {
  const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080/ws";
  return wsUrl;
};
