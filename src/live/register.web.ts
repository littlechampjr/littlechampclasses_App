import { Alert, type AlertButton } from "react-native";

/**
 * Browser preview only (`expo start --web`): there is no LiveKit to register, and react-native-web's
 * Alert does nothing, which would leave buttons like "Submit test" or "Log out" silent. Use the
 * browser's own dialogs instead. Phones never load this file.
 */
Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
  const text = [title, message].filter(Boolean).join("\n\n");
  if (!buttons || buttons.length <= 1) {
    window.alert(text);
    buttons?.[0]?.onPress?.();
    return;
  }
  const cancel = buttons.find((b) => b.style === "cancel");
  const action = buttons.filter((b) => b !== cancel).at(-1);
  if (window.confirm(text)) action?.onPress?.();
  else cancel?.onPress?.();
};
