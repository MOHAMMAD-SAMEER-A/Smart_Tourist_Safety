import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { SafetyProvider } from '../features/state/SafetyContext';
import { useSafety } from '../features/state/safetyStore';
import { ToastProvider } from '../components/ui/ToastProvider';
import { SOSControls } from '../features/sos/SOSControls';
import { OfflineBanner } from '../features/offline/OfflineBanner';

function ContextHarness() {
  const {
    state,
    destination,
    tourist,
    openIncidentCount,
    selectDestination,
    updateIncidentStatus,
    toggleOfflineSim,
  } = useSafety();

  const latest = state.incidents[0];

  return (
    <div>
      <span data-testid="dest-name">{destination.name}</span>
      <span data-testid="dest-helpline">{destination.emergencyContacts[0]?.number}</span>
      <span data-testid="open-count">{openIncidentCount}</span>
      <span data-testid="latest-status">{latest?.status ?? 'NONE'}</span>
      <span data-testid="offline-sim">{String(tourist.offlineSimulated)}</span>
      <button type="button" onClick={() => selectDestination('ooty')}>
        Go Ooty
      </button>
      <button type="button" onClick={() => selectDestination('tokyo')}>
        Go Tokyo
      </button>
      <button type="button" onClick={toggleOfflineSim}>
        Toggle Offline
      </button>
      {latest && (
        <>
          <button type="button" onClick={() => updateIncidentStatus(latest.id, 'ACKNOWLEDGED')}>
            Ack
          </button>
          <button type="button" onClick={() => updateIncidentStatus(latest.id, 'DISPATCHED')}>
            Dispatch
          </button>
          <button type="button" onClick={() => updateIncidentStatus(latest.id, 'RESOLVED')}>
            Resolve
          </button>
        </>
      )}
      <OfflineBanner
        browserOnline={true}
        simulatedOffline={tourist.offlineSimulated}
        language={state.language}
      />
      <SOSControls />
    </div>
  );
}

function renderHarness() {
  return render(
    <ToastProvider>
      <SafetyProvider>
        <ContextHarness />
      </SafetyProvider>
    </ToastProvider>
  );
}

describe('SOS Countdown, Dispatch Sync, Offline Fallback & Destination Presets', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('switches destination presets cleanly from Madurai to Ooty to Tokyo', () => {
    renderHarness();
    expect(screen.getByTestId('dest-name')).toHaveTextContent('Madurai');
    expect(screen.getByTestId('dest-helpline')).toHaveTextContent('112');

    fireEvent.click(screen.getByRole('button', { name: 'Go Ooty' }));
    expect(screen.getByTestId('dest-name')).toHaveTextContent('Ooty / Kodaikanal');

    fireEvent.click(screen.getByRole('button', { name: 'Go Tokyo' }));
    expect(screen.getByTestId('dest-name')).toHaveTextContent('Tokyo');
    expect(screen.getByTestId('dest-helpline')).toHaveTextContent('110');
  });

  it('supports cancelling the 3-second SOS countdown without dispatching', () => {
    renderHarness();
    const initialCount = Number(screen.getByTestId('open-count').textContent);

    fireEvent.click(screen.getByRole('button', { name: /Trigger SOS emergency alert/i }));
    expect(screen.getByRole('button', { name: /Cancel SOS countdown/i })).toHaveTextContent('3');

    fireEvent.click(screen.getByRole('button', { name: /Cancel SOS countdown/i }));
    act(() => {
      vi.advanceTimersByTime(4000);
    });

    expect(Number(screen.getByTestId('open-count').textContent)).toBe(initialCount);
  });

  it('dispatches SOS after 3-second countdown and completes Acknowledge -> Dispatch -> Resolve sync', () => {
    renderHarness();
    const initialCount = Number(screen.getByTestId('open-count').textContent);

    fireEvent.click(screen.getByRole('button', { name: /Trigger SOS emergency alert/i }));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(Number(screen.getByTestId('open-count').textContent)).toBe(initialCount + 1);
    expect(screen.getByTestId('latest-status')).toHaveTextContent('OPEN');

    fireEvent.click(screen.getByRole('button', { name: 'Ack' }));
    expect(screen.getByTestId('latest-status')).toHaveTextContent('ACKNOWLEDGED');

    fireEvent.click(screen.getByRole('button', { name: 'Dispatch' }));
    expect(screen.getByTestId('latest-status')).toHaveTextContent('DISPATCHED');

    fireEvent.click(screen.getByRole('button', { name: 'Resolve' }));
    expect(screen.getByTestId('latest-status')).toHaveTextContent('RESOLVED');
    expect(Number(screen.getByTestId('open-count').textContent)).toBe(initialCount);
  });

  it('shows the offline fallback banner when simulated dead-zone mode is enabled', () => {
    renderHarness();
    expect(screen.getByTestId('offline-sim')).toHaveTextContent('false');
    expect(screen.queryByText(/Simulated Dead-Zone/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Toggle Offline' }));
    expect(screen.getByTestId('offline-sim')).toHaveTextContent('true');
    expect(screen.getByText(/Simulated Dead-Zone/i)).toBeInTheDocument();
  });
});
