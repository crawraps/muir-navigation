process.env.EXPO_OS = 'android'

// Gesture Handler asks for the UI runtime as it loads, and there is none here
jest.mock('../../../node_modules/react-native-gesture-handler/lib/module/handlers/gestures/installUIRuntimeBindings', () => ({ installUIRuntimeBindings() {} }))
