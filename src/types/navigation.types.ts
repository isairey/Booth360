
/**
 * Booth360
 *
 * Navigation Types
 *
 * Tipos para navegación y parámetros de rutas.
 */

import type { Href } from 'expo-router';

/* -------------------------------------------------------------------------- */
/* Rutas principales                                                          */
/* -------------------------------------------------------------------------- */

export type TabRoute =
  | '/(tabs)'
  | '/(tabs)/events'
  | '/(tabs)/gallery'
  | '/(tabs)/settings';

export type AppRoute =
  | TabRoute
  | '/camera'
  | '/editor'
  | '/video-details'
  | '/event-details'
  | '/qr-code'
  | '/storage'
  | '/permissions';

/* -------------------------------------------------------------------------- */
/* Parámetros de navegación                                                   */
/* -------------------------------------------------------------------------- */

export interface CameraRouteParams {
  eventId?: string;
  facing?: 'front' | 'back';
}

export interface EditorRouteParams {
  videoId: string;
  eventId?: string;
}

export interface VideoDetailsRouteParams {
  videoId: string;
  eventId?: string;
}

export interface EventDetailsRouteParams {
  eventId: string;
}

export interface QRCodeRouteParams {
  eventId: string;
  videoId?: string;
}

export interface StorageRouteParams {
  eventId?: string;
}

/* -------------------------------------------------------------------------- */
/* Mapa de parámetros                                                         */
/* -------------------------------------------------------------------------- */

export interface RouteParamsMap {
  camera: CameraRouteParams;
  editor: EditorRouteParams;
  videoDetails: VideoDetailsRouteParams;
  eventDetails: EventDetailsRouteParams;
  qrCode: QRCodeRouteParams;
  storage: StorageRouteParams;
}

/* -------------------------------------------------------------------------- */
/* Navegación tipada                                                          */
/* -------------------------------------------------------------------------- */

export type NavigationHref = Href;

export interface NavigationItem {
  id: string;
  label: string;
  icon: string;
  route: TabRoute;
  badge?: number;
  disabled?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

export type RouteName = keyof RouteParamsMap;

export type RouteParams<T extends RouteName> =
  RouteParamsMap[T];
