import axios from 'axios';
import { API_BASE_URL, API_TIMEOUTS, API_ERRORS, DEFAULT_CONFIG } from '../config/api.config';
import { DRES_BASE_URL } from '@/config/dres.config';

// Determine current environment
const ENV = process.env.NODE_ENV || 'development';

const attachInterceptors = (instance) => {
    // Request interceptor
    instance.interceptors.request.use(
        (config) => config,
        (error) => Promise.reject(error)
    );

    // Response interceptor
    instance.interceptors.response.use(
        (response) => response,
        (error) => {
            if (error.code === 'ECONNABORTED') {
                error.message = API_ERRORS.TIMEOUT;
            } else if (!error.response) {
                error.message = API_ERRORS.NETWORK;
            } else {
                switch (error.response.status) {
                    case 401:
                        error.message = API_ERRORS.UNAUTHORIZED;
                        break;
                    case 404:
                        error.message = API_ERRORS.NOT_FOUND;
                        break;
                    case 500:
                        error.message = API_ERRORS.SERVER;
                        break;
                    default:
                        error.message = error.response.data?.message || API_ERRORS.SERVER;
                }
            }
            return Promise.reject(error);
        }
    );
};

const createApiInstance = (baseURL, overrides = {}) => {
    const instance = axios.create({
        baseURL,
        timeout: API_TIMEOUTS.DEFAULT,
        ...DEFAULT_CONFIG,
        ...overrides,
    });
    attachInterceptors(instance);
    return instance;
};

const apiService = createApiInstance(API_BASE_URL[ENV]);
const dresService = createApiInstance(DRES_BASE_URL);

export { apiService as default, dresService };