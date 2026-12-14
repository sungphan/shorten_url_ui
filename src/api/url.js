import api from "./axios";

function absoluteShortURL(value) {
  return typeof value === "string" && !/^[a-z][a-z\d+.-]*:\/\//i.test(value)
    ? `${window.location.protocol}//${value}`
    : value;
}

function normalizeResponse(response) {
  const data = response.data;
  if (data?.url) data.url = absoluteShortURL(data.url);
  if (data?.link?.short_url) data.link.short_url = absoluteShortURL(data.link.short_url);
  if (Array.isArray(data?.links)) {
    for (const link of data.links) link.short_url = absoluteShortURL(link.short_url);
  }
  return response;
}

const path = (code) => `/links/${encodeURIComponent(code)}`;

const url = {
  /** options: { alias?, expiresAt? (ISO string) } */
  getShortcode: function (longUrl, options = {}) {
    const body = { url: longUrl };
    if (options.alias) body.alias = options.alias;
    if (options.expiresAt) body.expires_at = options.expiresAt;
    return api.post("/shorten", body).then(normalizeResponse);
  },
  /** params: { q, sort: "newest" | "oldest" | "clicks", page, page_size } */
  getMyLinks: function ({ signal, ...params } = {}) {
    return api.get("/links", { params, signal }).then(normalizeResponse);
  },
  /** changes: { url?, alias?, expires_at? (ISO string, or null to remove) } */
  updateLink: function (link, changes) {
    return api.patch(path(link.short_code), changes, { params: { id: link.id } }).then(normalizeResponse);
  },
  deleteLink: function (link) {
    return api.delete(path(link.short_code), { params: { id: link.id } });
  },
  getStats: function (link, days = 30) {
    return api.get(`${path(link.short_code)}/stats`, { params: { days, id: link.id } }).then(normalizeResponse);
  },
};

export default url;
