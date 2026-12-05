import { useEffect, useEffectEvent } from 'react';
import { flushSync } from 'react-dom';
import { isSceneCommand, sceneControlsChannel, type ControlledModel, type SceneCommand } from './sceneControls';

export function useEmbeddedSceneControls(
  enabled: boolean, model: ControlledModel, apply: (command: SceneCommand) => void,
) {
  const applyCurrent = useEffectEvent(apply);
  useEffect(() => {
    if (!enabled || window.parent === window) return;
    const origin = window.location.origin;
    function receive(event: MessageEvent) {
      if (event.origin !== origin || event.source !== window.parent) return;
      const message = event.data;
      if (!message || message.channel !== sceneControlsChannel || message.model !== model ||
          typeof message.id !== 'string' || message.id.length > 50) return;
      const base = { channel: sceneControlsChannel, model, id: message.id };
      if (message.type === 'probe') {
        window.parent.postMessage({ ...base, type: 'ready' }, origin);
      } else if (message.type === 'execute' && Array.isArray(message.commands) &&
          message.commands.length > 0 && message.commands.length <= 3 &&
          message.commands.every(isSceneCommand) && new Set(message.commands).size === message.commands.length) {
        try {
          flushSync(() => { for (const command of message.commands) applyCurrent(command); });
          window.parent.postMessage({ ...base, type: 'result', success: true }, origin);
        } catch {
          window.parent.postMessage({ ...base, type: 'result', success: false }, origin);
        }
      }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [enabled, model]);
}

export function executeSceneCommands(frame: HTMLIFrameElement, model: ControlledModel,
  commands: SceneCommand[], signal: AbortSignal, isCurrent: () => boolean,
): Promise<boolean> {
  const contentWindow = frame.contentWindow;
  if (signal.aborted || !contentWindow || !isCurrent()) return Promise.resolve(false);
  const target = contentWindow;
  const origin = window.location.origin;
  const id = crypto.randomUUID();
  const base = { channel: sceneControlsChannel, model, id };
  return new Promise(resolve => {
    let sent = false;
    const probe = () => {
      if (!isCurrent()) return finish(false);
      target.postMessage({ ...base, type: 'probe' }, origin);
    };
    const interval = window.setInterval(probe, 150);
    const timeout = window.setTimeout(() => finish(false), 4000);
    const cancel = () => finish(false);
    function finish(success: boolean) {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
      window.removeEventListener('message', receive);
      signal.removeEventListener('abort', cancel);
      resolve(success);
    }
    function receive(event: MessageEvent) {
      if (event.origin !== origin || event.source !== target) return;
      const message = event.data;
      if (!message || message.channel !== sceneControlsChannel || message.model !== model || message.id !== id) return;
      if (!isCurrent()) return finish(false);
      if (message.type === 'ready' && !sent) {
        sent = true;
        window.clearInterval(interval);
        target.postMessage({ ...base, type: 'execute', commands }, origin);
      } else if (message.type === 'result' && sent && typeof message.success === 'boolean') {
        finish(message.success);
      }
    }
    window.addEventListener('message', receive);
    signal.addEventListener('abort', cancel, { once: true });
    probe();
  });
}
