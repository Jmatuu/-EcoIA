import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';

function subscribe(onChange: () => void) {
  const subscription = Dimensions.addEventListener('change', onChange);
  return () => subscription.remove();
}

const getWidth = () => Dimensions.get('window').width;
const getServerWidth = () => 0;

export function useViewportWidth() {
  return useSyncExternalStore(subscribe, getWidth, getServerWidth);
}
