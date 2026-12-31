import { type CodegenTypes, type TurboModule, TurboModuleRegistry } from 'react-native'

export interface Spec extends TurboModule {
  setEnabled(enabled: boolean): void
  /** Does what Android does with back on the first screen. */
  leave(): void
  readonly onStart: CodegenTypes.EventEmitter<{ edge: string; progress: number; y: number }>
  readonly onProgress: CodegenTypes.EventEmitter<{ progress: number; y: number }>
  readonly onCancel: CodegenTypes.EventEmitter<void>
  /** Back was pressed, or the gesture finished. */
  readonly onBack: CodegenTypes.EventEmitter<void>
}

/** Android's back gesture; `null` on iOS, which has no native part. */
export default TurboModuleRegistry.get<Spec>('UilimBackGesture')
