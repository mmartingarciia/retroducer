import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { DeviceState } from '../../types/device';
import { SendToDevice } from './send-to-device';

const STATE: DeviceState = {
  connected: true,
  freeBytes: 1,
  totalBytes: 1,
  albums: [],
  transfers: [],
};
const TRANSFER = { albumId: 'a', title: '', artist: '', sent: 2, total: 9, error: null };

async function buttonFor(state: Partial<DeviceState>) {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const fixture = TestBed.createComponent(SendToDevice);
  fixture.componentRef.setInput('albumId', 'a');
  TestBed.inject(HttpTestingController)
    .expectOne((request) => request.url.endsWith('/api/device'))
    .flush({ ...STATE, ...state });
  await fixture.whenStable();
  return (fixture.nativeElement as HTMLElement).querySelector('button')!;
}

describe('SendToDevice', () => {
  it('manda el álbum al tocarlo', async () => {
    const button = await buttonFor({});
    expect(button.textContent).toContain('Pasar al dispositivo');
    button.click();
    const request = TestBed.inject(HttpTestingController).expectOne({ method: 'POST' });
    expect(request.request.body).toEqual({ albumId: 'a' });
  });

  it('no deja mandar si no está conectado', async () => {
    expect((await buttonFor({ connected: false })).disabled).toBe(true);
  });

  it('muestra cuánto va y deja reintentar si falló', async () => {
    const sending = await buttonFor({ transfers: [{ ...TRANSFER, state: 'sending' }] });
    expect(sending.textContent).toContain('Pasando 2 de 9');
    TestBed.resetTestingModule();
    const failed = await buttonFor({ transfers: [{ ...TRANSFER, state: 'failed' }] });
    expect(failed.textContent).toContain('Reintentar');
    expect(failed.disabled).toBe(false);
  });
});
