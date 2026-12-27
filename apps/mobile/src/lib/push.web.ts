export type PushState = 'on' | 'off' | 'denied' | 'unavailable';
/** Web push is not part of this release. Notifications show inside the app. */
export const pushSupported = false;
export const pushState = async (): Promise<PushState> => 'unavailable';
export const turnPushOn = pushState;
export const followTaps = () => () => {};
