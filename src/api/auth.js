import api from "./axios";

export default {
  oauthLogin: (accessToken) => api.post("/auth/oauth", { access_token: accessToken }),
};
