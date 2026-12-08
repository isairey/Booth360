
import type {
    CameraFacing,
    ID,
    ISODateString,
    MediaDimensions,
    SyncStatus,
    VideoOrientation,
} from '../../../types/common.types';

/* -------------------------------------------------------------------------- */
/*                              VIDEO ENUMS                                   */
/* -------------------------------------------------------------------------- */

export type VideoStatus =
  | 'recording'
  | 'processing'
  | 'ready'
  | 'editing'
  | 'exporting'
  | 'uploading'
  | 'uploaded'
  | 'failed';

export type VideoFormat =
  | 'mp4'
  | 'mov'
  | 'webm'
  | 'm4v';

export type VideoResolution =
  | '480p'
  | '720p'
  | '1080p'
  | '1440p'
  | '2160p'
  | 'custom';

export type VideoFrameRate =
  | 24
  | 25
  | 30
  | 48
  | 50
  | 60
  | 120
  | 240;

export type VideoQuality =
  | 'low'
  | 'medium'
  | 'high'
  | 'ultra';

export type VideoSortField =
  | 'name'
  | 'createdAt'
  | 'duration'
  | 'size'
  | 'modifiedAt';

export type VideoSortOrder = 'asc' | 'desc';

export type VideoFilterStatus =
  | 'all'
  | 'ready'
  | 'processing'
  | 'uploaded'
  | 'failed';

export type VideoSource =
  | 'camera'
  | 'import'
  | 'editor'
  | 'external';

/* -------------------------------------------------------------------------- */
/*                              VIDEO THUMBNAIL                               */
/* -------------------------------------------------------------------------- */

export interface VideoThumbnail {
  id: ID;
  uri: string;
  width: number;
  height: number;
  mimeType: string;
  size: number;
  generatedAt: ISODateString;
  time: number;
}

/* -------------------------------------------------------------------------- */
/*                               VIDEO CAMERA                                 */
/* -------------------------------------------------------------------------- */

export interface VideoCameraMetadata {
  facing: CameraFacing;
  orientation: VideoOrientation;
  dimensions: MediaDimensions;
  frameRate: VideoFrameRate;
  resolution: VideoResolution;
  quality: VideoQuality;
  muted: boolean;
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO METADATA                                */
/* -------------------------------------------------------------------------- */

export interface VideoMetadata {
  title: string;
  description?: string;
  fileName: string;
  format: VideoFormat;
  mimeType: string;
  size: number;
  duration: number;
  dimensions: MediaDimensions;
  frameRate: VideoFrameRate;
  resolution: VideoResolution;
  orientation: VideoOrientation;
  bitrate?: number;
  hasAudio: boolean;
  audioDuration?: number;
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO RECORD                                  */
/* -------------------------------------------------------------------------- */

export interface Video {
  id: ID;

  title: string;
  description?: string;

  uri: string;
  localUri: string;

  thumbnail?: VideoThumbnail;
  thumbnailUri?: string;

  status: VideoStatus;
  source: VideoSource;

  metadata: VideoMetadata;
  camera?: VideoCameraMetadata;

  eventId?: ID;
  albumId?: ID;

  createdAt: ISODateString;
  updatedAt: ISODateString;
  recordedAt?: ISODateString;
  uploadedAt?: ISODateString;

  syncStatus: SyncStatus;

  isFavorite: boolean;
  isDeleted: boolean;

  tags: string[];

  storagePath?: string;
  cloudUri?: string;

  error?: string;
}

/* -------------------------------------------------------------------------- */
/*                            VIDEO COLLECTIONS                               */
/* -------------------------------------------------------------------------- */

export interface VideoCollection {
  id: ID;
  name: string;
  description?: string;

  eventId?: ID;

  videoIds: ID[];

  coverVideoId?: ID;
  coverThumbnailUri?: string;

  videoCount: number;
  totalDuration: number;
  totalSize: number;

  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/* -------------------------------------------------------------------------- */
/*                               VIDEO FILTERS                                */
/* -------------------------------------------------------------------------- */

export interface VideoFilters {
  search?: string;

  eventId?: ID;
  albumId?: ID;

  status?: VideoFilterStatus;
  source?: VideoSource;

  isFavorite?: boolean;
  isDeleted?: boolean;

  minDuration?: number;
  maxDuration?: number;

  minSize?: number;
  maxSize?: number;

  createdAfter?: ISODateString;
  createdBefore?: ISODateString;

  tags?: string[];
}

/* -------------------------------------------------------------------------- */
/*                               VIDEO SORTING                                */
/* -------------------------------------------------------------------------- */

export interface VideoSort {
  field: VideoSortField;
  order: VideoSortOrder;
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO PAGINATION                              */
/* -------------------------------------------------------------------------- */

export interface VideoPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface VideoQueryOptions {
  filters?: VideoFilters;
  sort?: VideoSort;
  pagination?: {
    page?: number;
    limit?: number;
  };
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO OPERATIONS                              */
/* -------------------------------------------------------------------------- */

export interface CreateVideoInput {
  title: string;
  description?: string;

  uri: string;
  thumbnailUri?: string;

  eventId?: ID;
  albumId?: ID;

  source: VideoSource;

  metadata: VideoMetadata;
  camera?: VideoCameraMetadata;

  tags?: string[];
}

export interface UpdateVideoInput {
  title?: string;
  description?: string;

  thumbnailUri?: string;

  eventId?: ID;
  albumId?: ID;

  status?: VideoStatus;
  isFavorite?: boolean;

  tags?: string[];
}

export interface VideoOperationResult {
  success: boolean;
  video?: Video;
  error?: string;
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO PLAYBACK                                */
/* -------------------------------------------------------------------------- */

export type VideoPlaybackStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'ended'
  | 'error';

export interface VideoPlaybackState {
  status: VideoPlaybackStatus;

  currentTime: number;
  duration: number;

  progress: number;

  isPlaying: boolean;
  isMuted: boolean;
  isLooping: boolean;

  playbackRate: number;

  volume: number;

  error?: string;
}

export interface VideoPlaybackControls {
  play: () => Promise<void>;
  pause: () => Promise<void>;
  replay: () => Promise<void>;

  seekTo: (seconds: number) => Promise<void>;

  setMuted: (muted: boolean) => void;
  setVolume: (volume: number) => void;
  setPlaybackRate: (rate: number) => void;
  setLooping: (looping: boolean) => void;
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO PROGRESS                                */
/* -------------------------------------------------------------------------- */

export interface VideoProcessingProgress {
  videoId: ID;

  stage:
    | 'preparing'
    | 'thumbnail'
    | 'metadata'
    | 'encoding'
    | 'saving'
    | 'completed'
    | 'failed';

  progress: number;

  processedBytes?: number;
  totalBytes?: number;

  startedAt: ISODateString;
  completedAt?: ISODateString;

  error?: string;
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO UPLOAD                                  */
/* -------------------------------------------------------------------------- */

export interface VideoUploadState {
  videoId: ID;

  status:
    | 'pending'
    | 'uploading'
    | 'uploaded'
    | 'failed'
    | 'cancelled';

  progress: number;

  uploadedBytes: number;
  totalBytes: number;

  provider?: 'google-drive';

  remoteId?: string;
  remoteUri?: string;

  startedAt?: ISODateString;
  completedAt?: ISODateString;

  error?: string;
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO SELECTION                               */
/* -------------------------------------------------------------------------- */

export interface VideoSelectionState {
  selectedIds: ID[];
  selectedCount: number;

  isSelectionMode: boolean;
  isAllSelected: boolean;
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO STATISTICS                              */
/* -------------------------------------------------------------------------- */

export interface VideoStatistics {
  totalVideos: number;
  totalDuration: number;
  totalSize: number;

  favoriteCount: number;
  uploadedCount: number;

  pendingUploadCount: number;
  failedCount: number;

  averageDuration: number;
  averageSize: number;
}

/* -------------------------------------------------------------------------- */
/*                              VIDEO EVENTS                                  */
/* -------------------------------------------------------------------------- */

export interface VideoEventPayload {
  videoId: ID;
  eventId?: ID;

  occurredAt: ISODateString;
}

export interface VideoCreatedEvent extends VideoEventPayload {
  video: Video;
}

export interface VideoDeletedEvent extends VideoEventPayload {}

export interface VideoUpdatedEvent extends VideoEventPayload {
  changes: Partial<Video>;
}

export interface VideoUploadCompletedEvent
  extends VideoEventPayload {
  remoteUri: string;
  remoteId?: string;
}

/* -------------------------------------------------------------------------- */
/*                              DEFAULT VALUES                               */
/* -------------------------------------------------------------------------- */

export const DEFAULT_VIDEO_FILTERS: VideoFilters = {
  status: 'all',
  isDeleted: false,
};

export const DEFAULT_VIDEO_SORT: VideoSort = {
  field: 'createdAt',
  order: 'desc',
};

export const DEFAULT_VIDEO_PLAYBACK_STATE: VideoPlaybackState = {
  status: 'idle',

  currentTime: 0,
  duration: 0,

  progress: 0,

  isPlaying: false,
  isMuted: false,
  isLooping: false,

  playbackRate: 1,

  volume: 1,
};

export const DEFAULT_VIDEO_SELECTION: VideoSelectionState = {
  selectedIds: [],
  selectedCount: 0,

  isSelectionMode: false,
  isAllSelected: false,
};

/* -------------------------------------------------------------------------- */
/*                              TYPE GUARDS                                   */
/* -------------------------------------------------------------------------- */

export function isVideoReady(video: Video): boolean {
  return video.status === 'ready' ||
    video.status === 'uploaded';
}

export function isVideoUploading(video: Video): boolean {
  return video.status === 'uploading';
}

export function isVideoProcessing(video: Video): boolean {
  return video.status === 'processing' ||
    video.status === 'exporting';
}

export function isVideoFailed(video: Video): boolean {
  return video.status === 'failed';
}

export function isVideoDeleted(video: Video): boolean {
  return video.isDeleted;
}

export function hasVideoThumbnail(video: Video): boolean {
  return Boolean(
    video.thumbnailUri ||
    video.thumbnail?.uri,
  );
}

export function getVideoThumbnailUri(
  video: Video,
): string | undefined {
  return video.thumbnailUri ?? video.thumbnail?.uri;
}

export function isVideoPlayable(video: Video): boolean {
  return (
    Boolean(video.uri || video.localUri) &&
    video.status !== 'failed' &&
    video.status !== 'recording'
  );
}

export function getVideoFileExtension(
  format: VideoFormat,
): string {
  return `.${format}`;
}
