import { requireOptionalNativeModule } from 'expo';

/** Android only. Null on iOS, where the audio background mode does this job, and on the web. */
export const CallService = requireOptionalNativeModule<{ start(): void; stop(): void }>('CallService');
