import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';

export interface Spec extends TurboModule {
  start(): Promise<string>;
  stop(): Promise<string>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Capture');
