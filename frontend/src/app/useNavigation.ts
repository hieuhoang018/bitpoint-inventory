import { useSyncExternalStore } from 'react';
import type { NavigationActions } from './navigation';

export function useNavigation( navigation: NavigationActions ) {
  return useSyncExternalStore(
    navigation.subscribe,
    navigation.getState,
    navigation.getState,
  );
}