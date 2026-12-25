import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';

export interface Spec extends TurboModule {
  loadNotes(): Promise<string>;
  saveNotes(json: string): Promise<string>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Notes');
