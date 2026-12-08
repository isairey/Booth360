
import { useCallback, useMemo, useState } from 'react';

import type { ID } from '../../../types/common.types';
import type {
    Video,
    VideoSelectionState,
} from '../types/video.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface UseVideoSelectionOptions {
  videos?: Video[];
  initialSelectedIds?: ID[];
  maxSelection?: number;
  selectionMode?: boolean;
  allowSelection?: boolean;
}

export interface UseVideoSelectionReturn extends VideoSelectionState {
  selectedVideos: Video[];
  hasSelection: boolean;
  canSelectMore: boolean;
  maxSelectionReached: boolean;

  selectVideo: (id: ID) => void;
  deselectVideo: (id: ID) => void;
  toggleVideo: (id: ID) => void;

  selectAll: () => void;
  deselectAll: () => void;
  invertSelection: () => void;

  selectMultiple: (ids: ID[]) => void;
  setSelectedIds: (ids: ID[]) => void;

  isSelected: (id: ID) => boolean;

  enableSelectionMode: () => void;
  disableSelectionMode: () => void;
  toggleSelectionMode: () => void;

  clearSelection: () => void;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function uniqueIds(ids: ID[]): ID[] {
  return Array.from(new Set(ids));
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

export function useVideoSelection(
  options: UseVideoSelectionOptions = {},
): UseVideoSelectionReturn {
  const {
    videos = [],
    initialSelectedIds = [],
    maxSelection,
    selectionMode: initialSelectionMode = false,
    allowSelection = true,
  } = options;

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------

  const [selectedIds, setSelectedIdsState] = useState<ID[]>(
    () => uniqueIds(initialSelectedIds),
  );

  const [isSelectionMode, setIsSelectionMode] = useState(
    initialSelectionMode,
  );

  // ---------------------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------------------

  const selectedVideos = useMemo(() => {
    const selectedSet = new Set(selectedIds);

    return videos.filter((video) => selectedSet.has(video.id));
  }, [videos, selectedIds]);

  const selectedCount = selectedIds.length;

  const isAllSelected =
    videos.length > 0 &&
    videos.every((video) => selectedIds.includes(video.id));

  const hasSelection = selectedCount > 0;

  const canSelectMore =
    maxSelection === undefined ||
    selectedCount < maxSelection;

  const maxSelectionReached =
    maxSelection !== undefined &&
    selectedCount >= maxSelection;

  // ---------------------------------------------------------------------------
  // Select video
  // ---------------------------------------------------------------------------

  const selectVideo = useCallback(
    (id: ID): void => {
      if (!allowSelection) {
        return;
      }

      setSelectedIdsState((previous) => {
        if (previous.includes(id)) {
          return previous;
        }

        if (
          maxSelection !== undefined &&
          previous.length >= maxSelection
        ) {
          return previous;
        }

        return [...previous, id];
      });
    },
    [allowSelection, maxSelection],
  );

  // ---------------------------------------------------------------------------
  // Deselect video
  // ---------------------------------------------------------------------------

  const deselectVideo = useCallback((id: ID): void => {
    setSelectedIdsState((previous) =>
      previous.filter((selectedId) => selectedId !== id),
    );
  }, []);

  // ---------------------------------------------------------------------------
  // Toggle video
  // ---------------------------------------------------------------------------

  const toggleVideo = useCallback(
    (id: ID): void => {
      if (!allowSelection) {
        return;
      }

      setSelectedIdsState((previous) => {
        if (previous.includes(id)) {
          return previous.filter(
            (selectedId) => selectedId !== id,
          );
        }

        if (
          maxSelection !== undefined &&
          previous.length >= maxSelection
        ) {
          return previous;
        }

        return [...previous, id];
      });
    },
    [allowSelection, maxSelection],
  );

  // ---------------------------------------------------------------------------
  // Select all
  // ---------------------------------------------------------------------------

  const selectAll = useCallback((): void => {
    if (!allowSelection) {
      return;
    }

    const availableIds = videos.map((video) => video.id);

    const limitedIds =
      maxSelection === undefined
        ? availableIds
        : availableIds.slice(0, maxSelection);

    setSelectedIdsState(uniqueIds(limitedIds));
    setIsSelectionMode(true);
  }, [videos, maxSelection, allowSelection]);

  // ---------------------------------------------------------------------------
  // Deselect all
  // ---------------------------------------------------------------------------

  const deselectAll = useCallback((): void => {
    setSelectedIdsState([]);
  }, []);

  // ---------------------------------------------------------------------------
  // Invert selection
  // ---------------------------------------------------------------------------

  const invertSelection = useCallback((): void => {
    if (!allowSelection) {
      return;
    }

    const currentSet = new Set(selectedIds);

    const invertedIds = videos
      .filter((video) => !currentSet.has(video.id))
      .map((video) => video.id);

    const limitedIds =
      maxSelection === undefined
        ? invertedIds
        : invertedIds.slice(0, maxSelection);

    setSelectedIdsState(uniqueIds(limitedIds));
    setIsSelectionMode(true);
  }, [videos, selectedIds, maxSelection, allowSelection]);

  // ---------------------------------------------------------------------------
  // Select multiple
  // ---------------------------------------------------------------------------

  const selectMultiple = useCallback(
    (ids: ID[]): void => {
      if (!allowSelection) {
        return;
      }

      setSelectedIdsState((previous) => {
        const combinedIds = uniqueIds([...previous, ...ids]);

        return maxSelection === undefined
          ? combinedIds
          : combinedIds.slice(0, maxSelection);
      });

      setIsSelectionMode(true);
    },
    [maxSelection, allowSelection],
  );

  // ---------------------------------------------------------------------------
  // Set selected IDs
  // ---------------------------------------------------------------------------

  const setSelectedIds = useCallback(
    (ids: ID[]): void => {
      if (!allowSelection) {
        return;
      }

      const normalizedIds = uniqueIds(ids);

      const limitedIds =
        maxSelection === undefined
          ? normalizedIds
          : normalizedIds.slice(0, maxSelection);

      setSelectedIdsState(limitedIds);
    },
    [maxSelection, allowSelection],
  );

  // ---------------------------------------------------------------------------
  // Check selection
  // ---------------------------------------------------------------------------

  const isSelected = useCallback(
    (id: ID): boolean => {
      return selectedIds.includes(id);
    },
    [selectedIds],
  );

  // ---------------------------------------------------------------------------
  // Selection mode
  // ---------------------------------------------------------------------------

  const enableSelectionMode = useCallback((): void => {
    if (!allowSelection) {
      return;
    }

    setIsSelectionMode(true);
  }, [allowSelection]);

  const disableSelectionMode = useCallback((): void => {
    setIsSelectionMode(false);
    setSelectedIdsState([]);
  }, []);

  const toggleSelectionMode = useCallback((): void => {
    if (!allowSelection) {
      return;
    }

    setIsSelectionMode((previous) => !previous);
  }, [allowSelection]);

  // ---------------------------------------------------------------------------
  // Clear selection
  // ---------------------------------------------------------------------------

  const clearSelection = useCallback((): void => {
    setSelectedIdsState([]);
  }, []);

  // ---------------------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------------------

  return {
    selectedIds,
    selectedCount,
    isSelectionMode,
    isAllSelected,

    selectedVideos,
    hasSelection,
    canSelectMore,
    maxSelectionReached,

    selectVideo,
    deselectVideo,
    toggleVideo,

    selectAll,
    deselectAll,
    invertSelection,

    selectMultiple,
    setSelectedIds,

    isSelected,

    enableSelectionMode,
    disableSelectionMode,
    toggleSelectionMode,

    clearSelection,
  };
}

export default useVideoSelection;
