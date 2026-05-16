export const DRES_BASE_URL = import.meta.env.VITE_DRES_BASE_URL || 'https://eventretrieval.oj.io.vn';

export const DRES_CREDENTIALS = {
  username: 'team014', //import.meta.env.VITE_DRES_USERNAME || 'team014',
  password: 'd7auTdwWAG', //import.meta.env.VITE_DRES_PASSWORD || 'd7auTdwWAG',
};

export const DRES_LOCAL_STORAGE_KEYS = {
  SESSION_ID: 'dres:sessionId',
  SESSION_UPDATED_AT: 'dres:sessionUpdatedAt',
  EVALUATION_ID: 'dres:evaluationId',
};

export const DRES_DEFAULTS = {
  SESSION_EXPIRY_MINUTES: 180,
};

