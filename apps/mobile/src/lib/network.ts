import * as Network from 'expo-network';
import { create } from 'zustand';
import { announce } from './live';

export const useOnline = create<{ online: boolean }>(() => ({ online: true }));

const update = ({ isConnected }: Network.NetworkState) => {
  const online = isConnected !== false;
  const was = useOnline.getState().online;
  if (online === was) return;
  useOnline.setState({ online });
  if (online) announce('all');
};
Network.getNetworkStateAsync().then(update).catch(() => {});
Network.addNetworkStateListener(update);
