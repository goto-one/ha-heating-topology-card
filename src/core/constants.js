export const VERSION = '0.1.0-alpha.18';
export const CARD_TYPE = 'ha-heating-topology-card';
export const EDITOR_TYPE = `${CARD_TYPE}-editor`;
export const FLOW_THRESHOLD = 5; // l/h: suppress sensor noise around zero.
export const REQUEST_DEADBAND = 0.3; // K: estimated heat demand only.
export const MAX_CIRCUITS = 8;
export const MAX_ROOMS = 24;
export const MAX_EMITTERS = 6;
