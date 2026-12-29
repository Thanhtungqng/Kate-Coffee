import {useCallback, useEffect, useState} from 'react';
import {isAndroid, isIOS, isStandalonePWA} from '../lib/device';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isStandalonePWA());
  const [iosDevice, setIosDevice] = useState<boolean>(() => isIOS());
  const [androidDevice, setAndroidDevice] = useState<boolean>(() => isAndroid());

  useEffect(() => {
    setIsInstalled(isStandalonePWA());
    setIosDevice(isIOS());
    setAndroidDevice(isAndroid());

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const promptNativeInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setIsInstalled(true);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    canNativePrompt: !!deferredPrompt,
    isInstalled,
    isIOS: iosDevice,
    isAndroid: androidDevice,
    promptNativeInstall,
  };
}
