const DEFAULT_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '/api';

export class ApiError extends Error {
  constructor(message, status = 500, code = 'INTERNAL_SERVER_ERROR', details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function normalizeUrl(baseUrl, path) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

export function createApiClient({
  baseUrl = DEFAULT_BASE_URL,
  getToken = () => null,
  onUnauthorized = null,
} = {}) {
  let tokenProvider = getToken;
  let unauthorizedHandler = onUnauthorized;

  async function request(method, path, body = undefined) {
    const headers = {
      'Content-Type': 'application/json',
    };

    const token = typeof tokenProvider === 'function' ? tokenProvider() : null;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const fetchOptions = {
      method,
      headers,
    };

    if (body !== undefined) {
      fetchOptions.body = JSON.stringify(body);
    }

    let response;
    try {
      response = await fetch(normalizeUrl(baseUrl, path), fetchOptions);
    } catch {
      throw new ApiError('Network error: unable to reach the server', 0, 'NETWORK_ERROR');
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok || payload?.success === false) {
      if (response.status === 401 && typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
      const message = payload?.message || `Request failed with status ${response.status}`;
      const code = payload?.error?.code || 'INTERNAL_SERVER_ERROR';
      const details = payload?.error?.details;
      throw new ApiError(message, response.status, code, details);
    }

    return payload?.data;
  }

  return {
    configure({ getToken: nextGetToken, onUnauthorized: nextOnUnauthorized } = {}) {
      if (nextGetToken !== undefined) {
        tokenProvider = nextGetToken;
      }
      if (nextOnUnauthorized !== undefined) {
        unauthorizedHandler = nextOnUnauthorized;
      }
    },
    get(path) {
      return request('GET', path);
    },
    post(path, body) {
      return request('POST', path, body);
    },
    put(path, body) {
      return request('PUT', path, body);
    },
    delete(path) {
      return request('DELETE', path);
    },
  };
}

export const apiClient = createApiClient();
