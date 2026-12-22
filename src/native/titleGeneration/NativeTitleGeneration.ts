import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';

export interface Spec extends TurboModule {
  prepare(): Promise<string>;
  generateTitle(transcript: string): Promise<string>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('TitleGeneration');
