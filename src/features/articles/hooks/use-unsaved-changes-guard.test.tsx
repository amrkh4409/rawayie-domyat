import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import { useUnsavedChangesGuard } from './use-unsaved-changes-guard';

function Host({ isDirty, message }: { isDirty: boolean; message: string }) {
  useUnsavedChangesGuard(isDirty, message);
  return null;
}

const noopEvent = () =>
  ({ preventDefault: vi.fn(), returnValue: '' }) as unknown as BeforeUnloadEvent;

let addSpy: Mock<(type: string) => void>;
let removeSpy: Mock<(type: string) => void>;
let capturedHandler: ((e: BeforeUnloadEvent) => void) | undefined;

beforeEach(() => {
  addSpy = vi.fn<(type: string) => void>();
  removeSpy = vi.fn<(type: string) => void>();
  capturedHandler = undefined;
  vi.stubGlobal('window', {
    ...window,
    addEventListener: (type: string, cb: (e: BeforeUnloadEvent) => void) => {
      addSpy(type);
      capturedHandler = cb;
    },
    removeEventListener: (type: string) => {
      removeSpy(type);
    },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useUnsavedChangesGuard', () => {
  it('registers a beforeunload listener on mount', () => {
    render(<Host isDirty={true} message='m' />);

    expect(addSpy).toHaveBeenCalledTimes(1);
    expect(capturedHandler).toBeTypeOf('function');
  });

  it('re-registers when deps change and removes on unmount', () => {
    const { rerender, unmount } = render(<Host isDirty={false} message='m1' />);

    rerender(<Host isDirty={false} message='m2' />);
    expect(removeSpy).toHaveBeenCalledWith('beforeunload');
    expect(addSpy).toHaveBeenCalledTimes(2);

    rerender(<Host isDirty={true} message='m2' />);
    expect(removeSpy).toHaveBeenCalledTimes(2);
    expect(addSpy).toHaveBeenCalledTimes(3);

    unmount();
    expect(removeSpy).toHaveBeenCalledTimes(3);
  });

  it('leaves the unload alone while the form is clean', () => {
    render(<Host isDirty={false} message='m' />);
    const event = noopEvent();

    capturedHandler!(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(event.returnValue).toBe('');
  });

  it('blocks the unload and carries the message when dirty', () => {
    render(<Host isDirty={true} message='You have unsaved changes' />);
    const event = noopEvent();

    capturedHandler!(event);

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(event.returnValue).toBe('You have unsaved changes');
  });
});
