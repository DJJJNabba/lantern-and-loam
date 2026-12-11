/** Public entry of the co-op layer. Gameplay code never needs this; see README.md. */
export { installCoop, coopOf, netStats, CoopTransport, type NetStats, type CoopOptions } from './transport';
export { wsConnector, defaultRelayUrl, defaultConnector } from './ws-connector';
export { builtInRelays, relayIndexForRoom } from './relays';
export { createLoopback, type Loopback } from './loopback';
export { LOST_CONNECTION, HOST_CLOSED } from './guest-session';
export type { Connector, HostChannel, GuestChannel, ChannelStats, CloseKind } from './channel';
export { InterpBuffer, ClockOffset, INTERP_DELAY, SNAP_DIST, MAX_GAP, type MotionSample, type MotionState } from './interp';
export { PROTOCOL_VERSION, type HostMsg, type GuestMsg, type MotionMsg } from './protocol';
export { RELAY_VERSION, RELAY_PATH, MAX_GUESTS, normalizeRoom } from './relay-protocol';
