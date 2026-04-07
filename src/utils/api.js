export const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ||
  "http://192.168.60.31:4000";

export const buildApiUrl = (path = "") => {
  if (!path) return API_BASE_URL;
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
};


