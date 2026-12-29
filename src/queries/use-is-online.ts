// Whether the device is online, as a value a component can render from. `onlineManager`
// lives outside React, so it is read through useSyncExternalStore: a plain
// `onlineManager.isOnline()` in render would be cached by the React Compiler.
import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => onlineManager.subscribe(onChange);
const read = () => onlineManager.isOnline();

const useIsOnline = () => useSyncExternalStore(subscribe, read);

export { useIsOnline };
